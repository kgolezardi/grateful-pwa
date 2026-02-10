'use client'

import { useCallback, useEffect, useState } from 'react'
import {
  acceptPartnerRequestAction,
  createOrMatchPartnerConnectionAction,
  declinePartnerRequestAction,
  loadPartnerStateAction,
  removePartnerConnectionAction,
  updateConnectionVisibilityAction,
  withdrawPartnerRequestAction,
} from '@/app/actions/partner'
import { PartnerRequestsList } from '@/app/components/partner-requests-list'
import { VisibilityChoice } from '@/app/components/visibility-choice'
import { createClient } from '@/lib/supabase/client'
import type { PartnerStatePayload, VisibilityPreference } from '@/app/types/partner'

type PartnerSettingsProps = {
  initialPartnerState: PartnerStatePayload
}

export function PartnerSettings({ initialPartnerState }: PartnerSettingsProps) {
  const [partnerState, setPartnerState] = useState<PartnerStatePayload>(initialPartnerState)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [partnerEmail, setPartnerEmail] = useState('')
  const [manualEntryOpen, setManualEntryOpen] = useState(false)
  const [visibility, setVisibility] = useState<VisibilityPreference>(
    initialPartnerState.connection?.myVisibilityForPartner ?? 'all'
  )
  const isVisibilityDirty =
    partnerState.mode === 'couple' &&
    !!partnerState.connection &&
    visibility !== partnerState.connection.myVisibilityForPartner

  const refresh = useCallback(async () => {
    const next = await loadPartnerStateAction()
    setPartnerState(next)
    if (next.connection) {
      setVisibility(next.connection.myVisibilityForPartner)
    }
  }, [])

  useEffect(() => {
    const supabase = createClient()
    const channel = supabase
      .channel('partner-connections-settings')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'partner_connections' },
        () => {
          void refresh()
        }
      )
      .subscribe()

    return () => {
      void supabase.removeChannel(channel)
    }
  }, [refresh])

  async function runMutation(
    mutation: () => Promise<{ status: 'success' | 'error'; message: string }>
  ) {
    setBusy(true)
    setMessage('')

    const result = await mutation()
    setMessage(result.message)
    await refresh()
    setBusy(false)
  }

  return (
    <section className="mt-7 rounded-3xl bg-white p-4 shadow-sm ring-1 ring-neutral-200">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-lg font-bold text-neutral-900">Partner</h2>
        {partnerState.mode === 'individual' &&
        !partnerState.outgoingRequest &&
        partnerState.incomingRequests.length > 0 ? (
          <button
            type="button"
            onClick={() => setManualEntryOpen((prev) => !prev)}
            disabled={busy}
            className="min-h-9 rounded-lg bg-transparent px-1 text-sm font-medium text-neutral-600 underline decoration-neutral-400 underline-offset-2 transition hover:text-neutral-900 disabled:cursor-not-allowed disabled:text-neutral-400"
          >
            {manualEntryOpen ? 'Hide email entry' : 'Enter partner email myself'}
          </button>
        ) : null}
      </div>

      {partnerState.mode === 'couple' && partnerState.connection ? (
        <div className="mt-4 space-y-3">
          <div className="rounded-2xl bg-neutral-50 p-3 ring-1 ring-neutral-200">
            <p className="text-sm font-semibold text-neutral-900">Connected with {partnerState.connection.partnerName}</p>
            <p className="text-xs text-neutral-500">{partnerState.connection.partnerEmail}</p>
          </div>

          <VisibilityChoice
            label="Partner can see"
            value={visibility}
            onChange={setVisibility}
            disabled={busy}
          />

          <button
            type="button"
            disabled={busy || !isVisibilityDirty}
            onClick={() => {
              void runMutation(async () => {
                const formData = new FormData()
                formData.set('connectionId', partnerState.connection!.id)
                formData.set('myVisibilityForPartner', visibility)
                return updateConnectionVisibilityAction(formData)
              })
            }}
            className="min-h-10 w-full rounded-lg bg-primary-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-primary-600 disabled:cursor-not-allowed disabled:bg-neutral-200 disabled:text-neutral-400"
          >
            Save visibility
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={() => {
              if (!window.confirm('Remove this connection now?')) {
                return
              }

              void runMutation(async () => {
                const formData = new FormData()
                formData.set('connectionId', partnerState.connection!.id)
                return removePartnerConnectionAction(formData)
              })
            }}
            className="min-h-10 w-full rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm font-semibold text-red-600 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:border-neutral-200 disabled:bg-neutral-100 disabled:text-neutral-400"
          >
            Remove connection
          </button>
        </div>
      ) : null}

      {partnerState.mode === 'individual' && partnerState.outgoingRequest ? (
        <div className="mt-4 rounded-2xl bg-amber-50 p-3 ring-1 ring-amber-200">
          <p className="text-sm font-semibold text-amber-900">Waiting for {partnerState.outgoingRequest.targetEmail}</p>
          <p className="mt-1 text-xs text-amber-800">We&apos;re still waiting on their side. You can withdraw any time.</p>
          <button
            type="button"
            onClick={() => {
              if (!window.confirm('Withdraw this partner request now?')) {
                return
              }

              void runMutation(async () => {
                const formData = new FormData()
                formData.set('connectionId', partnerState.outgoingRequest!.id)
                return withdrawPartnerRequestAction(formData)
              })
            }}
            className="mt-3 min-h-10 w-full rounded-lg border border-red-200 bg-white px-3 py-2 text-sm font-semibold text-red-700 shadow-sm transition hover:bg-red-50 disabled:cursor-not-allowed disabled:border-neutral-200 disabled:bg-neutral-100 disabled:text-neutral-400"
            disabled={busy}
          >
            Withdraw request
          </button>
        </div>
      ) : null}

      {partnerState.mode === 'individual' &&
      !partnerState.outgoingRequest &&
      partnerState.incomingRequests.length === 0 ? (
        <div className="mt-4 space-y-3">
          <div>
            <label htmlFor="partnerEmail" className="text-xs font-semibold text-neutral-700">
              Partner email
            </label>
            <input
              id="partnerEmail"
              type="email"
              value={partnerEmail}
              onChange={(event) => setPartnerEmail(event.target.value)}
              placeholder="partner@email.com"
              className="mt-1 min-h-11 w-full rounded-lg border border-neutral-300 bg-white px-3 text-sm text-neutral-900 outline-none focus:border-primary-500 focus:ring-4 focus:ring-primary-100"
              disabled={busy}
            />
          </div>

          <VisibilityChoice
            label="After you two connect, they can see"
            value={visibility}
            onChange={setVisibility}
            disabled={busy}
          />

          <button
            type="button"
            disabled={busy || !partnerEmail.trim()}
            onClick={() => {
              void runMutation(async () => {
                const formData = new FormData()
                formData.set('partnerEmail', partnerEmail)
                formData.set('requesterVisibility', visibility)
                const result = await createOrMatchPartnerConnectionAction(formData)
                if (result.status !== 'error') {
                  setPartnerEmail('')
                  return result.status === 'matched'
                    ? { status: 'success' as const, message: 'Perfect timing. You are matched instantly.' }
                    : {
                        status: 'success' as const,
                        message: `Nice move. We're waiting for ${result.partnerEmail} to join the party.`,
                      }
                }
                return { status: 'error' as const, message: result.message }
              })
            }}
            className="min-h-10 w-full rounded-lg bg-primary-500 px-3 py-2 text-sm font-semibold text-white transition hover:bg-primary-600 disabled:cursor-not-allowed disabled:bg-neutral-200 disabled:text-neutral-400"
          >
            Bring us together
          </button>

        </div>
      ) : null}

      {partnerState.mode === 'individual' &&
      !partnerState.outgoingRequest &&
      partnerState.incomingRequests.length > 0 ? (
        <div className="mt-4">
          <PartnerRequestsList
            requests={partnerState.incomingRequests}
            isBusy={busy}
            defaultVisibility={visibility}
            showManualEntryToggle={false}
            manualEntryOpen={manualEntryOpen}
            onToggleManualEntry={() => setManualEntryOpen((prev) => !prev)}
            onAccept={(connectionId: string, selectedVisibility: VisibilityPreference) => {
              void runMutation(async () => {
                const formData = new FormData()
                formData.set('connectionId', connectionId)
                formData.set('targetVisibility', selectedVisibility)
                return acceptPartnerRequestAction(formData)
              })
            }}
            onReject={(connectionId: string) => {
              void runMutation(async () => {
                const formData = new FormData()
                formData.set('connectionId', connectionId)
                return declinePartnerRequestAction(formData)
              })
            }}
            onManualMatch={(email: string, selectedVisibility: VisibilityPreference) => {
              void runMutation(async () => {
                const formData = new FormData()
                formData.set('partnerEmail', email)
                formData.set('requesterVisibility', selectedVisibility)
                const result = await createOrMatchPartnerConnectionAction(formData)
                if (result.status === 'error') {
                  return { status: 'error' as const, message: result.message }
                }

                return result.status === 'matched'
                  ? { status: 'success' as const, message: 'Perfect timing. You are matched instantly.' }
                  : {
                      status: 'success' as const,
                      message: `Nice move. We're waiting for ${result.partnerEmail} to join the party.`,
                    }
              })
            }}
          />
        </div>
      ) : null}
    </section>
  )
}
