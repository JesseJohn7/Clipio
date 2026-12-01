'use client'

import { useRef } from 'react'
import { motion } from 'motion/react'

type Props = {
  duration: number
  start: number
  end: number
  current: number
  onChange: (start: number, end: number) => void
  onSeek: (time: number) => void
}

const BARS = Array.from({ length: 72 }, (_, i) => {
  const h = 22 + Math.abs(Math.sin(i * 0.9) * 38 + Math.sin(i * 0.37) * 24)
  return Math.min(92, Math.round(h))
})

function fmt(t: number): string {
  const m = Math.floor(t / 60)
  const s = t - m * 60
  return `${m}:${s.toFixed(1).padStart(4, '0')}`
}

export default function Timeline({ duration, start, end, current, onChange, onSeek }: Props) {
  const trackRef = useRef<HTMLDivElement>(null)
  const dragging = useRef<'start' | 'end' | null>(null)

  const pct = (t: number) => (duration > 0 ? (t / duration) * 100 : 0)

  function timeFromEvent(e: React.PointerEvent): number {
    const rect = trackRef.current?.getBoundingClientRect()
    if (!rect || rect.width === 0) return 0
    const x = Math.min(Math.max(e.clientX - rect.left, 0), rect.width)
    return (x / rect.width) * duration
  }

  function applyStart(t: number) {
    onChange(Math.max(0, Math.min(t, end - 1)), end)
  }

  function applyEnd(t: number) {
    onChange(start, Math.min(duration, Math.max(t, start + 1)))
  }

  function handleDown(which: 'start' | 'end') {
    return (e: React.PointerEvent<HTMLDivElement>) => {
      e.stopPropagation()
      e.currentTarget.setPointerCapture(e.pointerId)
      dragging.current = which
    }
  }

  function handleMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!dragging.current) return
    const t = timeFromEvent(e)
    if (dragging.current === 'start') applyStart(t)
    else applyEnd(t)
  }

  function handleUp(e: React.PointerEvent<HTMLDivElement>) {
    dragging.current = null
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId)
    }
  }

  function handleKey(which: 'start' | 'end') {
    return (e: React.KeyboardEvent<HTMLDivElement>) => {
      const step = e.shiftKey ? 1 : 0.1
      if (e.key === 'ArrowLeft') {
        e.preventDefault()
        which === 'start' ? applyStart(start - step) : applyEnd(end - step)
      } else if (e.key === 'ArrowRight') {
        e.preventDefault()
        which === 'start' ? applyStart(start + step) : applyEnd(end + step)
      }
    }
  }

  const handleCls =
    'absolute top-1/2 z-20 flex h-[calc(100%+12px)] w-4 -translate-x-1/2 -translate-y-1/2 cursor-ew-resize touch-none items-center justify-center rounded-md bg-white shadow-[0_6px_20px_rgba(0,0,0,0.5)] outline-none transition-transform hover:scale-y-105 focus-visible:ring-2 focus-visible:ring-fuchsia-400'

  return (
    <div className="select-none">
      <div className="mb-3 flex items-center justify-between text-xs">
        <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 font-mono text-[#d7c6ff]">
          {fmt(start)}
        </span>
        <span className="text-zinc-500">
          Selected <span className="font-semibold text-white">{fmt(Math.max(0, end - start))}</span>
        </span>
        <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 font-mono text-[#d7c6ff]">
          {fmt(end)}
        </span>
      </div>

      <div
        ref={trackRef}
        onPointerDown={(e) => onSeek(timeFromEvent(e))}
        className="relative h-16 cursor-pointer rounded-xl border border-white/[0.07] bg-white/[0.03]"
      >
        {/* waveform look */}
        <div className="absolute inset-0 flex items-center gap-[3px] overflow-hidden rounded-xl px-2">
          {BARS.map((h, i) => (
            <div
              key={i}
              className="flex-1 rounded-full bg-white/[0.12]"
              style={{ height: `${h}%` }}
            />
          ))}
        </div>

        {/* dim outside selection */}
        <div
          className="absolute inset-y-0 left-0 rounded-l-xl bg-black/55"
          style={{ width: `${pct(start)}%` }}
        />
        <div
          className="absolute inset-y-0 right-0 rounded-r-xl bg-black/55"
          style={{ width: `${100 - pct(end)}%` }}
        />

        {/* selected range */}
        <motion.div
          layout={false}
          className="absolute inset-y-0 rounded-md border-y-2 border-violet-400/80 bg-gradient-to-r from-violet-500/25 to-fuchsia-500/25"
          style={{ left: `${pct(start)}%`, width: `${pct(end) - pct(start)}%` }}
        />

        {/* playhead */}
        <div
          className="pointer-events-none absolute inset-y-[-6px] z-10 w-0.5 bg-fuchsia-300 shadow-[0_0_12px_rgba(244,114,182,0.9)]"
          style={{ left: `${pct(current)}%` }}
        />

        {/* handles */}
        <div
          role="slider"
          tabIndex={0}
          aria-label="Clip start"
          aria-valuemin={0}
          aria-valuemax={duration}
          aria-valuenow={start}
          className={handleCls}
          style={{ left: `${pct(start)}%` }}
          onPointerDown={handleDown('start')}
          onPointerMove={handleMove}
          onPointerUp={handleUp}
          onKeyDown={handleKey('start')}
        >
          <span className="h-5 w-0.5 rounded-full bg-zinc-400" />
        </div>
        <div
          role="slider"
          tabIndex={0}
          aria-label="Clip end"
          aria-valuemin={0}
          aria-valuemax={duration}
          aria-valuenow={end}
          className={handleCls}
          style={{ left: `${pct(end)}%` }}
          onPointerDown={handleDown('end')}
          onPointerMove={handleMove}
          onPointerUp={handleUp}
          onKeyDown={handleKey('end')}
        >
          <span className="h-5 w-0.5 rounded-full bg-zinc-400" />
        </div>
      </div>

      <p className="mt-3 text-[11px] text-zinc-600">
        Drag the handles to trim. Click the bar to jump. Arrow keys nudge by 0.1s (hold Shift for 1s).
      </p>
    </div>
  )
}