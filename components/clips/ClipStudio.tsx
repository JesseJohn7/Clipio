'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { Upload, Link2, Scissors, Download, Loader2, Trash2, Smartphone } from 'lucide-react'
import { cutClip, loadSource } from '@/lib/clipper/ffmpeg'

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
  const [preparing, setPreparing] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [needsPro, setNeedsPro] = useState(false)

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

  async function useSource(blob: Blob, name: string) {
    setMessage(null)
    setClips([])
    setPreparing(true)
    sourceNameRef.current = null

    if (videoUrl) URL.revokeObjectURL(videoUrl)
    const url = URL.createObjectURL(blob)
    setVideoUrl(url)
    setVideoName(name)

    try {
      sourceNameRef.current = await loadSource(blob)
    } catch (err) {
      console.error(err)
      setMessage('Could not prepare this video. Try a smaller MP4 file.')
    } finally {
      setPreparing(false)
    }
  }

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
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

  function onLoadedMetadata() {
    const v = videoRef.current
    if (!v) return
    setDuration(v.duration)
    setDraftStart(0)
    setDraftEnd(Math.min(30, v.duration))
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

  const inputCls =
    'w-full rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-3 text-sm text-white placeholder-zinc-500 outline-none focus:border-violet-500'
  const primaryBtn =
    'inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 px-5 py-3 text-sm font-bold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50'
  const ghostBtn =
    'inline-flex items-center justify-center gap-2 rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-2.5 text-xs font-semibold text-zinc-200 transition hover:border-zinc-600 disabled:cursor-not-allowed disabled:opacity-50'

  return (
    <main className="mx-auto max-w-4xl px-5 py-10 md:px-8">
      <h1 className="text-3xl font-black tracking-tight text-white md:text-4xl">
        Clip <span className="bg-gradient-to-r from-violet-400 to-fuchsia-400 bg-clip-text text-transparent">Studio</span>
      </h1>
      <p className="mt-2 text-sm text-zinc-400">
        Turn long videos into short clips for Shorts, Reels and TikTok. Everything is cut in your browser.
      </p>

      {/* Source picker */}
      <section className="mt-8 rounded-2xl border border-zinc-800 bg-zinc-950/60 p-5">
        <div className="mb-4 flex gap-2">
          <button
            onClick={() => setMode('upload')}
            className={`${ghostBtn} ${mode === 'upload' ? 'border-violet-500 text-white' : ''}`}
          >
            <Upload size={14} /> Upload video
          </button>
          <button
            onClick={() => setMode('youtube')}
            className={`${ghostBtn} ${mode === 'youtube' ? 'border-violet-500 text-white' : ''}`}
          >
            <Link2 size={14} /> YouTube link
          </button>
        </div>

        {mode === 'upload' ? (
          <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-zinc-700 px-4 py-10 text-center text-sm text-zinc-400 hover:border-violet-500">
            <Upload size={22} className="mb-2 text-violet-400" />
            Click to choose a video file (MP4 works best)
            <input type="file" accept="video/*" onChange={handleFile} className="hidden" />
          </label>
        ) : (
          <div className="space-y-3">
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
            <button onClick={handleYoutube} disabled={fetchingYt || preparing} className={primaryBtn}>
              {fetchingYt ? <Loader2 size={16} className="animate-spin" /> : <Link2 size={16} />}
              {fetchingYt ? 'Fetching video…' : 'Load video'}
            </button>
            {needsPro && (
              <p className="text-sm text-fuchsia-300">
                YouTube clipping is a Pro feature.{' '}
                <Link href="/pricing" className="underline">
                  See pricing
                </Link>
              </p>
            )}
          </div>
        )}

        {preparing && (
          <p className="mt-4 flex items-center gap-2 text-sm text-zinc-400">
            <Loader2 size={14} className="animate-spin" /> Preparing editor (first load takes a moment)…
          </p>
        )}
        {message && <p className="mt-4 text-sm text-red-400">{message}</p>}
      </section>

      {/* Editor */}
      {videoUrl && (
        <section className="mt-8 space-y-6">
          <div className="overflow-hidden rounded-2xl border border-zinc-800 bg-black">
            <video
              ref={videoRef}
              src={videoUrl}
              controls
              playsInline
              onLoadedMetadata={onLoadedMetadata}
              className="mx-auto max-h-[420px] w-full"
            />
          </div>
          <p className="truncate text-xs text-zinc-500">{videoName}</p>

          <div className="rounded-2xl border border-zinc-800 bg-zinc-950/60 p-5">
            <h2 className="mb-4 text-sm font-bold text-white">Make a clip</h2>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs text-zinc-500">Start (seconds)</label>
                <input
                  className={inputCls}
                  type="number"
                  min={0}
                  step={0.1}
                  value={Number(draftStart.toFixed(1))}
                  onChange={(e) => setDraftStart(Math.max(0, Number(e.target.value)))}
                />
                <button
                  className={`${ghostBtn} mt-2 w-full`}
                  onClick={() => setDraftStart(videoRef.current?.currentTime ?? 0)}
                >
                  Use current time
                </button>
              </div>
              <div>
                <label className="mb-1 block text-xs text-zinc-500">End (seconds)</label>
                <input
                  className={inputCls}
                  type="number"
                  min={0}
                  step={0.1}
                  value={Number(draftEnd.toFixed(1))}
                  onChange={(e) => setDraftEnd(Math.max(0, Number(e.target.value)))}
                />
                <button
                  className={`${ghostBtn} mt-2 w-full`}
                  onClick={() => setDraftEnd(videoRef.current?.currentTime ?? 0)}
                >
                  Use current time
                </button>
              </div>
            </div>

            <label className="mt-4 flex cursor-pointer items-center gap-2 text-sm text-zinc-300">
              <input
                type="checkbox"
                checked={vertical}
                onChange={(e) => setVertical(e.target.checked)}
                className="h-4 w-4 accent-violet-600"
              />
              <Smartphone size={14} /> Vertical 9:16 (Shorts, Reels, TikTok)
            </label>

            <button onClick={addClip} disabled={preparing} className={`${primaryBtn} mt-4`}>
              <Scissors size={16} /> Add clip ({fmt(Math.max(0, draftEnd - draftStart))})
            </button>
          </div>

          {/* Clip list */}
          {clips.length > 0 && (
            <div className="rounded-2xl border border-zinc-800 bg-zinc-950/60 p-5">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-sm font-bold text-white">Your clips ({clips.length})</h2>
                <button onClick={exportAll} disabled={busy || preparing} className={primaryBtn}>
                  {busy ? <Loader2 size={16} className="animate-spin" /> : <Scissors size={16} />}
                  Export all
                </button>
              </div>

              <ul className="space-y-3">
                {clips.map((clip, i) => (
                  <li key={clip.id} className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="text-sm text-white">
                        Clip {i + 1}{' '}
                        <span className="text-zinc-500">
                          {fmt(clip.start)} → {fmt(clip.end)} · {clip.vertical ? '9:16' : 'original'}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        {clip.status === 'done' && clip.url ? (
                          <a
                            href={clip.url}
                            download={`clipio-clip-${i + 1}.mp4`}
                            className={`${ghostBtn} border-violet-500`}
                          >
                            <Download size={14} /> Download
                          </a>
                        ) : (
                          <button
                            onClick={() => exportOne(clip)}
                            disabled={busy || preparing}
                            className={ghostBtn}
                          >
                            {clip.status === 'working' ? (
                              <>
                                <Loader2 size={14} className="animate-spin" />
                                {Math.round(clip.progress * 100)}%
                              </>
                            ) : (
                              <>
                                <Scissors size={14} /> Export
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
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>

                    {clip.status === 'error' && (
                      <p className="mt-2 text-xs text-red-400">{clip.error}</p>
                    )}
                    {clip.status === 'done' && clip.url && (
                      <video
                        src={clip.url}
                        controls
                        playsInline
                        className={`mt-3 rounded-lg bg-black ${clip.vertical ? 'mx-auto max-h-80' : 'w-full'}`}
                      />
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}
    </main>
  )
}