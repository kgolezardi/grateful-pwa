'use client'

import { useState } from 'react'
import { Toast } from '@/app/components/toast'
import type { PartnerConnectionView, PartnerEntryPayload } from '@/app/types/partner'

type PartnerEntryPanelProps = {
  connection: PartnerConnectionView
  entry: PartnerEntryPayload | null
  isLoading?: boolean
  errorMessage?: string | null
}

const BADGE_STYLES = [
  'bg-emerald-100 text-emerald-700',
  'bg-sky-100 text-sky-700',
  'bg-amber-100 text-amber-700',
  'bg-rose-100 text-rose-700',
  'bg-indigo-100 text-indigo-700',
  'bg-teal-100 text-teal-700',
]

function AvatarFallback({ name }: { name: string }) {
  const initials = name
    .split(' ')
    .map((part) => part.trim().charAt(0))
    .filter(Boolean)
    .join('')
    .slice(0, 2)
    .toUpperCase()

  return (
    <div className="flex h-full w-full items-center justify-center bg-primary-100 text-xs font-semibold text-primary-700">
      {initials || 'P'}
    </div>
  )
}

export function PartnerEntryPanel({
  connection,
  entry,
  isLoading = false,
  errorMessage = null,
}: PartnerEntryPanelProps) {
  const [dismissedToastKey, setDismissedToastKey] = useState<string | null>(null)
  const errorToastMessage = errorMessage?.trim() ? errorMessage : null

  return (
    <>
      <section className="mt-8 space-y-3 fade-up-in">
        <div className="flex items-center gap-2">
          <div className="h-8 w-8 overflow-hidden rounded-full border border-neutral-200 bg-white shadow-sm">
            {connection.partnerAvatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={connection.partnerAvatarUrl}
                alt={`${connection.partnerName} avatar`}
                className="h-full w-full object-cover"
              />
            ) : (
              <AvatarFallback name={connection.partnerName} />
            )}
          </div>
          <h2 className="text-base font-bold text-neutral-900">{connection.partnerName}&apos;s gratitude</h2>
        </div>

        {isLoading ? (
          <div className="rounded-2xl bg-white p-2.5 shadow-sm ring-1 ring-neutral-200" aria-live="polite">
            <div className="h-12 animate-pulse rounded-xl bg-neutral-100" />
            <div className="mt-2 h-12 animate-pulse rounded-xl bg-neutral-100" />
          </div>
        ) : entry && entry.items.length > 0 ? (
          <div className="rounded-2xl bg-white p-2.5 shadow-sm ring-1 ring-neutral-200">
            {entry.items.map((item, index) => (
              <article
                key={`partner-item-${index}`}
                className={`fade-up-in flex items-start gap-3 rounded-xl px-1.5 py-2 ${
                  index > 0 ? 'border-t border-neutral-100' : ''
                }`}
                style={{ animationDelay: `${index * 45}ms` }}
              >
                <span
                  className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
                    BADGE_STYLES[index % BADGE_STYLES.length]
                  }`}
                >
                  {index + 1}
                </span>
                <p className="pt-1 text-base leading-6 text-neutral-800">{item.text}</p>
              </article>
            ))}
          </div>
        ) : (
          <div className="rounded-2xl bg-white px-4 py-4 shadow-sm ring-1 ring-neutral-200">
            <div className="py-4 text-center">
              <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-neutral-100 text-neutral-500">
                <svg viewBox="0 0 24 24" className="h-8 w-8" aria-hidden="true">
                  <path
                    d="M7.5 4.5h9a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2h-9a2 2 0 0 1-2-2v-11a2 2 0 0 1 2-2z"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path d="M9 9.5h6M9 13h6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                </svg>
              </div>
              <p className="text-base font-semibold text-neutral-800">No entry yet</p>
              <p className="mt-1 text-sm text-neutral-600">
                Nothing logged yet for this day. Maybe they&apos;ll add a bright spot later.
              </p>
            </div>
          </div>
        )}
      </section>

      {errorToastMessage && dismissedToastKey !== `error:${errorToastMessage}` ? (
        <Toast
          message={errorToastMessage}
          variant="error"
          onDismiss={() => {
            setDismissedToastKey(`error:${errorToastMessage}`)
          }}
        />
      ) : null}
    </>
  )
}
