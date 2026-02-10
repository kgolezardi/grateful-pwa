'use client'

import { useMemo } from 'react'

type CelebrationScreenProps = {
  visible: boolean
  onClose: () => void
  burstSeed: number
}

function seededUnit(seed: number) {
  const value = Math.sin(seed * 12.9898) * 43758.5453
  return value - Math.floor(value)
}

export function CelebrationScreen({ visible, onClose, burstSeed }: CelebrationScreenProps) {
  const pieces = useMemo(
    () =>
      Array.from({ length: 34 }).map((_, index) => ({
        id: `${burstSeed}-${index}`,
        x: Math.floor(seededUnit((burstSeed + 1) * (index + 7)) * 320) - 160,
        y: 40 + Math.floor(seededUnit((burstSeed + 3) * (index + 17)) * 280),
        rotate: `${Math.floor(seededUnit((burstSeed + 5) * (index + 29)) * 720) - 360}deg`,
        delay: `${Math.floor(seededUnit((burstSeed + 11) * (index + 37)) * 220)}ms`,
        color: ['#10b981', '#22c55e', '#38bdf8', '#f59e0b', '#f43f5e', '#6366f1'][index % 6],
      })),
    [burstSeed]
  )

  return (
    <section
      className={`fixed inset-0 z-[70] flex items-center justify-center bg-neutral-50/95 backdrop-blur-sm transition-opacity duration-200 ease-out ${
        visible ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
      }`}
      onClick={(event) => {
        if (visible && event.target === event.currentTarget) {
          onClose()
        }
      }}
      aria-hidden={!visible}
    >
      <div
        className={`relative w-full max-w-screen-sm px-6 text-center transition-all duration-200 ease-out ${
          visible ? 'translate-y-0 scale-100 opacity-100' : 'translate-y-2 scale-[0.99] opacity-0'
        }`}
      >
        <div className="celebration-icon mx-auto mb-6 flex h-28 w-28 items-center justify-center rounded-full bg-primary-100 text-primary-600">
          <svg viewBox="0 0 24 24" className="h-12 w-12" aria-hidden="true">
            <path
              fill="currentColor"
              d="M12 2.8c.34 0 .66.17.85.46l1.84 2.72 3.26.75c.36.08.65.35.77.7.11.35.03.74-.22 1.02l-2.22 2.49.27 3.33c.03.38-.14.74-.45.96-.31.22-.72.26-1.06.1L12 13.98l-3.04 1.35a1.03 1.03 0 0 1-1.06-.1 1.03 1.03 0 0 1-.45-.96l.27-3.33-2.22-2.5a1.03 1.03 0 0 1 .54-1.72l3.26-.74 1.84-2.72c.19-.29.51-.46.85-.46Z"
            />
          </svg>
        </div>

        <h2 className="text-5xl font-extrabold tracking-tight text-neutral-900">Wonderful</h2>
        <p className="mx-auto mt-3 max-w-sm text-base text-neutral-600">
          You showed up for today. That matters.
        </p>

        <button
          type="button"
          onClick={onClose}
          className="mt-8 min-h-11 rounded-xl bg-primary-500 px-6 py-2 text-sm font-semibold text-white transition hover:bg-primary-600"
        >
          Back to journal
        </button>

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
      </div>
    </section>
  )
}
