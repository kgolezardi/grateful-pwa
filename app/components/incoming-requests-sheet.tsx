'use client'

import { useState } from 'react'
import type { IncomingRequestView, VisibilityPreference } from '@/app/types/partner'
import { PartnerRequestsList } from '@/app/components/partner-requests-list'

type IncomingRequestsSheetProps = {
  open: boolean
  requests: IncomingRequestView[]
  isBusy: boolean
  message: string
  defaultVisibility: VisibilityPreference
  onClose: () => void
  onAccept: (connectionId: string, visibility: VisibilityPreference) => void
  onReject: (connectionId: string) => void
  onManualMatch: (email: string, visibility: VisibilityPreference) => void
}

export function IncomingRequestsSheet({
  open,
  requests,
  isBusy,
  message,
  defaultVisibility,
  onClose,
  onAccept,
  onReject,
  onManualMatch,
}: IncomingRequestsSheetProps) {
  const [visibility] = useState<VisibilityPreference>(defaultVisibility)

  if (!open) {
    return null
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-neutral-900/40 px-4 pb-4" role="dialog" aria-modal="true">
      <div className="max-h-[85vh] w-full max-w-screen-sm overflow-y-auto rounded-3xl bg-white p-5 shadow-2xl ring-1 ring-neutral-200">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-neutral-900">Partner requests</h2>
            <p className="mt-1 text-sm text-neutral-600">Choose one to connect, or pass for now.</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-white text-neutral-500 ring-1 ring-neutral-200 transition hover:bg-neutral-100"
            disabled={isBusy}
            aria-label="Close"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
              <path
                fill="currentColor"
                d="m18.3 7.1-1.4-1.4L12 10.6 7.1 5.7 5.7 7.1l4.9 4.9-4.9 4.9 1.4 1.4 4.9-4.9 4.9 4.9 1.4-1.4-4.9-4.9 4.9-4.9Z"
              />
            </svg>
          </button>
        </div>

        <div className="mt-4">
          <PartnerRequestsList
            requests={requests}
            isBusy={isBusy}
            defaultVisibility={visibility}
            onAccept={onAccept}
            onReject={onReject}
            onManualMatch={onManualMatch}
          />
        </div>

        {message ? (
          <p className="mt-3 rounded-xl bg-neutral-50 px-3 py-2 text-xs text-neutral-600 ring-1 ring-neutral-200">{message}</p>
        ) : null}
      </div>
    </div>
  )
}
