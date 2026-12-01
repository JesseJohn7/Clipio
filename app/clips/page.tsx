import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { ArrowRight, ArrowUpRight, Captions, Scissors, Smartphone, Sparkles } from 'lucide-react'

export const metadata: Metadata = {
  title: 'Clip Studio — Coming soon | Clipio',
  description:
    'Clip Studio is coming to Clipio: turn long videos into short vertical clips with AI-picked moments and captions.',
  robots: { index: false, follow: true },
}

const upcoming = [
  {
    icon: Sparkles,
    title: 'AI finds the moments',
    text: 'Reads your video and picks the hooks, stories and punchlines worth clipping.',
  },
  {
    icon: Captions,
    title: 'Captions that pop',
    text: 'Word-by-word captions in a few clean styles, burned into every clip.',
  },
  {
    icon: Smartphone,
    title: 'Made for vertical',
    text: 'Export 9:16 clips for Shorts, Reels and TikTok, cut right on your device.',
  },
]

export default function ClipsComingSoonPage() {
  return (
    <main className="relative isolate min-h-screen overflow-hidden bg-[#09090d] text-[#f5f4f8]">
      {/* dotted grid background */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(rgba(255,255,255,0.14)_0.7px,transparent_0.7px)] bg-[length:30px_30px] opacity-[0.13] [mask-image:linear-gradient(to_bottom,black,transparent_50rem)]"
      />
      {/* top purple glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-1/2 -z-10 h-[760px] w-[min(1050px,100vw)] -translate-x-1/2 bg-[radial-gradient(ellipse_at_50%_12%,rgba(116,72,196,0.21),transparent_62%)]"
      />

      {/* header */}
      <header className="relative z-[3] mx-auto flex h-[72px] w-[calc(100%_-_32px)] items-center justify-between border-b border-white/[0.065] md:h-[82px] md:w-[min(1180px,calc(100%_-_64px))]">
        <Link
          href="/"
          aria-label="Clipio home"
          className="inline-flex items-center gap-[9px] text-[19px] font-[750] tracking-[-0.07em] text-[#f5f4f8] md:text-[21px]"
        >
          <Image src="/clipio.png" alt="" width={32} height={32} priority className="rounded-lg" />
          <span>clipio</span>
        </Link>

        <Link
          href="/app"
          className="inline-flex min-h-[39px] items-center justify-center gap-2.5 rounded-[11px] border border-[rgba(222,209,255,0.65)] bg-[linear-gradient(135deg,#d6c6ff,#a788f2)] px-[15px] text-[13px] font-bold text-[#171222] shadow-[0_0_28px_rgba(173,135,255,0.14)] transition duration-200 hover:-translate-y-0.5 hover:brightness-[1.07] hover:shadow-[0_9px_36px_rgba(173,135,255,0.28)]"
        >
          Downloader <ArrowUpRight size={15} aria-hidden="true" />
        </Link>
      </header>

      {/* hero */}
      <section className="relative flex flex-col items-center px-4 pt-[70px] pb-[90px] text-center md:px-6 md:pt-[96px]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-[260px] left-1/2 -z-10 h-[380px] w-[min(720px,95vw)] -translate-x-1/2 rounded-full bg-[rgba(126,78,218,0.13)] blur-[115px]"
        />

        <div className="inline-flex items-center gap-[9px] rounded-full border border-[rgba(188,155,255,0.19)] bg-[rgba(162,124,234,0.08)] px-[13px] py-[9px] text-[10px] font-bold tracking-[0.16em] text-[#b79aff]">
          <span className="relative flex size-[7px]">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-[#bea2ff] opacity-60" />
            <span className="relative inline-flex size-[7px] rounded-full bg-[#bea2ff] shadow-[0_0_11px_rgba(190,162,255,0.85)]" />
          </span>
          COMING SOON
        </div>

        <h1 className="mt-[26px] max-w-[760px] text-[length:clamp(40px,9vw,76px)] font-[750] leading-[1] tracking-[-0.075em]">
          Clip Studio is
          <br />
          <span className="bg-[linear-gradient(100deg,#f3edff_2%,#bda2ff_53%,#8d6dd3_100%)] bg-clip-text text-transparent">
            on the way.
          </span>
        </h1>

        <p className="mt-5 max-w-[500px] text-[13px] leading-[1.75] text-[#a4a1ad] md:mt-6 md:text-base">
          We&apos;re building a faster way to turn long videos into short clips. Until it lands, the downloader is
          ready whenever you are.
        </p>

        <div className="mt-7 flex w-full flex-wrap items-center justify-center gap-3">
          <Link
            href="/app"
            className="inline-flex min-h-12 items-center justify-center gap-2.5 rounded-[14px] border border-[rgba(222,209,255,0.65)] bg-[linear-gradient(135deg,#d6c6ff,#a788f2)] px-[22px] text-[13px] font-bold text-[#171222] shadow-[0_0_28px_rgba(173,135,255,0.14)] transition duration-200 hover:-translate-y-0.5 hover:brightness-[1.07] hover:shadow-[0_9px_36px_rgba(173,135,255,0.28)] md:min-h-[53px] md:text-sm"
          >
            Open the downloader <ArrowRight size={17} aria-hidden="true" />
          </Link>
          <Link
            href="/"
            className="inline-flex min-h-12 items-center justify-center rounded-[14px] border border-white/[0.09] px-[18px] text-[13px] font-semibold text-[#dedce6] transition duration-200 hover:border-white/[0.22] hover:bg-white/[0.04] md:min-h-[53px]"
          >
            Back to home
          </Link>
        </div>

        {/* preview window */}
        <div className="relative mt-[64px] w-[min(695px,100%)] animate-window-float rounded-[14px] border border-[rgba(206,190,241,0.19)] bg-[linear-gradient(145deg,rgba(25,24,33,0.96),rgba(13,13,18,0.97))] text-left shadow-[0_28px_90px_rgba(0,0,0,0.47),0_0_85px_rgba(136,91,214,0.12)] motion-reduce:animate-none md:mt-[80px] md:rounded-[18px]">
          <div className="grid h-[39px] grid-cols-3 items-center border-b border-white/[0.07] px-[11px] md:h-11 md:px-4">
            <div className="flex gap-[5px]" aria-hidden="true">
              <i className="size-[7px] rounded-full bg-[#e68d8f]" />
              <i className="size-[7px] rounded-full bg-[#ddb96d]" />
              <i className="size-[7px] rounded-full bg-[#7abe88]" />
            </div>
            <span className="text-center text-[8px] font-bold tracking-[0.15em] text-[#777481]">CLIP STUDIO</span>
            <span className="flex items-center gap-[7px] justify-self-end text-[8px] tracking-[0.1em] text-[#aaa6b4]">
              <span className="size-[5px] rounded-full bg-[#ddb96d] shadow-[0_0_8px_rgba(221,185,109,0.8)]" />
              IN DEVELOPMENT
            </span>
          </div>

          <div className="space-y-2.5 px-[13px] py-[17px] md:px-[26px] md:py-6">
            {[
              { time: '0:12 - 0:41', title: 'The moment everyone will replay', w: 'w-[86%]' },
              { time: '1:03 - 1:34', title: 'A hook worth stopping the scroll', w: 'w-[64%]' },
              { time: '2:20 - 2:52', title: 'The punchline at the very end', w: 'w-[48%]' },
            ].map((row) => (
              <div
                key={row.time}
                className="flex items-center gap-3 rounded-xl border border-white/[0.09] bg-[rgba(5,5,8,0.55)] p-3"
              >
                <span className="grid size-[34px] shrink-0 place-items-center rounded-[9px] border border-[rgba(190,162,255,0.18)] bg-[rgba(164,129,238,0.1)] text-[#c7b1ff]">
                  <Scissors size={16} aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[11px] font-semibold text-[#f0eef5] md:text-[12px]">{row.title}</p>
                  <p className="mt-0.5 font-mono text-[9px] text-[#898693] md:text-[10px]">{row.time}</p>
                  <div className="mt-2 h-[3px] overflow-hidden rounded-full bg-white/[0.07]">
                    <div className={`h-full rounded-full bg-[#b79aff]/70 ${row.w}`} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* what's coming */}
      <section className="mx-auto w-[calc(100%_-_32px)] border-t border-white/[0.075] pt-[70px] pb-[90px] md:w-[min(1050px,calc(100%_-_64px))] md:pt-[96px]">
        <div className="text-center">
          <span className="text-[10px] font-bold tracking-[0.16em] text-[#b79aff]">WHAT&apos;S COMING</span>
          <h2 className="mt-[17px] text-[length:clamp(30px,4.5vw,48px)] font-bold leading-[1.05] tracking-[-0.065em]">
            Built for creators who <span className="text-[#bda2ff]">post daily.</span>
          </h2>
        </div>

        <div className="mt-10 grid gap-[11px] md:grid-cols-3 md:gap-4">
          {upcoming.map(({ icon: Icon, title, text }) => (
            <article
              key={title}
              className="rounded-[15px] border border-white/[0.09] bg-[linear-gradient(145deg,rgba(255,255,255,0.035),rgba(255,255,255,0.012))] p-[18px] transition duration-200 hover:-translate-y-1 hover:border-[rgba(190,162,255,0.28)] hover:bg-[rgba(167,130,239,0.055)] md:p-[21px]"
            >
              <span className="mb-5 grid size-[38px] place-items-center rounded-[11px] border border-[rgba(190,162,255,0.16)] bg-[rgba(164,129,238,0.09)] text-[#c7b1ff]">
                <Icon size={20} aria-hidden="true" />
              </span>
              <h3 className="mb-[7px] text-[15px] font-semibold tracking-[-0.02em] text-[#f1eff5]">{title}</h3>
              <p className="text-xs leading-[1.7] text-[#918e9b]">{text}</p>
            </article>
          ))}
        </div>
      </section>

      {/* footer */}
      <footer className="mx-auto flex min-h-[72px] w-[calc(100%_-_32px)] items-center justify-between gap-3 border-t border-white/[0.07] md:min-h-[82px] md:w-[min(1180px,calc(100%_-_64px))]">
        <Link
          href="/"
          aria-label="Clipio home"
          className="inline-flex items-center gap-[9px] text-[18px] font-[750] tracking-[-0.07em] text-[#f5f4f8]"
        >
          <Image src="/clipio.png" alt="" width={27} height={27} className="rounded-lg" />
          <span>clipio</span>
        </Link>
        <nav aria-label="Legal" className="flex items-center gap-3 text-[11px] text-[#777481] md:gap-5 md:text-[12px]">
          <Link href="/terms" className="transition-colors duration-200 hover:text-white">
            Terms
          </Link>
          <Link href="/privacy" className="transition-colors duration-200 hover:text-white">
            Privacy
          </Link>
        </nav>
      </footer>
    </main>
  )
}