'use client'

import { useId, useState } from 'react'
import type { VisibilityPreference } from '@/app/types/partner'

type VisibilityChoiceProps = {
  label?: string
  value: VisibilityPreference
  onChange: (value: VisibilityPreference) => void
  disabled?: boolean
  initiallyExpanded?: boolean
}

function visibilityLabel(value: VisibilityPreference) {
  return value === 'all' ? 'All entries' : 'Since connection'
}

function CheckIcon({ visible }: { visible: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={`h-4 w-4 transition-opacity ${visible ? 'opacity-100' : 'opacity-0'}`}
      aria-hidden="true"
    >
      <path fill="currentColor" d="m9.55 17.2-4.5-4.5 1.4-1.4 3.1 3.1 7.9-7.9 1.4 1.4-9.3 9.3Z" />
    </svg>
  )
}

export function VisibilityChoice({
  label,
  value,
  onChange,
  disabled = false,
  initiallyExpanded = false,
}: VisibilityChoiceProps) {
  const [isExpanded, setIsExpanded] = useState(initiallyExpanded)
  const controlId = useId()
  const prompt = label ?? "What they'll see"

  const expandedId = `${controlId}-choices`

  function handleSelect(nextValue: VisibilityPreference) {
    onChange(nextValue)
    setIsExpanded(false)
  }

  return (
    <div className="overflow-hidden rounded-lg border border-neutral-300 bg-white">
      <button
        type="button"
        disabled={disabled}
        onClick={() => setIsExpanded((prev) => !prev)}
        aria-expanded={isExpanded}
        aria-controls={expandedId}
        className="flex min-h-10 w-full items-center justify-between px-3 text-left transition hover:bg-neutral-50 disabled:cursor-not-allowed disabled:bg-neutral-100 disabled:text-neutral-400"
      >
        <span className="truncate text-xs font-semibold text-neutral-700">{prompt}</span>
        <span className="ml-2 flex min-w-0 items-center gap-1">
          <span className="truncate text-xs text-neutral-500">{visibilityLabel(value)}</span>
          <svg
            viewBox="0 0 24 24"
            className={`h-4 w-4 shrink-0 text-neutral-500 transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''}`}
            aria-hidden="true"
          >
            <path fill="currentColor" d="m12 15.5-6-6 1.4-1.4 4.6 4.6 4.6-4.6L18 9.5l-6 6Z" />
          </svg>
        </span>
      </button>

      <div
        id={expandedId}
        aria-hidden={!isExpanded}
        className={`overflow-hidden transition-[max-height,opacity] duration-200 ease-out will-change-[max-height,opacity] motion-reduce:transition-none ${
          isExpanded ? 'max-h-40 opacity-100' : 'max-h-0 opacity-0'
        }`}
      >
        <div className="border-t border-neutral-200">
          <button
            type="button"
            disabled={disabled}
            tabIndex={isExpanded ? 0 : -1}
            onClick={() => handleSelect('all')}
            className={`flex min-h-10 w-full items-center justify-between px-3 text-left text-xs font-semibold transition ${
              value === 'all'
                ? 'bg-primary-50 text-primary-700'
                : 'text-neutral-700 hover:bg-neutral-50'
            } disabled:cursor-not-allowed disabled:bg-neutral-100 disabled:text-neutral-400`}
          >
            <span>All entries</span>
            <CheckIcon visible={value === 'all'} />
          </button>
          <button
            type="button"
            disabled={disabled}
            tabIndex={isExpanded ? 0 : -1}
            onClick={() => handleSelect('since_connection')}
            className={`flex min-h-10 w-full items-center justify-between border-t border-neutral-200 px-3 text-left text-xs font-semibold transition ${
              value === 'since_connection'
                ? 'bg-primary-50 text-primary-700'
                : 'text-neutral-700 hover:bg-neutral-50'
            } disabled:cursor-not-allowed disabled:bg-neutral-100 disabled:text-neutral-400`}
          >
            <span>Only entries after our connection</span>
            <CheckIcon visible={value === 'since_connection'} />
          </button>
        </div>
      </div>
    </div>
  )
}
