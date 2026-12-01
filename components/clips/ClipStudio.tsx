'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { AnimatePresence, motion } from 'motion/react'
import {
  Upload,
  Link2,
  Scissors,
  Download,
  Loader2,
  Trash2,
  Smartphone,
  Monitor,
  Play,
  Sparkles,
  ShieldCheck,
  Plus,
  RotateCcw,
  Film,
} from 'lucide-react'
import { cutClip, loadSource } from '@/lib/clipper/ffmpeg'
import Timeline from '@/components/clips/Timeline'

type Clip = {
  id: string
  start: number
  end: number
  vertical: boolean
  status: 'idle' | 'working' | 'done' | 'error'
  progress: number
  url?: string
  error?: string
}

type SourceMode = 'upload' | 'youtube'

const EMAIL_KEY = 'clipio_email'

const panel =
  'rounded-2xl border border-[rgba(206,190,241,0.19)] bg-[linear-gradient(145deg,rgba(25,24,33,0.96),rgba(13,13,18,0.97))] shadow-[0_28px_90px_rgba(0,0,0,0.47),0_0_85px_rgba(136,91,214,0.10)]'
const inputCls =
  'w-full rounded-xl border border-white/10 bg-black/40 px-4 py-3 text-sm text-white placeholder-zinc-500 outline-none transition focus:border-violet-400/70 focus:bg-black/60'
const primaryBtn =
  'inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 px-5 py-3 text-sm font-bold text-white shadow-[0_8px_30px_rgba(139,92,246,0.35)] transition hover:-translate-y-0.5 hover:shadow-[0_12px_36px_rgba(168,85,247,0.5)] active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0'
const ghostBtn =
  'inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-xs font-semibold text-zinc-200 transition hover:border-violet-400/50 hover:bg-white/[0.08] disabled:cursor-not-allowed disabled:opacity-50'

function fmt(t: number): string {
  const m = Math.floor(t / 60)
  const s = t - m * 60
  return `${m}:${s.toFixed(1).padStart(4, '0')}`
}

export default function ClipStudio() {
  const [mode, setMode] = useState<SourceMode>('upload')
  const [videoUrl, setVideoUrl] = useState<string | null>(null)
  const [videoName, setVideoName] = useState('')
  const [duration, setDuration] = useState(0)
  const [current, setCurrent] = useState(0)
  const [preparing, setPreparing] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [needsPro, setNeedsPro] = useState(false)
  const [dragOver, setDragOver] = useState(false)

  const [ytUrl, setYtUrl] = useState('')
  const [email, setEmail] = useState('')
  const [fetchingYt, setFetchingYt] = useState(false)

  const [draftStart, setDraftStart] = useState(0)
  const [draftEnd, setDraftEnd] = useState(0)
  const [vertical, setVertical] = useState(true)
  const [clips, setClips] = useState<Clip[]>([])
  const [busy, setBusy] = useState(false)

  const videoRef = useRef<HTMLVideoElement>(null)
  const sourceNameRef = useRef<string | null>(null)
  const clipUrlsRef = useRef<string[]>([])
  const previewEndRef = useRef<number | null>(null)

  useEffect(() => {
    try {
      const saved = localStorage.getItem(EMAIL_KEY)
      if (saved) setEmail(saved)
    } catch {
      // localStorage unavailable
    }
  }, [])

  useEffect(() => {
    return () => {
      clipUrlsRef.current.forEach((u) => URL.revokeObjectURL(u))
    }
  }, [])

  useEffect(() => {
    if (!message) return
    const t = setTimeout(() => setMessage(null), 5000)
    return () => clearTimeout(t)
  }, [message])

  const useSource = useCallback(
    async (blob: Blob, name: string) => {
      setMessage(null)
      setClips([])
      setPreparing(true)
      sourceNameRef.current = null

      setVideoUrl((old) => {
        if (old) URL.revokeObjectURL(old)
        return URL.createObjectURL(blob)
      })
      setVideoName(name)

      try {
        sourceNameRef.current = await loadSource(blob)
      } catch (err) {
        console.error(err)
        setMessage('Could not prepare this video. Try a smaller MP4 file.')
      } finally {
        setPreparing(false)
      }
    },
    []
  )

  async function pickFile(file: File | undefined) {
    if (!file) return
    if (!file.type.startsWith('video/')) {
      setMessage('Please choose a video file.')
      return
    }
    await useSource(file, file.name)
  }

  async function handleYoutube() {
    setMessage(null)
    setNeedsPro(false)

    if (!ytUrl.trim()) {
      setMessage('Paste a YouTube link first.')
      return
    }
    if (!email.trim()) {
      setMessage('Enter your Pro email to use YouTube links.')
      return
    }

    try {
      localStorage.setItem(EMAIL_KEY, email.trim())
    } catch {
      // ignore
    }

    setFetchingYt(true)
    try {
      const res = await fetch('/api/youtube', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: ytUrl.trim(), email: email.trim() }),
      })
      const data = await res.json()

      if (res.status === 403 && data.requiresSubscription) {
        setNeedsPro(true)
        return
      }
      if (!res.ok || !data.downloadUrl) {
        setMessage(data.error || 'Could not fetch this YouTube video.')
        return
      }

      const videoRes = await fetch(`/api/proxy?url=${encodeURIComponent(data.downloadUrl)}`)
      if (!videoRes.ok) {
        setMessage('Could not download the video. Try again.')
        return
      }
      const blob = await videoRes.blob()
      await useSource(blob, data.title || 'YouTube video')
    } catch (err) {
      console.error(err)
      setMessage('Something went wrong. Try again.')
    } finally {
      setFetchingYt(false)
    }
  }

  function resetAll() {
    if (busy) return
    clipUrlsRef.current.forEach((u) => URL.revokeObjectURL(u))
    clipUrlsRef.current = []
    setVideoUrl((old) => {
      if (old) URL.revokeObjectURL(old)
      return null
    })
    sourceNameRef.current = null
    setClips([])
    setVideoName('')
    setDuration(0)
    setCurrent(0)
    setMessage(null)
  }

  function onLoadedMetadata() {
    const v = videoRef.current
    if (!v) return
    setDuration(v.duration)
    setDraftStart(0)
    setDraftEnd(Math.min(30, v.duration))
  }

  function onTimeUpdate() {
    const v = videoRef.current
    if (!v) return
    setCurrent(v.currentTime)
    if (previewEndRef.current !== null && v.currentTime >= previewEndRef.current) {
      v.pause()
      previewEndRef.current = null
    }
  }

  function seek(t: number) {
    const v = videoRef.current
    if (!v) return
    previewEndRef.current = null
    v.currentTime = t
    setCurrent(t)
  }

  function previewSelection() {
    const v = videoRef.current
    if (!v) return
    v.currentTime = draftStart
    previewEndRef.current = draftEnd
    void v.play()
  }

  function setLength(seconds: number) {
    setDraftEnd(Math.min(duration, draftStart + seconds))
  }

  function onTrim(s: number, e: number) {
    setDraftStart(s)
    setDraftEnd(e)
  }

  function addClip() {
    setMessage(null)
    if (draftEnd - draftStart < 1) {
      setMessage('A clip must be at least 1 second long.')
      return
    }
    if (draftEnd > duration + 0.05) {
      setMessage('End time is past the end of the video.')
      return
    }
    setClips((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        start: draftStart,
        end: draftEnd,
        vertical,
        status: 'idle',
        progress: 0,
      },
    ])
  }

  function removeClip(id: string) {
    setClips((prev) => prev.filter((c) => c.id !== id))
  }

  function patchClip(id: string, patch: Partial<Clip>) {
    setClips((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)))
  }

  async function runClip(clip: Clip) {
    const source = sourceNameRef.current
    if (!source) {
      setMessage('Video is still preparing. Wait a moment.')
      return
    }
    patchClip(clip.id, { status: 'working', progress: 0, error: undefined })
    try {
      const blob = await cutClip(
        source,
        { start: clip.start, end: clip.end, vertical: clip.vertical },
        (p) => patchClip(clip.id, { progress: p })
      )
      const url = URL.createObjectURL(blob)
      clipUrlsRef.current.push(url)
      patchClip(clip.id, { status: 'done', progress: 1, url })
    } catch (err) {
      console.error(err)
      patchClip(clip.id, { status: 'error', error: 'Export failed. Try a shorter clip.' })
    }
  }

  async function exportOne(clip: Clip) {
    if (busy) return
    setBusy(true)
    await runClip(clip)
    setBusy(false)
  }

  async function exportAll() {
    if (busy) return
    setBusy(true)
    for (const clip of clips) {
      if (clip.status !== 'done') await runClip(clip)
    }
    setBusy(false)
  }

  const hasVideo = videoUrl !== null

  return (
    <main className="relative isolate min-h-screen overflow-hidden bg-[#09090d] text-[#f5f4f8]">
      {/* dotted grid + glow, same as the landing page */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(rgba(255,255,255,0.14)_0.7px,transparent_0.7px)] bg-[length:30px_30px] opacity-[0.13] [mask-image:linear-gradient(to_bottom,black,transparent_50rem)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-1/2 -z-10 h-[760px] w-[min(1050px,100vw)] -translate-x-1/2 bg-[radial-gradient(ellipse_at_50%_12%,rgba(116,72,196,0.25),transparent_62%)]"
      />

      {/* header */}
      <header className="mx-auto flex h-[72px] w-[min(1180px,calc(100%-40px))] items-center justify-between border-b border-white/[0.065]">
        <Link href="/" className="text-xl font-black tracking-tight text-white">
          Clipio
        </Link>
        <nav className="flex items-center gap-6 text-[13px] font-medium">
          <Link href="/app" className="text-[#b1afbb] transition-colors hover:text-white">
            Downloader
          </Link>
          <span className="rounded-full border border-violet-400/40 bg-violet-500/10 px-3 py-1 text-[#d7c6ff]">
            Clip Studio
          </span>
        </nav>
      </header>

      <div className="mx-auto w-[min(1180px,calc(100%-40px))] pb-24">
        <AnimatePresence mode="wait">
          {!hasVideo ? (
            <motion.section
              key="start"
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.5, ease: [0.2, 0.7, 0.2, 1] }}
              className="relative pt-14 text-center md:pt-20"
            >
              <div className="mx-auto inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-1.5 text-xs text-[#d7c6ff]">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-fuchsia-400 opacity-70" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-fuchsia-400" />
                </span>
                New · Clip Studio
              </div>

              <h1 className="mx-auto mt-6 max-w-3xl text-4xl font-black leading-[1.05] tracking-tight md:text-6xl">
                Turn long videos into{' '}
                <span className="bg-gradient-to-r from-violet-400 via-fuchsia-400 to-pink-400 bg-clip-text text-transparent">
                  viral clips
                </span>
              </h1>
              <p className="mx-auto mt-5 max-w-xl text-[15px] leading-relaxed text-[#92919e]">
                Upload a video or paste a YouTube link, trim the best moments and export vertical clips for Shorts, Reels and TikTok. Cut right in your browser.
              </p>

              {/* floating decorative cards */}
              <motion.div
                initial={{ opacity: 0, x: -30 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.5, duration: 0.7 }}
                className="absolute top-52 left-0 hidden animate-card-float rounded-xl border border-white/10 bg-[rgba(25,24,32,0.97)] px-3.5 py-2.5 text-left shadow-[0_14px_40px_rgba(0,0,0,0.36)] xl:block"
              >
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-violet-600 to-fuchsia-600">
                    <Scissors size={16} />
                  </div>
                  <div>
                    <p className="text-xs font-bold">Clip 1 · 0:12 → 0:41</p>
                    <p className="text-[11px] text-zinc-500">9:16 · ready</p>
                  </div>
                </div>
              </motion.div>
              <motion.div
                initial={{ opacity: 0, x: 30 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.7, duration: 0.7 }}
                className="absolute top-80 right-0 hidden animate-window-float rounded-xl border border-white/10 bg-[rgba(25,24,32,0.97)] px-3.5 py-2.5 text-left shadow-[0_14px_40px_rgba(0,0,0,0.36)] xl:block"
              >
                <div className="flex items-center gap-2.5">
                  <ShieldCheck size={18} className="text-emerald-400" />
                  <div>
                    <p className="text-xs font-bold">Stays on this device</p>
                    <p className="text-[11px] text-zinc-500">Nothing is uploaded</p>
                  </div>
                </div>
              </motion.div>

              {/* source card */}
              <div className={`${panel} relative mx-auto mt-12 w-[min(680px,100%)] p-5 text-left md:p-6`}>
                {/* tabs with sliding pill */}
                <div className="relative mb-5 grid grid-cols-2 rounded-xl border border-white/10 bg-black/30 p-1">
                  {(['upload', 'youtube'] as const).map((m) => (
                    <button
                      key={m}
                      onClick={() => setMode(m)}
                      className="relative z-10 flex items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-semibold transition-colors"
                      style={{ color: mode === m ? '#fff' : '#92919e' }}
                    >
                      {mode === m && (
                        <motion.span
                          layoutId="tab-pill"
                          className="absolute inset-0 -z-10 rounded-lg bg-gradient-to-r from-violet-600/80 to-fuchsia-600/80"
                          transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                        />
                      )}
                      {m === 'upload' ? <Upload size={15} /> : <Link2 size={15} />}
                      {m === 'upload' ? 'Upload video' : 'YouTube link'}
                    </button>
                  ))}
                </div>

                <AnimatePresence mode="wait">
                  {mode === 'upload' ? (
                    <motion.label
                      key="upload"
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.2 }}
                      onDragOver={(e) => {
                        e.preventDefault()
                        setDragOver(true)
                      }}
                      onDragLeave={() => setDragOver(false)}
                      onDrop={(e) => {
                        e.preventDefault()
                        setDragOver(false)
                        void pickFile(e.dataTransfer.files?.[0])
                      }}
                      className={`group flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-14 text-center transition-all duration-300 ${
                        dragOver
                          ? 'scale-[1.01] border-fuchsia-400 bg-fuchsia-500/10'
                          : 'border-white/15 bg-white/[0.02] hover:border-violet-400/70 hover:bg-violet-500/[0.06]'
                      }`}
                    >
                      <motion.div
                        animate={{ y: [0, -6, 0] }}
                        transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
                        className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600 to-fuchsia-600 shadow-[0_10px_40px_rgba(168,85,247,0.45)]"
                      >
                        <Upload size={24} />
                      </motion.div>
                      <p className="text-base font-bold text-white">Drop your video here</p>
                      <p className="mt-1 text-sm text-zinc-500">or click to browse · MP4 works best</p>
                      <input
                        type="file"
                        accept="video/*"
                        className="hidden"
                        onChange={(e) => void pickFile(e.target.files?.[0])}
                      />
                    </motion.label>
                  ) : (
                    <motion.div
                      key="youtube"
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.2 }}
                      className="space-y-3"
                    >
                      <input
                        className={inputCls}
                        placeholder="Your Pro email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        type="email"
                      />
                      <input
                        className={inputCls}
                        placeholder="https://www.youtube.com/watch?v=..."
                        value={ytUrl}
                        onChange={(e) => setYtUrl(e.target.value)}
                      />
                      <button
                        onClick={handleYoutube}
                        disabled={fetchingYt || preparing}
                        className={`${primaryBtn} w-full`}
                      >
                        {fetchingYt ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
                        {fetchingYt ? 'Fetching video…' : 'Load video'}
                      </button>
                      {needsPro && (
                        <p className="text-sm text-fuchsia-300">
                          YouTube clipping is a Pro feature.{' '}
                          <Link href="/pricing" className="font-semibold underline">
                            See pricing
                          </Link>
                        </p>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>

                {preparing && (
                  <p className="mt-4 flex items-center gap-2 text-sm text-zinc-400">
                    <Loader2 size={14} className="animate-spin" /> Preparing editor…
                  </p>
                )}
              </div>
            </motion.section>
          ) : (
            <motion.section
              key="workspace"
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.5, ease: [0.2, 0.7, 0.2, 1] }}
              className="pt-8"
            >
              {/* workspace breadcrumb */}
              <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                <p className="flex min-w-0 items-center gap-2 text-sm text-zinc-500">
                  <span>Workspace</span>
                  <span>/</span>
                  <span>Clip Studio</span>
                  <span>/</span>
                  <span className="max-w-[220px] truncate font-semibold text-white">{videoName}</span>
                  <span className="hidden rounded-full border border-emerald-400/30 bg-emerald-400/10 px-2.5 py-0.5 text-[11px] text-emerald-300 sm:inline">
                    On this device
                  </span>
                </p>
                <button onClick={resetAll} disabled={busy} className={ghostBtn}>
                  <RotateCcw size={13} /> New video
                </button>
              </div>

              <div className="grid gap-6 lg:grid-cols-[1.35fr_1fr]">
                {/* LEFT: player + timeline */}
                <div className="space-y-6">
                  <div className={`${panel} overflow-hidden p-2`}>
                    <video
                      ref={videoRef}
                      src={videoUrl ?? undefined}
                      controls
                      playsInline
                      onLoadedMetadata={onLoadedMetadata}
                      onTimeUpdate={onTimeUpdate}
                      className="mx-auto max-h-[440px] w-full rounded-xl bg-black"
                    />
                  </div>

                  <div className={`${panel} p-5`}>
                    {duration > 0 ? (
                      <Timeline
                        duration={duration}
                        start={draftStart}
                        end={draftEnd}
                        current={current}
                        onChange={onTrim}
                        onSeek={seek}
                      />
                    ) : (
                      <p className="flex items-center gap-2 text-sm text-zinc-500">
                        <Loader2 size={14} className="animate-spin" /> Reading video…
                      </p>
                    )}

                    <div className="mt-5 flex flex-wrap items-center gap-2">
                      <button onClick={previewSelection} className={ghostBtn}>
                        <Play size={13} /> Preview
                      </button>
                      <button onClick={() => setDraftStart(Math.min(current, draftEnd - 1))} className={ghostBtn}>
                        Start at playhead
                      </button>
                      <button onClick={() => setDraftEnd(Math.max(current, draftStart + 1))} className={ghostBtn}>
                        End at playhead
                      </button>
                      <span className="mx-1 hidden h-5 w-px bg-white/10 sm:block" />
                      {[15, 30, 60].map((n) => (
                        <button key={n} onClick={() => setLength(n)} className={ghostBtn}>
                          {n}s
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* RIGHT: settings + clips */}
                <div className="space-y-6">
                  <div className={`${panel} p-5`}>
                    <h2 className="text-sm font-bold text-white">Clip settings</h2>

                    <div className="relative mt-4 grid grid-cols-2 rounded-xl border border-white/10 bg-black/30 p-1">
                      {[
                        { v: true, label: '9:16 Vertical', icon: Smartphone },
                        { v: false, label: 'Original', icon: Monitor },
                      ].map((o) => (
                        <button
                          key={o.label}
                          onClick={() => setVertical(o.v)}
                          className="relative z-10 flex items-center justify-center gap-2 rounded-lg py-2.5 text-xs font-semibold transition-colors"
                          style={{ color: vertical === o.v ? '#fff' : '#92919e' }}
                        >
                          {vertical === o.v && (
                            <motion.span
                              layoutId="ratio-pill"
                              className="absolute inset-0 -z-10 rounded-lg bg-gradient-to-r from-violet-600/80 to-fuchsia-600/80"
                              transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                            />
                          )}
                          <o.icon size={14} />
                          {o.label}
                        </button>
                      ))}
                    </div>

                    <div className="mt-4 flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm">
                      <span className="text-zinc-400">Length</span>
                      <span className="font-mono font-bold text-white">{fmt(Math.max(0, draftEnd - draftStart))}</span>
                    </div>

                    <button onClick={addClip} disabled={preparing} className={`${primaryBtn} mt-4 w-full`}>
                      {preparing ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />}
                      {preparing ? 'Preparing…' : 'Add clip'}
                    </button>
                  </div>

                  <div className={`${panel} p-5`}>
                    <div className="mb-4 flex items-center justify-between">
                      <h2 className="text-sm font-bold text-white">
                        Your clips <span className="text-zinc-500">({clips.length})</span>
                      </h2>
                      {clips.length > 1 && (
                        <button onClick={exportAll} disabled={busy || preparing} className={ghostBtn}>
                          {busy ? <Loader2 size={13} className="animate-spin" /> : <Scissors size={13} />}
                          Export all
                        </button>
                      )}
                    </div>

                    {clips.length === 0 ? (
                      <div className="flex flex-col items-center rounded-xl border border-dashed border-white/10 px-4 py-9 text-center">
                        <Film size={22} className="mb-2 text-zinc-600" />
                        <p className="text-sm text-zinc-500">No clips yet. Trim a moment and hit Add clip.</p>
                      </div>
                    ) : (
                      <ul className="space-y-3">
                        <AnimatePresence initial={false}>
                          {clips.map((clip, i) => (
                            <motion.li
                              key={clip.id}
                              layout
                              initial={{ opacity: 0, y: 14, scale: 0.97 }}
                              animate={{ opacity: 1, y: 0, scale: 1 }}
                              exit={{ opacity: 0, x: 40, scale: 0.95 }}
                              transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                              className="overflow-hidden rounded-xl border border-white/10 bg-white/[0.03]"
                            >
                              <div className="flex gap-3 p-3">
                                {clip.status === 'done' && clip.url ? (
                                  <video
                                    src={clip.url}
                                    controls
                                    playsInline
                                    className={`shrink-0 rounded-lg bg-black object-cover ${
                                      clip.vertical ? 'aspect-[9/16] w-20' : 'aspect-video w-32'
                                    }`}
                                  />
                                ) : (
                                  <div
                                    className={`flex shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-violet-600/30 to-fuchsia-600/30 ${
                                      clip.vertical ? 'aspect-[9/16] w-20' : 'aspect-video w-32'
                                    }`}
                                  >
                                    {clip.status === 'working' ? (
                                      <Loader2 size={20} className="animate-spin text-fuchsia-300" />
                                    ) : (
                                      <Scissors size={18} className="text-violet-300" />
                                    )}
                                  </div>
                                )}

                                <div className="flex min-w-0 flex-1 flex-col justify-between">
                                  <div>
                                    <p className="text-sm font-bold text-white">Clip {i + 1}</p>
                                    <p className="font-mono text-[11px] text-zinc-500">
                                      {fmt(clip.start)} → {fmt(clip.end)} · {clip.vertical ? '9:16' : 'Original'}
                                    </p>
                                    {clip.status === 'error' && (
                                      <p className="mt-1 text-xs text-red-400">{clip.error}</p>
                                    )}
                                  </div>

                                  <div className="mt-2 flex items-center gap-2">
                                    {clip.status === 'done' && clip.url ? (
                                      <a
                                        href={clip.url}
                                        download={`clipio-clip-${i + 1}.mp4`}
                                        className={`${ghostBtn} border-violet-400/50 text-white`}
                                      >
                                        <Download size={13} /> Download
                                      </a>
                                    ) : (
                                      <button
                                        onClick={() => exportOne(clip)}
                                        disabled={busy || preparing}
                                        className={ghostBtn}
                                      >
                                        {clip.status === 'working' ? (
                                          <>{Math.round(clip.progress * 100)}%</>
                                        ) : (
                                          <>
                                            <Scissors size={13} /> Export
                                          </>
                                        )}
                                      </button>
                                    )}
                                    <button
                                      onClick={() => removeClip(clip.id)}
                                      disabled={clip.status === 'working'}
                                      className={ghostBtn}
                                      aria-label="Remove clip"
                                    >
                                      <Trash2 size={13} />
                                    </button>
                                  </div>
                                </div>
                              </div>

                              {clip.status === 'working' && (
                                <div className="h-1 w-full bg-white/5">
                                  <motion.div
                                    className="h-full bg-gradient-to-r from-violet-500 to-fuchsia-500"
                                    animate={{ width: `${Math.max(4, clip.progress * 100)}%` }}
                                    transition={{ ease: 'easeOut', duration: 0.3 }}
                                  />
                                </div>
                              )}
                            </motion.li>
                          ))}
                        </AnimatePresence>
                      </ul>
                    )}
                  </div>
                </div>
              </div>
            </motion.section>
          )}
        </AnimatePresence>
      </div>

      {/* toast */}
      <AnimatePresence>
        {message && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-xl border border-red-400/30 bg-[rgba(30,12,16,0.97)] px-5 py-3 text-sm text-red-300 shadow-[0_14px_40px_rgba(0,0,0,0.5)]"
          >
            {message}
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  )
}