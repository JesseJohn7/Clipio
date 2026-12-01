// Save as: app/api/track-install/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

const SOURCES = ['appinstalled', 'standalone_launch']

function detectDevice(ua: string) {
  if (/iphone|ipad|ipod/i.test(ua)) return 'iOS'
  if (/android/i.test(ua)) return 'Android'
  if (/windows/i.test(ua)) return 'Windows'
  if (/mac os/i.test(ua)) return 'macOS'
  if (/linux/i.test(ua)) return 'Linux'
  return 'Unknown'
}

export async function POST(req: NextRequest) {
  let source = ''
  try {
    const body = await req.json()
    source = typeof body?.source === 'string' ? body.source : ''
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 })
  }

  if (!SOURCES.includes(source)) {
    return NextResponse.json({ error: 'Invalid source.' }, { status: 400 })
  }

  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown'
  const userAgent = req.headers.get('user-agent') ?? 'unknown'

  const { error } = await supabase.from('pwa_installs').insert({
    source,
    platform: detectDevice(userAgent),
    user_agent: userAgent,
    ip,
  })

  if (error) {
    console.error('Supabase pwa_installs error:', error)
    return NextResponse.json({ error: 'Could not save.' }, { status: 500 })
  }

  return NextResponse.json({ ok: true })
}