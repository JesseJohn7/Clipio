import { FFmpeg } from '@ffmpeg/ffmpeg'
import { fetchFile, toBlobURL } from '@ffmpeg/util'

const CORE_BASE = 'https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.10/dist/umd'

let ffmpeg: FFmpeg | null = null
let loading: Promise<FFmpeg> | null = null

export type ClipRange = {
  start: number // seconds
  end: number // seconds
  vertical: boolean // true = 9:16 crop (Shorts / Reels / TikTok)
}

/** Loads ffmpeg.wasm once and reuses it. */
export async function getFFmpeg(): Promise<FFmpeg> {
  if (ffmpeg) return ffmpeg
  if (loading) return loading

  loading = (async () => {
    const instance = new FFmpeg()
    await instance.load({
      coreURL: await toBlobURL(`${CORE_BASE}/ffmpeg-core.js`, 'text/javascript'),
      wasmURL: await toBlobURL(`${CORE_BASE}/ffmpeg-core.wasm`, 'application/wasm'),
    })
    ffmpeg = instance
    return instance
  })()

  try {
    return await loading
  } catch (err) {
    loading = null
    throw err
  }
}

/** Writes the source video into ffmpeg's in-memory disk once. Returns its filename. */
export async function loadSource(file: Blob): Promise<string> {
  const ff = await getFFmpeg()
  const name = 'source.mp4'
  try {
    await ff.deleteFile(name)
  } catch {
    // nothing to delete on first run
  }
  await ff.writeFile(name, await fetchFile(file))
  return name
}

/** Cuts one clip out of the loaded source and returns it as an MP4 blob. */
export async function cutClip(
  sourceName: string,
  range: ClipRange,
  onProgress?: (ratio: number) => void
): Promise<Blob> {
  const ff = await getFFmpeg()
  const output = `clip-${Date.now()}.mp4`
  const duration = Math.max(0.1, range.end - range.start)

  const handler = ({ progress }: { progress: number }) => {
    onProgress?.(Math.min(1, Math.max(0, progress)))
  }
  ff.on('progress', handler)

  const args = [
    '-ss', range.start.toFixed(3),
    '-i', sourceName,
    '-t', duration.toFixed(3),
  ]

  if (range.vertical) {
    args.push('-vf', 'scale=720:1280:force_original_aspect_ratio=increase,crop=720:1280')
  }

  args.push(
    '-c:v', 'libx264',
    '-preset', 'ultrafast',
    '-crf', '24',
    '-pix_fmt', 'yuv420p',
    '-c:a', 'aac',
    '-b:a', '128k',
    '-movflags', '+faststart',
    output
  )

  try {
    const code = await ff.exec(args)
    if (code !== 0) throw new Error('ffmpeg failed to cut this clip.')
    const data = await ff.readFile(output)
    if (typeof data === 'string') throw new Error('Unexpected ffmpeg output.')
    return new Blob([data as BlobPart], { type: 'video/mp4' })
  } finally {
    ff.off('progress', handler)
    try {
      await ff.deleteFile(output)
    } catch {
      // ignore cleanup errors
    }
  }
}