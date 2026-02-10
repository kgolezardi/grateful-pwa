'use client'

import { useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import type { IncomingRequestView, VisibilityPreference } from '@/app/types/partner'
import { VisibilityChoice } from '@/app/components/visibility-choice'

type PartnerRequestsListProps = {
  requests: IncomingRequestView[]
  isBusy: boolean
  defaultVisibility: VisibilityPreference
  showManualEntryToggle?: boolean
  manualEntryOpen?: boolean
  onToggleManualEntry?: () => void
  onAccept: (connectionId: string, visibility: VisibilityPreference) => void
  onReject: (connectionId: string) => void
  onManualMatch: (email: string, visibility: VisibilityPreference) => void
}

function CheckIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
      <path fill="currentColor" d="m9.55 17.2-4.5-4.5 1.4-1.4 3.1 3.1 7.9-7.9 1.4 1.4-9.3 9.3Z" />
    </svg>
  )
}

function XIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
      <path
        fill="currentColor"
        d="m18.3 7.1-1.4-1.4L12 10.6 7.1 5.7 5.7 7.1l4.9 4.9-4.9 4.9 1.4 1.4 4.9-4.9 4.9 4.9 1.4-1.4-4.9-4.9 4.9-4.9Z"
      />
    </svg>
  )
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

export function PartnerRequestsList({
  requests,
  isBusy,
  defaultVisibility,
  showManualEntryToggle = true,
  manualEntryOpen,
  onToggleManualEntry,
  onAccept,
  onReject,
  onManualMatch,
}: PartnerRequestsListProps) {
  const [visibility, setVisibility] = useState<VisibilityPreference>(defaultVisibility)
  const [internalManualEntryOpen, setInternalManualEntryOpen] = useState(false)
  const [manualEmail, setManualEmail] = useState('')
  const [showAll, setShowAll] = useState(false)
  const [pendingAcceptRequest, setPendingAcceptRequest] = useState<IncomingRequestView | null>(null)
  const [acceptVisibility, setAcceptVisibility] = useState<VisibilityPreference>(defaultVisibility)
  const isManualEntryOpen = manualEntryOpen ?? internalManualEntryOpen
  const toggleManualEntry =
    onToggleManualEntry ??
    (() => {
      setInternalManualEntryOpen((prev) => !prev)
    })

  const visibleRequests = useMemo(() => {
    if (showAll || requests.length <= 3) {
      return requests
    }

    return requests.slice(0, 3)
  }, [requests, showAll])

  return (
    <>
      <div className="space-y-3">
      {showManualEntryToggle ? (
        <div className="flex items-center justify-start">
          <button
            type="button"
            onClick={toggleManualEntry}
            disabled={isBusy}
            className="min-h-9 rounded-lg bg-transparent px-1 text-sm font-medium text-neutral-600 underline decoration-neutral-400 underline-offset-2 transition hover:text-neutral-900 disabled:cursor-not-allowed disabled:text-neutral-400"
          >
            {isManualEntryOpen ? 'Hide email entry' : 'Enter partner email myself'}
          </button>
        </div>
      ) : null}

      {isManualEntryOpen ? (
        <div className="rounded-2xl bg-neutral-50 p-3 ring-1 ring-neutral-200">
          <div className="flex items-center gap-2">
            <input
              type="email"
              value={manualEmail}
              onChange={(event) => setManualEmail(event.target.value)}
              placeholder="partner@email.com"
              disabled={isBusy}
              className="min-h-10 w-full rounded-lg border border-neutral-300 bg-white px-3 text-sm text-neutral-900 outline-none focus:border-primary-500 focus:ring-4 focus:ring-primary-100"
            />
            <button
              type="button"
              onClick={() => onManualMatch(manualEmail, visibility)}
              disabled={isBusy || !manualEmail.trim()}
              className="min-h-10 rounded-lg bg-primary-500 px-3 text-xs font-semibold text-white transition hover:bg-primary-600 disabled:cursor-not-allowed disabled:bg-neutral-200 disabled:text-neutral-400"
            >
              Match
            </button>
          </div>

          <div className="mt-3">
            <VisibilityChoice
              label="What they'll see"
              value={visibility}
              onChange={setVisibility}
              disabled={isBusy}
            />
          </div>
        </div>
      ) : null}

      {requests.length === 0 ? (
        <p className="px-1 py-2 text-sm text-neutral-600">
          No pending requests right now.
        </p>
      ) : (
        <div className="divide-y divide-neutral-200">
          {visibleRequests.map((request) => (
            <article key={request.id} className="flex items-center gap-3 py-3">
              <div className="h-10 w-10 shrink-0 overflow-hidden rounded-full border border-neutral-200 bg-white">
                {request.requesterAvatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={request.requesterAvatarUrl}
                    alt={`${request.requesterName} avatar`}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <AvatarFallback name={request.requesterName} />
                )}
              </div>

              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-neutral-900">{request.requesterName}</p>
                <p className="truncate text-xs text-neutral-500">{request.requesterEmail}</p>
              </div>

              <div className="ml-auto flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setAcceptVisibility(defaultVisibility)
                    setPendingAcceptRequest(request)
                  }}
                  disabled={isBusy}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-primary-500 text-white transition hover:bg-primary-600 disabled:cursor-not-allowed disabled:bg-neutral-200 disabled:text-neutral-400"
                  aria-label={`Accept ${request.requesterName}`}
                  title="Accept"
                >
                  <CheckIcon />
                </button>
                <button
                  type="button"
                  onClick={() => onReject(request.id)}
                  disabled={isBusy}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-red-50 text-red-600 ring-1 ring-red-200 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:bg-neutral-100 disabled:text-neutral-400"
                  aria-label={`Decline ${request.requesterName}`}
                  title="Decline"
                >
                  <XIcon />
                </button>
              </div>
            </article>
          ))}

          {requests.length > 3 && !showAll ? (
            <button
              type="button"
              onClick={() => setShowAll(true)}
              disabled={isBusy}
              className="inline-flex items-center gap-1 bg-transparent px-1 py-1 text-sm font-medium text-neutral-600 underline decoration-neutral-400 underline-offset-2 transition hover:text-neutral-900 disabled:cursor-not-allowed disabled:text-neutral-400"
            >
              Show {requests.length - 3} more
              <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
                <path fill="currentColor" d="m12 15.5-6-6 1.4-1.4 4.6 4.6 4.6-4.6L18 9.5l-6 6Z" />
              </svg>
            </button>
          ) : null}
        </div>
      )}
      </div>

      {pendingAcceptRequest && typeof document !== 'undefined'
        ? createPortal(
            <div className="fixed inset-0 z-[60] flex items-end justify-center bg-neutral-900/40 px-4 pb-4 sm:items-center">
              <div className="w-full max-w-sm rounded-3xl bg-white p-5 shadow-2xl ring-1 ring-neutral-200">
                <h3 className="text-base font-bold text-neutral-900">
                  Ready to connect with {pendingAcceptRequest.requesterName}?
                </h3>
                <p className="mt-1 text-sm text-neutral-600">Pick what they can see after you two connect.</p>

                <div className="mt-4">
                  <VisibilityChoice
                    label="What they'll see"
                    value={acceptVisibility}
                    onChange={setAcceptVisibility}
                    disabled={isBusy}
                    initiallyExpanded
                  />
                </div>

                <div className="mt-4 flex gap-2">
                  <button
                    type="button"
                    onClick={() => setPendingAcceptRequest(null)}
                    disabled={isBusy}
                    className="btn-secondary min-h-11 flex-1 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onAccept(pendingAcceptRequest.id, acceptVisibility)
                      setPendingAcceptRequest(null)
                    }}
                    disabled={isBusy}
                    className="min-h-11 flex-1 rounded-lg bg-primary-500 px-3 text-sm font-semibold text-white transition hover:bg-primary-600 disabled:cursor-not-allowed disabled:bg-neutral-200 disabled:text-neutral-400"
                  >
                    Let&apos;s connect
                  </button>
                </div>
              </div>
            </div>,
            document.body
          )
        : null}
    </>
  )
}
