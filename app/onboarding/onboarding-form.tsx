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
            <label htmlFor="displayName-input" className="block text-sm font-medium text-neutral-700">
              Display name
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
            className="w-full rounded-lg bg-primary-500 px-6 py-3 text-sm font-semibold text-white shadow-sm transition-all duration-150 hover:bg-primary-600 active:bg-primary-700 disabled:cursor-not-allowed disabled:bg-neutral-200 disabled:text-neutral-400 disabled:shadow-none"
          >
            Next up: your style
          </button>
        </div>
      )}

      {step === 2 && (
        <div className="space-y-4">
          <p className="text-sm font-medium text-neutral-700">How should Grateful show up for you right now?</p>

          <div className="grid gap-3">
            <button
              type="button"
              onClick={() => setUsageMode('individual')}
              className={`rounded-lg border-2 px-4 py-3 text-left text-sm transition-all duration-150 ${
                usageMode === 'individual'
                  ? 'border-primary-500 bg-primary-50 text-primary-700'
                  : 'border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50'
              }`}
            >
              Continue as individual
            </button>
            <button
              type="button"
              onClick={() => setUsageMode('add_partner')}
              className={`rounded-lg border-2 px-4 py-3 text-left text-sm transition-all duration-150 ${
                usageMode === 'add_partner'
                  ? 'border-primary-500 bg-primary-50 text-primary-700'
                  : 'border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50'
              }`}
            >
              Add a partner
            </button>
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="w-1/2 rounded-lg bg-neutral-100 px-4 py-2 text-sm font-medium text-neutral-700 transition-all duration-150 hover:bg-neutral-200"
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
        <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700 ring-1 ring-red-200" role="alert">
          {state.message}
        </p>
      )}
    </form>
  )
}
