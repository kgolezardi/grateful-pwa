'use client'

import { useState } from 'react'
import type { IncomingRequestView, VisibilityPreference } from '@/app/types/partner'
import { PartnerRequestsList } from '@/app/components/partner-requests-list'

type IncomingRequestsSheetProps = {
  open: boolean
  requests: IncomingRequestView[]
  isBusy: boolean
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
  defaultVisibility,
  onClose,
  onAccept,
  onReject,
  onManualMatch,
}: IncomingRequestsSheetProps) {
  const [visibility] = useState<VisibilityPreference>(defaultVisibility)

  return (
    <div
      className={`fixed inset-0 z-50 flex items-end justify-center bg-neutral-900/40 px-4 pb-4 transition-opacity duration-200 ease-out ${
        open ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
      }`}
      role="dialog"
      aria-modal="true"
      aria-hidden={!open}
      onClick={(event) => {
        if (open && event.target === event.currentTarget && !isBusy) {
          onClose()
        }
      }}
    >
      <div
        className={`max-h-[85vh] w-full max-w-screen-sm overflow-y-auto rounded-3xl bg-white p-5 shadow-2xl ring-1 ring-neutral-200 transition-all duration-200 ease-out ${
          open ? 'translate-y-0 opacity-100' : 'translate-y-3 opacity-0'
        }`}
      >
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

      </div>
    </div>
  )
}
