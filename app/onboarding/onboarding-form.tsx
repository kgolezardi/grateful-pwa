'use client'

import { useActionState, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useFormStatus } from 'react-dom'
import { acknowledgeMatchAction } from '@/app/actions/partner'
import { MatchScreen } from '@/app/components/match-screen'
import { AvatarUploader } from '@/app/components/avatar-uploader'
import { Toast } from '@/app/components/toast'
import { completeOnboardingAction } from './actions'
import { initialOnboardingState, type OnboardingActionState } from './state'

type OnboardingFormProps = {
  userId: string
  initialDisplayName: string
  initialAvatarUrl: string
}

function SubmitButton({ disabled }: { disabled?: boolean }) {
  const { pending } = useFormStatus()
  const blocked = pending || Boolean(disabled)

  return (
    <button
      type="submit"
      disabled={blocked}
      className="w-full rounded-lg bg-primary-500 px-6 py-3 text-sm font-semibold text-white shadow-sm transition-all duration-150 hover:bg-primary-600 active:bg-primary-700 disabled:cursor-not-allowed disabled:bg-neutral-200 disabled:text-neutral-400 disabled:shadow-none"
    >
      {pending ? 'Sprinkling gratitude...' : "Let's begin!"}
    </button>
  )
}

export function OnboardingForm({
  userId,
  initialDisplayName,
  initialAvatarUrl,
}: OnboardingFormProps) {
  const router = useRouter()
  const [state, formAction] = useActionState<OnboardingActionState, FormData>(
    completeOnboardingAction,
    initialOnboardingState
  )
  const [step, setStep] = useState<1 | 2>(1)
  const [displayName, setDisplayName] = useState(initialDisplayName)
  const [avatarUrl, setAvatarUrl] = useState(initialAvatarUrl)
  const [onboardingIntent, setOnboardingIntent] = useState<'individual' | 'add_partner'>('add_partner')
  const [partnerEmail, setPartnerEmail] = useState('')
  const [screenBusy, setScreenBusy] = useState(false)
  const [screenError, setScreenError] = useState('')
  const [dismissedToastKey, setDismissedToastKey] = useState<string | null>(null)
  const screenMode =
    state.status === 'success_matched'
      ? 'match'
      : state.status === 'success_pending_partner'
        ? 'waiting'
        : state.status === 'success_individual'
          ? 'individual'
          : null

  const displayNameValid = displayName.trim().length >= 2 && displayName.trim().length <= 50
  const partnerEmailValid = /\S+@\S+\.\S+/.test(partnerEmail.trim())
  const canSubmit = onboardingIntent === 'individual' || partnerEmailValid
  const toastMessage = state.status === 'error' ? state.message : screenError
  const toastKey = toastMessage ? `error:${toastMessage}` : null

  async function handleOutcomeContinue() {
    if (!screenMode) {
      return
    }

    if (screenMode === 'match' && state.connectionId) {
      setScreenBusy(true)
      setScreenError('')

      const formData = new FormData()
      formData.set('connectionId', state.connectionId)
      const result = await acknowledgeMatchAction(formData)

      if (result.status === 'error') {
        setScreenBusy(false)
        setScreenError(result.message)
        return
      }
    }

    router.push('/')
  }

  return (
    <>
      <form action={formAction} className="space-y-4">
        <input type="hidden" name="displayName" value={displayName} />
        <input type="hidden" name="onboardingIntent" value={onboardingIntent} />
        <input type="hidden" name="partnerEmail" value={partnerEmail} />
        <input type="hidden" name="requesterVisibility" value="all" />
        <input type="hidden" name="avatarUrl" value={avatarUrl} />

        {step === 1 && (
          <div className="space-y-4">
            <div className="flex items-start gap-3 rounded-2xl border border-white/70 bg-white/70 p-3 shadow-sm backdrop-blur-sm">
              <AvatarUploader
                userId={userId}
                inputName="avatarUrl_uploader"
                initialValue={avatarUrl}
                onValueChange={setAvatarUrl}
                variant="compact"
              />

              <div className="min-w-0 flex-1">
                <label htmlFor="displayName-input" className="block text-sm font-medium text-neutral-700">
                  Preferred name
                </label>
                <input
                  id="displayName-input"
                  value={displayName}
                  onChange={(event) => setDisplayName(event.target.value)}
                  required
                  minLength={2}
                  maxLength={50}
                  className="mt-1 w-full rounded-lg border border-neutral-300 bg-white px-4 py-3 text-neutral-900 outline-none transition-all duration-150 focus:border-primary-500 focus:ring-4 focus:ring-primary-100"
                  placeholder="How should we call you?"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={() => setStep(2)}
              disabled={!displayNameValid}
              className="w-full rounded-lg bg-primary-500 px-6 py-3 text-sm font-semibold text-white shadow-sm transition-all duration-150 hover:bg-primary-600 active:bg-primary-700 disabled:cursor-not-allowed disabled:bg-neutral-200 disabled:text-neutral-400 disabled:shadow-none"
            >
              Next up: connection
            </button>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <p className="text-sm font-medium text-neutral-700">
              Do you want to share your gratitudes with a partner?
            </p>

            <div
              className={`rounded-2xl border-2 p-4 transition-all duration-150 ${
                onboardingIntent === 'add_partner'
                  ? 'border-primary-500 bg-primary-50'
                  : 'border-neutral-200 bg-white'
              }`}
            >
              <button
                type="button"
                onClick={() => setOnboardingIntent('add_partner')}
                className="w-full text-left"
              >
                <p className="text-base font-semibold text-neutral-900">Yes, add my partner</p>
                <p className="mt-1 text-sm text-neutral-600">
                  We&apos;ll try to match instantly if they already invited you.
                </p>
              </button>

              <div className="mt-3">
                <label htmlFor="partner-email-input" className="block text-sm font-medium text-neutral-700">
                  Partner email
                </label>
                <input
                  id="partner-email-input"
                  type="email"
                  value={partnerEmail}
                  onFocus={() => setOnboardingIntent('add_partner')}
                  onChange={(event) => setPartnerEmail(event.target.value)}
                  className="mt-1 w-full rounded-lg border border-neutral-300 bg-white px-4 py-3 text-neutral-900 outline-none transition-all duration-150 focus:border-primary-500 focus:ring-4 focus:ring-primary-100"
                  placeholder="partner@email.com"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={() => setOnboardingIntent('individual')}
              className={`w-full rounded-xl border px-4 py-3 text-left text-base font-semibold transition-all duration-150 ${
                onboardingIntent === 'individual'
                  ? 'border-primary-500 bg-white text-primary-700'
                  : 'border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50'
              }`}
            >
              Maybe later, enjoy the app individually
            </button>

            <div className="flex gap-2">
              <button type="button" onClick={() => setStep(1)} className="btn-secondary w-1/2">
                Back
              </button>
              <div className="w-1/2">
                <SubmitButton disabled={!canSubmit} />
              </div>
            </div>
          </div>
        )}

      </form>

      <MatchScreen
        visible={Boolean(screenMode)}
        mode={screenMode ?? 'waiting'}
        partnerName={state.partnerName}
        partnerEmail={state.partnerEmail}
        onPrimaryAction={() => {
          if (!screenBusy) {
            void handleOutcomeContinue()
          }
        }}
        primaryLabel={screenBusy ? 'Just a second...' : undefined}
      />

      {toastKey && dismissedToastKey !== toastKey ? (
        <Toast
          message={toastMessage}
          variant="error"
          onDismiss={() => {
            setDismissedToastKey(toastKey)
          }}
        />
      ) : null}
    </>
  )
}
