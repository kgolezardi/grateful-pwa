'use client'

import { useActionState, useState } from 'react'
import { useFormStatus } from 'react-dom'
import { AvatarUploader } from '@/app/components/avatar-uploader'
import { updateProfileAction } from './actions'
import { initialSettingsState, type SettingsActionState } from './state'

type ProfileFormProps = {
  userId: string
  initialDisplayName: string
  initialAvatarUrl: string
}

function SaveButton({ disabled }: { disabled?: boolean }) {
  const { pending } = useFormStatus()
  const blocked = pending || Boolean(disabled)

  return (
    <button
      type="submit"
      disabled={blocked}
      className="w-full rounded-lg bg-primary-500 px-6 py-3 text-sm font-semibold text-white shadow-sm transition-all duration-150 hover:bg-primary-600 active:bg-primary-700 disabled:cursor-not-allowed disabled:bg-neutral-200 disabled:text-neutral-400 disabled:shadow-none"
    >
      {pending ? 'Saving...' : 'Save changes'}
    </button>
  )
}

export function ProfileForm({
  userId,
  initialDisplayName,
  initialAvatarUrl,
}: ProfileFormProps) {
  const [state, formAction] = useActionState<SettingsActionState, FormData>(
    updateProfileAction,
    initialSettingsState
  )
  const [displayName, setDisplayName] = useState(initialDisplayName)
  const [avatarUrl, setAvatarUrl] = useState(initialAvatarUrl)

  const normalizedInitialName = initialDisplayName.trim()
  const normalizedCurrentName = displayName.trim()
  const isDirty = normalizedCurrentName !== normalizedInitialName || avatarUrl !== initialAvatarUrl

  return (
    <form action={formAction} className="space-y-3">
      <div className="space-y-3 rounded-2xl border border-white/70 bg-white/70 p-3 shadow-sm backdrop-blur-sm">
        <div className="flex items-start gap-3">
          <AvatarUploader
            userId={userId}
            inputName="avatarUrl"
            initialValue={initialAvatarUrl}
            onValueChange={setAvatarUrl}
            variant="compact"
          />

          <div className="min-w-0 flex-1">
            <label htmlFor="displayName" className="block text-sm font-medium text-neutral-700">
              Preferred name
            </label>
            <input
              id="displayName"
              name="displayName"
              value={displayName}
              onChange={(event) => setDisplayName(event.target.value)}
              required
              minLength={2}
              maxLength={50}
              className="mt-1 w-full rounded-lg border border-neutral-300 bg-white px-4 py-3 text-neutral-900 outline-none transition-all duration-150 focus:border-primary-500 focus:ring-4 focus:ring-primary-100"
            />
          </div>
        </div>

        <SaveButton disabled={!isDirty} />
      </div>

      {state.status !== 'idle' && (
        <p
          className={`rounded-lg px-4 py-3 text-sm ${
            state.status === 'error'
              ? 'bg-red-50 text-red-700 ring-1 ring-red-200'
              : 'bg-primary-50 text-primary-700 ring-1 ring-primary-200'
          }`}
          role={state.status === 'error' ? 'alert' : 'status'}
        >
          {state.message}
        </p>
      )}
    </form>
  )
}
