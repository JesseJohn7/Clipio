'use client'

import { useCallback, useEffect, useState } from 'react'
import { Download, MoreVertical, Share, SquarePlus, X } from 'lucide-react'

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

type HelpKind = 'ios' | 'other'

function InstallDialog({ kind, onClose }: { kind: HelpKind; onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  const step =
    'flex items-start gap-3 rounded-xl border border-white/[0.08] bg-white/[0.03] p-3.5 text-[13px] leading-relaxed text-[#dedce6]'
  const badge =
    'grid size-7 shrink-0 place-items-center rounded-lg border border-[rgba(190,162,255,0.2)] bg-[rgba(164,129,238,0.1)] text-[#c7b1ff]'

  return (
    <div
      className="fixed inset-0 z-[100] flex items-end justify-center bg-black/65 p-4 backdrop-blur-sm sm:items-center"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="install-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[400px] rounded-2xl border border-[rgba(206,190,241,0.19)] bg-[linear-gradient(145deg,rgba(25,24,33,0.98),rgba(13,13,18,0.99))] p-5 text-left shadow-[0_28px_90px_rgba(0,0,0,0.6)]"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="install-title" className="text-lg font-bold tracking-tight text-[#f5f4f8]">
              Install Clipio
            </h2>
            <p className="mt-1 text-[12px] text-[#92919e]">
              Add it to your device and open it like a normal app.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="grid size-8 shrink-0 place-items-center rounded-lg border border-white/[0.1] text-[#b1afbb] transition hover:text-white"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        <ol className="mt-4 flex flex-col gap-2.5">
          {kind === 'ios' ? (
            <>
              <li className={step}>
                <span className={badge}>
                  <Share size={15} aria-hidden="true" />
                </span>
                <span>
                  Tap the <strong className="text-white">Share</strong> button in Safari&apos;s toolbar.
                </span>
              </li>
              <li className={step}>
                <span className={badge}>
                  <SquarePlus size={15} aria-hidden="true" />
                </span>
                <span>
                  Scroll down and tap <strong className="text-white">Add to Home Screen</strong>.
                </span>
              </li>
              <li className={step}>
                <span className={badge}>
                  <Download size={15} aria-hidden="true" />
                </span>
                <span>
                  Tap <strong className="text-white">Add</strong>. Clipio now sits on your home screen.
                </span>
              </li>
            </>
          ) : (
            <>
              <li className={step}>
                <span className={badge}>
                  <MoreVertical size={15} aria-hidden="true" />
                </span>
                <span>Open your browser menu (the three dots, or the Share button).</span>
              </li>
              <li className={step}>
                <span className={badge}>
                  <Download size={15} aria-hidden="true" />
                </span>
                <span>
                  Choose <strong className="text-white">Install app</strong> or{' '}
                  <strong className="text-white">Add to Home Screen</strong>.
                </span>
              </li>
              <li className={`${step} text-[#92919e]`}>
                <span>
                  Not there? Open Clipio in Chrome or Edge. Some browsers, like Firefox on desktop, can&apos;t install web apps.
                </span>
              </li>
            </>
          )}
        </ol>
      </div>
    </div>
  )
}

export function useInstallApp() {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null)
  const [installed, setInstalled] = useState(false)
  const [help, setHelp] = useState<HelpKind | null>(null)

  useEffect(() => {
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true
    if (standalone) setInstalled(true)

    const onPrompt = (e: Event) => {
      e.preventDefault()
      setDeferred(e as BeforeInstallPromptEvent)
    }
    const onInstalled = () => {
      setInstalled(true)
      setDeferred(null)
      setHelp(null)
    }

    window.addEventListener('beforeinstallprompt', onPrompt)
    window.addEventListener('appinstalled', onInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  const requestInstall = useCallback(async () => {
    if (deferred) {
      await deferred.prompt()
      const choice = await deferred.userChoice
      setDeferred(null)
      if (choice.outcome === 'accepted') setInstalled(true)
      return
    }
    const ua = navigator.userAgent
    const isIOS =
      /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
    setHelp(isIOS ? 'ios' : 'other')
  }, [deferred])

  const dialog = help ? <InstallDialog kind={help} onClose={() => setHelp(null)} /> : null

  return { showInstall: !installed, requestInstall, dialog }
}