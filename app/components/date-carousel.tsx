'use client'

type DateCarouselProps = {
  dates: string[]
  selectedDate: string
  todayIso: string
  canGoNext: boolean
  onSelectDate: (dateIso: string) => void
  onGoPrevious: () => void
  onGoNext: () => void
}

function formatDateLabel(dateIso: string, todayIso: string) {
  if (dateIso === todayIso) {
    return 'Today'
  }

  const yesterday = new Date(`${todayIso}T00:00:00`)
  yesterday.setDate(yesterday.getDate() - 1)
  if (dateIso === yesterday.toISOString().slice(0, 10)) {
    return 'Yesterday'
  }

  const date = new Date(`${dateIso}T12:00:00`)
  return date.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })
}

export function DateCarousel({
  dates,
  selectedDate,
  todayIso,
  canGoNext,
  onSelectDate,
  onGoPrevious,
  onGoNext,
}: DateCarouselProps) {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={onGoPrevious}
          className="rounded-lg bg-neutral-100 px-3 py-2 text-xs font-semibold text-neutral-700 transition hover:bg-neutral-200"
        >
          Prev day
        </button>
        <button
          type="button"
          onClick={onGoNext}
          disabled={!canGoNext}
          className="rounded-lg bg-neutral-100 px-3 py-2 text-xs font-semibold text-neutral-700 transition hover:bg-neutral-200 disabled:cursor-not-allowed disabled:bg-neutral-200 disabled:text-neutral-400"
        >
          Next day
        </button>
      </div>

      <div className="overflow-x-auto pb-1">
        <div className="flex min-w-max items-center gap-2">
          {dates.map((dateIso) => {
            const isActive = dateIso === selectedDate

            return (
              <button
                key={dateIso}
                type="button"
                onClick={() => onSelectDate(dateIso)}
                className={`rounded-full px-3 py-2 text-xs font-semibold transition ${
                  isActive
                    ? 'bg-primary-500 text-white shadow-sm'
                    : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
                }`}
                aria-pressed={isActive}
              >
                {formatDateLabel(dateIso, todayIso)}
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
