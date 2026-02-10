'use client'

import type { PartnerConnectionView, PartnerEntryPayload } from '@/app/types/partner'

type PartnerEntryPanelProps = {
  connection: PartnerConnectionView
  entry: PartnerEntryPayload | null
}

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

export function PartnerEntryPanel({ connection, entry }: PartnerEntryPanelProps) {
  return (
    <section className="mt-8 space-y-3">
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

      {entry && entry.items.length > 0 ? (
        <div className="space-y-2">
          {entry.items.map((item, index) => (
            <article
              key={`partner-item-${index}`}
              className="flex items-start gap-3 rounded-2xl bg-white px-4 py-3 shadow-sm ring-1 ring-neutral-200"
            >
              <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary-100 text-sm font-bold text-primary-700">
                {index + 1}
              </span>
              <p className="text-sm leading-6 text-neutral-800">{item.text}</p>
            </article>
          ))}
        </div>
      ) : (
        <div className="rounded-2xl bg-white px-4 py-4 text-sm text-neutral-600 shadow-sm ring-1 ring-neutral-200">
          Nothing logged yet for this day. Maybe they&apos;ll add a bright spot later.
        </div>
      )}
    </section>
  )
}
