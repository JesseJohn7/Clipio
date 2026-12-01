'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import type { IconType } from 'react-icons'
import {
  FaFacebook,
  FaInstagram,
  FaLinkedin,
  FaTiktok,
  FaXTwitter,
} from 'react-icons/fa6'
import {
  Download,
  Link2,
  Loader2,
  CheckCircle2,
  XCircle,
  Play,
  X,
  ClipboardPaste,
  Music,
  RotateCcw,
  Smartphone,
  Share,
} from 'lucide-react'

/* -------------------------------------------------------------------------- */
/*  Design tokens                                                             */
/*  Change these in ONE place to re-theme the whole hero.                     */
/*  Font is inherited from your layout (no font-family set here), so it       */
/*  always matches the rest of the landing page.                              */
/* -------------------------------------------------------------------------- */

const ui = {
  // gradients / accents (violet → fuchsia → pink, same as before)
  // PASTE the gradient classes from your "Skip the hassle" heading here to match it exactly
  gradientText: 'bg-gradient-to-r from-violet-300 via-purple-400 to-fuchsia-400 bg-clip-text text-transparent',
  gradientBtn:
    'bg-gradient-to-r from-violet-600 via-purple-600 to-fuchsia-600 hover:from-violet-500 hover:via-purple-500 hover:to-fuchsia-500 text-white shadow-lg shadow-purple-600/25',
  softBtn:
    'border border-violet-500/30 bg-violet-500/10 text-violet-200 hover:bg-violet-500/20 hover:text-white',
  // surfaces
  card: 'border border-zinc-800 bg-zinc-900/70 backdrop-blur',
  // keyboard focus ring used on every interactive element
  focus:
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:ring-offset-2 focus-visible:ring-offset-black',
}

/* -------------------------------------------------------------------------- */
/*  Platforms                                                                 */
/* -------------------------------------------------------------------------- */

type Platform = {
  label: string
  domains: string[]
  color: string
  icon: IconType
}

const PLATFORMS: Platform[] = [
  {
    label: 'TikTok',
    domains: ['tiktok.com'],
    color: 'text-pink-400 border-pink-500/40 bg-pink-500/10',
    icon: FaTiktok,
  },
  {
    label: 'X (Twitter)',
    domains: ['twitter.com', 'x.com'],
    color: 'text-sky-400 border-sky-500/40 bg-sky-500/10',
    icon: FaXTwitter,
  },
  {
    label: 'Instagram',
    domains: ['instagram.com'],
    color: 'text-fuchsia-400 border-fuchsia-500/40 bg-fuchsia-500/10',
    icon: FaInstagram,
  },
  {
    label: 'Facebook',
    domains: ['facebook.com', 'fb.watch'],
    color: 'text-blue-400 border-blue-500/40 bg-blue-500/10',
    icon: FaFacebook,
  },
  {
    label: 'LinkedIn',
    domains: ['linkedin.com', 'lnkd.in'],
    color: 'text-[#4d9de0] border-[#0a66c2]/50 bg-[#0a66c2]/10',
    icon: FaLinkedin,
  },
]

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

type Status = 'idle' | 'loading' | 'success' | 'error'

type Result = {
  downloadUrl: string
  title: string
  platform: string
  mediaType?: 'video' | 'image'
  quality?: string
}

/* -------------------------------------------------------------------------- */
/*  Helpers                                                                   */
/* -------------------------------------------------------------------------- */

/** Add https:// if the user pasted a link without a protocol. */
function normalizeUrl(raw: string): string | null {
  const value = raw.trim()
  if (!value || /\s/.test(value)) return null
  const withProtocol = /^https?:\/\//i.test(value) ? value : `https://${value}`
  try {
    const u = new URL(withProtocol)
    if (!u.hostname.includes('.')) return null
    return u.toString()
  } catch {
    return null
  }
}

function getHost(raw: string): string | null {
  const normalized = normalizeUrl(raw)
  if (!normalized) return null
  return new URL(normalized).hostname.toLowerCase().replace(/^www\./, '')
}

/** Exact hostname match (so "netflix.com" is not mistaken for "x.com"). */
function detectPlatform(url: string): Platform | null {
  const host = getHost(url)
  if (!host) return null
  return PLATFORMS.find(p => p.domains.some(d => host === d || host.endsWith(`.${d}`))) ?? null
}

const proxyUrl = (raw: string) => `/api/proxy?url=${encodeURIComponent(raw)}`

/* -------------------------------------------------------------------------- */
/*  Component                                                                 */
/* -------------------------------------------------------------------------- */

export default function Hero() {
  const [url, setUrl] = useState('')
  const [status, setStatus] = useState<Status>('idle')
  const [result, setResult] = useState<Result | null>(null)
  const [error, setError] = useState('')
  const [isPlaying, setIsPlaying] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [isMp3Loading, setIsMp3Loading] = useState(false)
  const [mp3Error, setMp3Error] = useState('')
  const [clipboardSuggestion, setClipboardSuggestion] = useState('')
  const [showClipboardBanner, setShowClipboardBanner] = useState(false)
  const hasCheckedClipboard = useRef(false)
  const inputRef = useRef<HTMLInputElement>(null)

  /* ---- PWA install ---- */
  const [installEvent, setInstallEvent] = useState<InstallPromptEvent | null>(null)
  const [isStandalone, setIsStandalone] = useState(false)
  const [isIOS, setIsIOS] = useState(false)
  const [showIOSHint, setShowIOSHint] = useState(false)

  useEffect(() => {
    // Log an install to Supabase once per device (fire-and-forget)
    const trackInstall = (source: 'appinstalled' | 'standalone_launch') => {
      try {
        if (localStorage.getItem('pwa_install_logged')) return
        localStorage.setItem('pwa_install_logged', '1')
      } catch {
        /* storage blocked – still try to log */
      }
      fetch('/api/track-install', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ source }),
        keepalive: true,
      }).catch(() => {})
    }

    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (navigator as any).standalone === true
    setIsStandalone(standalone)
    // Covers iPhone too: iOS never fires "appinstalled", but the installed app opens in standalone mode
    if (standalone) trackInstall('standalone_launch')
    setIsIOS(/iphone|ipad|ipod/i.test(navigator.userAgent))

    const onPrompt = (e: Event) => {
      e.preventDefault()
      setInstallEvent(e as InstallPromptEvent)
    }
    const onInstalled = () => {
      setInstallEvent(null)
      setIsStandalone(true)
      trackInstall('appinstalled')
    }
    window.addEventListener('beforeinstallprompt', onPrompt)
    window.addEventListener('appinstalled', onInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  const handleInstall = async () => {
    if (installEvent) {
      await installEvent.prompt()
      await installEvent.userChoice
      setInstallEvent(null)
    } else if (isIOS) {
      setShowIOSHint(v => !v)
    }
  }

  const canShowInstall = !isStandalone && (!!installEvent || isIOS)

  /* ---- clipboard suggestion ---- */
  useEffect(() => {
    const checkClipboard = async () => {
      if (hasCheckedClipboard.current) return
      if (!navigator.clipboard?.readText) return
      try {
        const text = (await navigator.clipboard.readText()).trim()
        if (text && detectPlatform(text)) {
          setClipboardSuggestion(text)
          setShowClipboardBanner(true)
          hasCheckedClipboard.current = true
        }
      } catch {
        /* permission denied – ignore */
      }
    }

    checkClipboard()
    window.addEventListener('focus', checkClipboard)
    return () => window.removeEventListener('focus', checkClipboard)
  }, [])

  const handlePasteFromClipboard = () => {
    setUrl(clipboardSuggestion)
    setShowClipboardBanner(false)
    setError('')
    inputRef.current?.focus()
  }

  const activePlatform = url ? detectPlatform(url) : null

  /* ---- fetch video info ---- */
  const handleFetch = useCallback(async () => {
    const normalized = normalizeUrl(url)

    if (!normalized) {
      setError('That doesn’t look like a link. Paste the full video URL.')
      setStatus('error')
      return
    }
    if (!detectPlatform(normalized)) {
      setError('This site isn’t supported yet. Try TikTok, X, Instagram, Facebook or LinkedIn.')
      setStatus('error')
      return
    }

    setStatus('loading')
    setError('')
    setResult(null)
    setIsPlaying(false)
    setMp3Error('')

    try {
      const res = await fetch('/api/download', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: normalized }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Download failed')
      setResult(data)
      setStatus('success')
    } catch (err: any) {
      setError(err?.message || 'Something went wrong. Please try again.')
      setStatus('error')
    }
  }, [url])

  const handleReset = () => {
    setUrl('')
    setError('')
    setStatus('idle')
    setResult(null)
    setIsPlaying(false)
    setIsSaving(false)
    setIsMp3Loading(false)
    setMp3Error('')
    hasCheckedClipboard.current = false
    inputRef.current?.focus()
  }

  /* ---- save video / image ---- */
  const handleSaveVideo = () => {
    if (!result) return
    setIsSaving(true)
    const a = document.createElement('a')
    a.href = proxyUrl(result.downloadUrl)
    // result.title already includes the correct extension (.mp4 or .jpg)
    a.download = result.title ?? 'video.mp4'
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    setTimeout(() => setIsSaving(false), 3000)
  }

  /* ---- extract MP3 ---- */
  const handleMp3 = async () => {
    if (!result) return
    setIsMp3Loading(true)
    setMp3Error('')

    try {
      const res = await fetch('/api/mp3', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: normalizeUrl(url) ?? url }),
      })
      const data = await res.json()

      if (!res.ok) {
        setMp3Error(data.error || 'Could not extract audio. Try again.')
        return
      }

      const downloadUrl: string = data.downloadUrl
      if (!downloadUrl) {
        setMp3Error('No audio URL returned. Try again.')
        return
      }

      const filename = `${data.title ?? 'audio'}.mp3`

      try {
        const audioRes = await fetch(downloadUrl)
        if (!audioRes.ok) throw new Error('blob fetch failed')
        const blob = await audioRes.blob()
        const blobUrl = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = blobUrl
        a.download = filename
        document.body.appendChild(a)
        a.click()
        document.body.removeChild(a)
        setTimeout(() => URL.revokeObjectURL(blobUrl), 10_000)
      } catch {
        const a = document.createElement('a')
        a.href = downloadUrl
        a.download = filename
        a.target = '_blank'
        a.rel = 'noopener noreferrer'
        document.body.appendChild(a)
        a.click()
        document.body.removeChild(a)
      }
    } catch {
      setMp3Error('Failed to extract audio. Try again.')
    } finally {
      setIsMp3Loading(false)
    }
  }

  const isImage = result?.mediaType === 'image'
  const resultPlatform = result ? PLATFORMS.find(p => p.label === result.platform) : undefined
  const hasError = status === 'error' && !!error

  /* ---------------------------------------------------------------------- */
  /*  Render                                                                */
  /* ---------------------------------------------------------------------- */

  return (
    <section className="relative isolate flex min-h-[90svh] w-full flex-col items-center justify-center overflow-hidden bg-black px-4 pb-16 pt-28 sm:px-6 sm:pb-20 sm:pt-32">
      {/* Background glow */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        {/* purple wash from the top, fading to black */}
        <div className="absolute inset-0 bg-gradient-to-b from-purple-950/70 via-violet-950/20 to-black" />
        {/* main glow */}
        <div className="absolute left-1/2 top-1/3 h-[320px] w-[320px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-gradient-to-br from-violet-600/40 via-purple-600/30 to-fuchsia-600/30 blur-[100px] sm:h-[520px] sm:w-[820px] sm:blur-[140px]" />
      </div>

      {/* Badge */}
      <div className="mb-5 flex max-w-full items-center gap-2 rounded-full border border-purple-500/30 bg-purple-500/10 px-3.5 py-1.5 sm:mb-6 sm:px-4">
        <span className="h-1.5 w-1.5 shrink-0 animate-pulse rounded-full bg-violet-400 motion-reduce:animate-none" />
        <span className="truncate text-[11px] font-medium tracking-wide text-violet-300 sm:text-xs">
          100% free · Unlimited downloads · MP3 included
        </span>
      </div>

      {/* Headline */}
      <h1 className="mb-4 max-w-4xl text-balance text-center text-[2.5rem] font-black leading-[1.05] tracking-tighter text-white sm:text-5xl md:text-6xl lg:text-7xl">
        Download any video{' '}
        <br className="hidden sm:block" />
        <span className={ui.gradientText}>from anywhere.</span>
      </h1>

      <p className="mb-8 max-w-xl text-balance text-center text-sm leading-relaxed text-zinc-400 sm:mb-10 sm:text-base md:mb-12 md:text-lg">
        Paste a link from TikTok, X, Instagram, Facebook or LinkedIn — download the video or
        extract the MP3, completely free.
      </p>

      {/* ------------------------------------------------------------------ */}
      {/*  Input + results                                                    */}
      {/* ------------------------------------------------------------------ */}
      <div className="w-full max-w-2xl">
        {/* Clipboard banner */}
        {showClipboardBanner && (
          <div
            role="status"
            className="mb-3 flex items-center justify-between gap-3 rounded-xl border border-violet-500/30 bg-violet-500/10 px-3 py-2.5 sm:px-4"
          >
            <div className="flex min-w-0 items-center gap-2">
              <ClipboardPaste className="h-4 w-4 shrink-0 text-violet-400" aria-hidden="true" />
              <span className="truncate text-xs text-violet-200">Video link copied. Paste it?</span>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <button
                onClick={handlePasteFromClipboard}
                className={`rounded-lg bg-violet-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-violet-500 ${ui.focus}`}
              >
                Paste
              </button>
              <button
                onClick={() => setShowClipboardBanner(false)}
                aria-label="Dismiss"
                className={`rounded-md p-1 text-zinc-500 transition hover:text-white ${ui.focus}`}
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {/* Input card */}
        <div
          className={`rounded-2xl px-3 py-1.5 transition-all duration-300 sm:px-4 ${ui.card} ${
            hasError
              ? 'border-red-500/60 shadow-lg shadow-red-500/10'
              : 'focus-within:border-violet-500/60 focus-within:shadow-lg focus-within:shadow-violet-500/10'
          }`}
        >
          <div className="flex items-center gap-2.5">
            {activePlatform ? (
              <span
                title={activePlatform.label}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2 py-1.5 text-xs font-semibold transition-all duration-300 sm:px-2.5 ${activePlatform.color}`}
              >
                <activePlatform.icon className="h-4 w-4" aria-hidden="true" />
                <span className="hidden md:inline">{activePlatform.label}</span>
                <span className="sr-only md:hidden">{activePlatform.label}</span>
              </span>
            ) : (
              <Link2 className="h-5 w-5 shrink-0 text-zinc-500" aria-hidden="true" />
            )}

            <input
              ref={inputRef}
              type="text"
              inputMode="url"
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              aria-label="Video URL"
              aria-invalid={hasError}
              value={url}
              onChange={e => {
                setUrl(e.target.value)
                setError('')
                setMp3Error('')
                if (status === 'error') setStatus('idle')
                if (status === 'success') {
                  setStatus('idle')
                  setResult(null)
                  setIsPlaying(false)
                }
              }}
              onKeyDown={e => {
                if (e.key === 'Enter' && status !== 'success' && status !== 'loading') handleFetch()
              }}
              placeholder="Paste video link here…"
              className="h-12 min-w-0 flex-1 bg-transparent text-base text-white outline-none placeholder:text-zinc-600 sm:text-sm"
            />

            {url && (
              <button
                onClick={handleReset}
                aria-label="Clear"
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-zinc-800 text-zinc-400 transition hover:bg-zinc-700 hover:text-white ${ui.focus}`}
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Download button (outside the input box) */}
        {status !== 'success' && (
          <button
            onClick={handleFetch}
            disabled={status === 'loading' || !url.trim()}
            className={`mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-xl px-6 text-sm font-semibold transition-all disabled:cursor-not-allowed disabled:opacity-50 ${ui.gradientBtn} ${ui.focus}`}
          >
            {status === 'loading' ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Download className="h-4 w-4" aria-hidden="true" />
            )}
            {status === 'loading' ? 'Fetching…' : 'Download'}
          </button>
        )}

        {/* Error */}
        {error && (
          <div role="alert" className="mt-3 flex items-start gap-2 px-1 text-sm text-red-400">
            <XCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        {/* Loading skeleton */}
        {status === 'loading' && (
          <div
            aria-hidden
            className={`mt-4 overflow-hidden rounded-2xl ${ui.card}`}
          >
            <div className="h-11 border-b border-zinc-800" />
            <div className="h-48 animate-pulse bg-zinc-900 motion-reduce:animate-none sm:h-64" />
          </div>
        )}

        {/* Success card */}
        {status === 'success' && result && (
          <div className={`mt-4 overflow-hidden rounded-2xl shadow-2xl shadow-violet-500/5 ${ui.card}`}>
            {/* Header */}
            <div className="flex items-center justify-between gap-3 border-b border-zinc-800 px-3 py-3 sm:px-4">
              <div className="flex min-w-0 items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
                <span className="truncate text-sm font-medium text-white">{result.title}</span>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {result.quality && (
                  <span className="rounded-full border border-violet-500/40 bg-violet-500/10 px-2 py-0.5 text-xs font-bold text-violet-300">
                    {result.quality}p
                  </span>
                )}
                {resultPlatform && (
                  <span
                    title={result.platform}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-1 text-xs font-semibold ${resultPlatform.color}`}
                  >
                    <resultPlatform.icon className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="hidden sm:inline">{result.platform}</span>
                    <span className="sr-only sm:hidden">{result.platform}</span>
                  </span>
                )}
              </div>
            </div>

            {/* Preview */}
            <div className="relative bg-black">
              {isImage ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={proxyUrl(result.downloadUrl)}
                  alt={result.title}
                  className="mx-auto max-h-[60svh] w-full bg-black object-contain"
                />
              ) : !isPlaying ? (
                <button
                  type="button"
                  onClick={() => setIsPlaying(true)}
                  aria-label="Preview video"
                  className={`group relative flex h-56 w-full items-center justify-center bg-zinc-950 sm:h-72 md:h-80 ${ui.focus}`}
                >
                  <div className="absolute inset-0 overflow-hidden">
                    <video
                      src={proxyUrl(result.downloadUrl)}
                      className="h-full w-full scale-110 object-cover opacity-30 blur-xl"
                      muted
                      playsInline
                      preload="metadata"
                    />
                  </div>
                  <div className="relative z-10 flex flex-col items-center gap-3">
                    <div className="flex h-16 w-16 items-center justify-center rounded-full border border-white/20 bg-white/10 backdrop-blur-sm transition-all duration-300 group-hover:scale-110 group-hover:bg-white/20 motion-reduce:transition-none">
                      <Play className="ml-1 h-7 w-7 fill-white text-white" aria-hidden="true" />
                    </div>
                    <span className="text-xs text-zinc-400">Tap to preview</span>
                  </div>
                </button>
              ) : (
                <video
                  src={proxyUrl(result.downloadUrl)}
                  controls
                  autoPlay
                  playsInline
                  className="mx-auto max-h-[60svh] w-full bg-black object-contain"
                  preload="auto"
                  onError={() => setIsPlaying(false)}
                />
              )}
            </div>

            {/* Actions */}
            <div className="flex flex-col gap-2 p-3 sm:p-4">
              <div className={`grid gap-2 ${isImage ? 'grid-cols-1' : 'sm:grid-cols-2'}`}>
                <button
                  onClick={handleSaveVideo}
                  disabled={isSaving}
                  className={`flex h-12 w-full items-center justify-center gap-2 rounded-xl text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-80 ${ui.gradientBtn} ${ui.focus}`}
                >
                  {isSaving ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      Downloading…
                    </>
                  ) : (
                    <>
                      <Download className="h-4 w-4" aria-hidden="true" />
                      {isImage ? 'Download image' : 'Download video'}
                      {result.quality ? ` (${result.quality}p)` : ''}
                    </>
                  )}
                </button>

                {!isImage && (
                  <button
                    onClick={handleMp3}
                    disabled={isMp3Loading}
                    className={`flex h-12 w-full items-center justify-center gap-2 rounded-xl text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${ui.softBtn} ${ui.focus}`}
                  >
                    {isMp3Loading ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                        Extracting audio…
                      </>
                    ) : (
                      <>
                        <Music className="h-4 w-4" aria-hidden="true" />
                        Download MP3
                      </>
                    )}
                  </button>
                )}
              </div>

              {mp3Error && (
                <div role="alert" className="flex items-center gap-1.5 px-1">
                  <XCircle className="h-3.5 w-3.5 shrink-0 text-red-400" aria-hidden="true" />
                  <span className="text-xs text-red-400">{mp3Error}</span>
                </div>
              )}

              <button
                onClick={handleReset}
                className={`mt-1 inline-flex items-center justify-center gap-1.5 self-center rounded-md px-2 py-1 text-xs text-zinc-500 transition hover:text-white ${ui.focus}`}
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Download another
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Platform icons */}
      <ul className="mt-10 flex flex-wrap items-center justify-center gap-2.5 sm:mt-12 sm:gap-3">
        {PLATFORMS.map(p => {
          const isActive = activePlatform?.label === p.label
          return (
            <li
              key={p.label}
              title={p.label}
              className={`grid size-10 cursor-default place-items-center rounded-xl border transition-all duration-300 sm:size-11 ${
                isActive
                  ? `${p.color} scale-110`
                  : 'border-zinc-800 bg-zinc-900/60 text-zinc-500 hover:border-zinc-600 hover:text-zinc-300'
              }`}
            >
              <p.icon className="h-5 w-5" aria-hidden="true" />
              <span className="sr-only">{p.label}</span>
            </li>
          )
        })}
      </ul>

      {/* Install app (PWA) */}
      {canShowInstall && (
        <div className="mt-6 flex flex-col items-center gap-2">
          <button
            onClick={handleInstall}
            className={`inline-flex h-10 items-center gap-2 rounded-full px-5 text-sm font-semibold transition ${ui.softBtn} ${ui.focus}`}
          >
            <Smartphone className="h-4 w-4" aria-hidden="true" />
            Install app
          </button>
          {showIOSHint && (
            <p className="flex max-w-xs items-center gap-1.5 text-center text-xs text-zinc-400">
              Tap <Share className="inline h-3.5 w-3.5" aria-hidden="true" /> Share, then “Add to Home Screen”.
            </p>
          )}
        </div>
      )}
    </section>
  )
}