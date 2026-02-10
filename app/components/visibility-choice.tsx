'use client'

import type { VisibilityPreference } from '@/app/types/partner'

type VisibilityChoiceProps = {
  label: string
  value: VisibilityPreference
  onChange: (value: VisibilityPreference) => void
  disabled?: boolean
}

export function VisibilityChoice({ label, value, onChange, disabled = false }: VisibilityChoiceProps) {
  return (
    <div>
      <p className="text-xs font-semibold text-neutral-700">{label}</p>
      <div className="mt-1 grid gap-2">
        <button
          type="button"
          disabled={disabled}
          onClick={() => onChange('all')}
          className={`min-h-10 rounded-lg border px-3 text-xs font-semibold transition ${
            value === 'all'
              ? 'border-primary-500 bg-primary-50 text-primary-700'
              : 'border-neutral-300 bg-white text-neutral-700 hover:bg-neutral-50'
          } disabled:cursor-not-allowed disabled:border-neutral-200 disabled:bg-neutral-100 disabled:text-neutral-400`}
        >
          All entries
        </button>
        <button
          type="button"
          disabled={disabled}
          onClick={() => onChange('since_connection')}
          className={`min-h-10 rounded-lg border px-3 text-xs font-semibold transition ${
            value === 'since_connection'
              ? 'border-primary-500 bg-primary-50 text-primary-700'
              : 'border-neutral-300 bg-white text-neutral-700 hover:bg-neutral-50'
          } disabled:cursor-not-allowed disabled:border-neutral-200 disabled:bg-neutral-100 disabled:text-neutral-400`}
        >
          Only entries after our connection
        </button>
      </div>
    </div>
  )
}
