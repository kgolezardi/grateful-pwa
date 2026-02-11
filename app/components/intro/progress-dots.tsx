type ProgressDotsProps = {
  activeDot: number
  tone: 'light' | 'dark'
}

const TOTAL_DOTS = 6
const DOT_SPACING = 22

export function ProgressDots({ activeDot, tone }: ProgressDotsProps) {
  const clamped = Math.max(0, Math.min(activeDot, TOTAL_DOTS - 1))
  const isLight = tone === 'light'

  return (
    <div
      className="pointer-events-none fixed right-[calc(env(safe-area-inset-right)+14px)] top-1/2 z-40 -translate-y-1/2"
      aria-hidden="true"
    >
      <div
        className={`relative flex flex-col gap-3 rounded-full px-2 py-3 backdrop-blur-sm ${
          isLight ? 'bg-white/15' : 'bg-neutral-900/12'
        }`}
      >
        {Array.from({ length: TOTAL_DOTS }).map((_, index) => {
          const isActive = index === clamped
          return (
            <span
              key={index}
              className={`h-2.5 w-2.5 rounded-full border transition-all duration-300 ${
                isLight
                  ? isActive
                    ? 'border-white/90 bg-transparent'
                    : 'border-white/75 bg-white/20'
                  : isActive
                    ? 'border-neutral-900/80 bg-transparent'
                    : 'border-neutral-900/45 bg-neutral-900/10'
              }`}
            />
          )
        })}

        <span
          className={`intro-dot-liquid absolute left-2 top-3 h-2.5 w-2.5 rounded-full ${
            isLight ? 'bg-white/95' : 'bg-neutral-900/90'
          }`}
          style={{ transform: `translateY(${clamped * DOT_SPACING}px)` }}
        />
      </div>
    </div>
  )
}
