'use client'

import { useActionState, useState } from 'react'
import { useFormStatus } from 'react-dom'
import { AvatarUploader } from '@/app/components/avatar-uploader'
import { completeOnboardingAction } from './actions'
import { initialOnboardingState, type OnboardingActionState } from './state'

type OnboardingFormProps = {
  userId: string
  initialDisplayName: string
  initialAvatarUrl: string
  initialUsageMode: 'individual' | 'add_partner'
}

function SubmitButton() {
  const { pending } = useFormStatus()

  return (
    <button
      type="submit"
      disabled={pending}
      className="w-full rounded-lg bg-warm-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-warm-700 disabled:cursor-not-allowed disabled:bg-warm-400"
    >
      {pending ? 'Sprinkling gratitude...' : "Let's begin!"}
    </button>
  )
}

export function OnboardingForm({
  userId,
  initialDisplayName,
  initialAvatarUrl,
  initialUsageMode,
}: OnboardingFormProps) {
  const [state, formAction] = useActionState<OnboardingActionState, FormData>(
    completeOnboardingAction,
    initialOnboardingState
  )
  const [step, setStep] = useState<1 | 2>(1)
  const [displayName, setDisplayName] = useState(initialDisplayName)
  const [avatarUrl, setAvatarUrl] = useState(initialAvatarUrl)
  const [usageMode, setUsageMode] = useState<'individual' | 'add_partner'>(initialUsageMode)

  const displayNameValid = displayName.trim().length >= 2 && displayName.trim().length <= 50

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="displayName" value={displayName} />
      <input type="hidden" name="usageMode" value={usageMode} />
      <input type="hidden" name="avatarUrl" value={avatarUrl} />

      {step === 1 && (
        <div className="space-y-4">
          <div>
            <label htmlFor="displayName-input" className="block text-sm font-medium text-warm-800">
              Display name
            </label>
            <input
              id="displayName-input"
              value={displayName}
              onChange={(event) => setDisplayName(event.target.value)}
              required
              minLength={2}
              maxLength={50}
              className="mt-1 w-full rounded-lg border border-warm-300 bg-white px-3 py-2 text-warm-900 outline-none ring-warm-300 focus:ring-2"
              placeholder="How should we call you?"
            />
          </div>

          <AvatarUploader
            userId={userId}
            inputName="avatarUrl_uploader"
            initialValue={avatarUrl}
            onValueChange={setAvatarUrl}
          />

          <button
            type="button"
            onClick={() => setStep(2)}
            disabled={!displayNameValid}
            className="w-full rounded-lg bg-warm-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-warm-700 disabled:cursor-not-allowed disabled:bg-warm-400"
          >
            Next up: your style
          </button>
        </div>
      )}

      {step === 2 && (
        <div className="space-y-4">
          <p className="text-sm font-medium text-warm-800">How should Grateful show up for you right now?</p>

          <div className="grid gap-2">
            <button
              type="button"
              onClick={() => setUsageMode('individual')}
              className={`rounded-lg border px-3 py-3 text-left text-sm transition ${
                usageMode === 'individual'
                  ? 'border-warm-500 bg-warm-100 text-warm-900'
                  : 'border-warm-300 bg-white text-warm-800 hover:bg-warm-50'
              }`}
            >
              Continue as individual
            </button>
            <button
              type="button"
              onClick={() => setUsageMode('add_partner')}
              className={`rounded-lg border px-3 py-3 text-left text-sm transition ${
                usageMode === 'add_partner'
                  ? 'border-warm-500 bg-warm-100 text-warm-900'
                  : 'border-warm-300 bg-white text-warm-800 hover:bg-warm-50'
              }`}
            >
              Add a partner
            </button>
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="w-1/2 rounded-lg border border-warm-300 px-4 py-3 text-sm font-medium text-warm-800 transition hover:bg-warm-100"
            >
              Back
            </button>
            <div className="w-1/2">
              <SubmitButton />
            </div>
          </div>
        </div>
      )}

      {state.status === 'error' && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 ring-1 ring-red-200" role="alert">
          {state.message}
        </p>
      )}
    </form>
  )
}
