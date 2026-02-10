'use client'

import { useEffect, useMemo, useState, type ReactNode } from 'react'

type MatchScreenMode = 'match' | 'waiting' | 'individual'

type MatchScreenProps = {
  visible: boolean
  mode: MatchScreenMode
  partnerName?: string
  partnerEmail?: string
  onPrimaryAction: () => void
  primaryLabel?: string
}

function seededUnit(seed: number) {
  const value = Math.sin(seed * 12.9898) * 43758.5453
  return value - Math.floor(value)
}

export function MatchScreen({
  visible,
  mode,
  partnerName,
  partnerEmail,
  onPrimaryAction,
  primaryLabel,
}: MatchScreenProps) {
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false)

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)')

    function handleMotionPreference() {
      setPrefersReducedMotion(mediaQuery.matches)
    }

    handleMotionPreference()
    mediaQuery.addEventListener('change', handleMotionPreference)

    return () => {
      mediaQuery.removeEventListener('change', handleMotionPreference)
    }
  }, [])

  const pieces = useMemo(
    () =>
      Array.from({ length: 18 }).map((_, index) => ({
        id: `heart-${index}`,
        x: Math.floor(seededUnit((index + 3) * 13) * 260) - 130,
        y: 20 + Math.floor(seededUnit((index + 7) * 17) * 230),
        rotate: `${Math.floor(seededUnit((index + 11) * 19) * 540) - 270}deg`,
        delay: `${Math.floor(seededUnit((index + 29) * 23) * 260)}ms`,
        color: ['#fb7185', '#f43f5e', '#ec4899', '#f59e0b'][index % 4],
      })),
    []
  )

  const contentByMode: Record<
    MatchScreenMode,
    { title: string; body: string; iconClass: string; icon: ReactNode; button: string }
  > = {
    match: {
      title: "It's a match",
      body: partnerName
        ? `You and ${partnerName} are officially connected. Time to share tiny bright spots.`
        : 'You are officially connected. Time to share tiny bright spots.',
      iconClass: 'match-heart-icon',
      icon: (
        <svg viewBox="0 0 24 24" className="h-12 w-12" aria-hidden="true">
          <path
            fill="currentColor"
            d="M12 21 3.5 12.7c-2.35-2.53-2.35-6.64 0-9.17 2.35-2.53 6.15-2.53 8.5 0 2.35-2.53 6.15-2.53 8.5 0 2.35 2.53 2.35 6.64 0 9.17L12 21Z"
          />
        </svg>
      ),
      button: 'Start sharing',
    },
    waiting: {
      title: "Request sent",
      body: partnerEmail
        ? `If ${partnerEmail} has Grateful installed, we'll inform them.`
        : "If your partner has Grateful installed, we'll inform them.",
      iconClass: '',
      icon: (
        <svg viewBox="0 0 24 24" className="h-12 w-12" aria-hidden="true">
          <path
            fill="currentColor"
            d="M12 2a10 10 0 1 0 10 10A10.01 10.01 0 0 0 12 2Zm1 11H8v-2h3V7h2Z"
          />
        </svg>
      ),
      button: 'Continue',
    },
    individual: {
      title: 'You are all set',
      body: 'Enjoy the app individually for now. You can always add your partner later in settings.',
      iconClass: '',
      icon: (
        <svg viewBox="0 0 24 24" className="h-12 w-12" aria-hidden="true">
          <path
            fill="currentColor"
            d="M12 2A10 10 0 1 0 22 12 10.01 10.01 0 0 0 12 2Zm-1 15-4-4 1.41-1.41L11 14.17l5.59-5.58L18 10Z"
          />
        </svg>
      ),
      button: 'Open journal',
    },
  }

  const content = contentByMode[mode]

  return (
    <section
      className={`fixed inset-0 z-[80] flex items-center justify-center bg-neutral-50/95 backdrop-blur-sm transition-opacity duration-200 ease-out ${
        visible ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
      }`}
      onClick={(event) => {
        if (visible && event.target === event.currentTarget) {
          onPrimaryAction()
        }
      }}
      aria-hidden={!visible}
    >
      <div
        className={`relative w-full max-w-screen-sm px-6 text-center transition-all duration-200 ease-out ${
          visible ? 'translate-y-0 scale-100 opacity-100' : 'translate-y-2 scale-[0.99] opacity-0'
        }`}
      >
        <div
          className={`mx-auto mb-6 flex h-28 w-28 items-center justify-center rounded-full ${
            mode === 'match' ? 'bg-rose-100 text-rose-600 ring-2 ring-rose-200' : 'bg-primary-100 text-primary-600'
          } ${
            !prefersReducedMotion ? content.iconClass : ''
          }`}
        >
          {content.icon}
        </div>

        <h2 className="text-5xl font-extrabold tracking-tight text-neutral-900">{content.title}</h2>
        <p className="mx-auto mt-3 max-w-sm text-base text-neutral-600">{content.body}</p>

        <button
          type="button"
          onClick={onPrimaryAction}
          className="mt-8 min-h-11 rounded-xl bg-primary-500 px-6 py-2 text-sm font-semibold text-white transition hover:bg-primary-600"
        >
          {primaryLabel ?? content.button}
        </button>

        {mode === 'match' && !prefersReducedMotion ? (
          <div className="pointer-events-none absolute inset-x-0 top-[45%] z-10 flex justify-center">
            {pieces.map((piece) => (
              <span
                key={piece.id}
                className="confetti-piece"
                style={{
                  backgroundColor: piece.color,
                  ['--confetti-x' as string]: `${piece.x}px`,
                  ['--confetti-y' as string]: `${piece.y}px`,
                  ['--confetti-rotate' as string]: piece.rotate,
                  animationDelay: piece.delay,
                }}
              />
            ))}
          </div>
        ) : null}
      </div>
    </section>
  )
}
