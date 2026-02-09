'use client'

import { useActionState, useState } from 'react'
import { useFormStatus } from 'react-dom'
import { AvatarUploader } from '@/app/components/avatar-uploader'
import { updateProfileAction } from './actions'
import { initialSettingsState, type SettingsActionState } from './state'

type SettingsFormProps = {
  userId: string
  initialDisplayName: string
  initialAvatarUrl: string
  initialUsageMode: 'individual' | 'add_partner'
}

function SaveButton() {
  const { pending } = useFormStatus()

  return (
    <button
      type="submit"
      disabled={pending}
      className="w-full rounded-lg bg-primary-500 px-6 py-3 text-sm font-semibold text-white shadow-sm transition-all duration-150 hover:bg-primary-600 active:bg-primary-700 disabled:cursor-not-allowed disabled:bg-neutral-200 disabled:text-neutral-400 disabled:shadow-none"
    >
      {pending ? 'Saving...' : 'Save changes'}
    </button>
  )
}

export function SettingsForm({
  userId,
  initialDisplayName,
  initialAvatarUrl,
  initialUsageMode,
}: SettingsFormProps) {
  const [state, formAction] = useActionState<SettingsActionState, FormData>(
    updateProfileAction,
    initialSettingsState
  )
  const [displayName, setDisplayName] = useState(initialDisplayName)
  const [usageMode, setUsageMode] = useState<'individual' | 'add_partner'>(initialUsageMode)

  return (
    <form action={formAction} className="space-y-4">
      <div>
        <label htmlFor="displayName" className="block text-sm font-medium text-neutral-700">
          Display name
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

      <AvatarUploader userId={userId} inputName="avatarUrl" initialValue={initialAvatarUrl} />

      <div>
        <label htmlFor="usageMode" className="block text-sm font-medium text-neutral-700">
          Usage mode
        </label>
        <select
          id="usageMode"
          name="usageMode"
          value={usageMode}
          onChange={(event) => setUsageMode(event.target.value as 'individual' | 'add_partner')}
          className="mt-1 w-full rounded-lg border border-neutral-300 bg-white px-4 py-3 text-neutral-900 outline-none transition-all duration-150 focus:border-primary-500 focus:ring-4 focus:ring-primary-100"
        >
          <option value="individual">Continue as individual</option>
          <option value="add_partner">Add a partner</option>
        </select>
      </div>

      <SaveButton />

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
