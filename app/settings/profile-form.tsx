'use client'

import { useActionState, useEffect, useRef, useState } from 'react'
import { useFormStatus } from 'react-dom'
import { AvatarUploader } from '@/app/components/avatar-uploader'
import { Toast } from '@/app/components/toast'
import { updateProfileAction } from './actions'
import { initialSettingsState, type SettingsActionState } from './state'

type ProfileFormProps = {
  userId: string
  initialDisplayName: string
  initialAvatarUrl: string
}

function SaveButton({ hidden = false }: { hidden?: boolean }) {
  const { pending } = useFormStatus()
  const blocked = pending || hidden

  return (
    <button
      type="submit"
      disabled={blocked}
      tabIndex={hidden ? -1 : 0}
      className={`w-full rounded-lg bg-primary-500 px-6 py-3 text-sm font-semibold text-white shadow-sm transition-all duration-200 ${
        hidden
          ? 'pointer-events-none opacity-0 translate-y-1'
          : 'opacity-100 translate-y-0 hover:bg-primary-600 active:bg-primary-700'
      } disabled:cursor-not-allowed disabled:bg-neutral-200 disabled:text-neutral-400 disabled:shadow-none`}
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
  const [savedDisplayName, setSavedDisplayName] = useState(initialDisplayName)
  const [savedAvatarUrl, setSavedAvatarUrl] = useState(initialAvatarUrl)
  const [dismissedToastKey, setDismissedToastKey] = useState<string | null>(null)
  const latestDisplayNameRef = useRef(displayName)
  const latestAvatarUrlRef = useRef(avatarUrl)

  useEffect(() => {
    latestDisplayNameRef.current = displayName
  }, [displayName])

  useEffect(() => {
    latestAvatarUrlRef.current = avatarUrl
  }, [avatarUrl])

  useEffect(() => {
    if (state.status === 'success') {
      setSavedDisplayName(latestDisplayNameRef.current)
      setSavedAvatarUrl(latestAvatarUrlRef.current)
    }
  }, [state])

  const normalizedInitialName = savedDisplayName.trim()
  const normalizedCurrentName = displayName.trim()
  const isDirty = normalizedCurrentName !== normalizedInitialName || avatarUrl !== savedAvatarUrl
  const shouldShowSaveButton = isDirty
  const toastKey = state.status !== 'idle' ? `${state.status}:${state.message}` : null

  return (
    <>
      <form action={formAction} className="space-y-3">
        <div className="rounded-2xl border border-white/70 bg-white/70 p-3 shadow-sm backdrop-blur-sm">
          <div className="flex items-center gap-3">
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

          <div
            className={`grid overflow-hidden transition-all duration-200 ease-out ${
              shouldShowSaveButton
                ? 'mt-1 grid-rows-[1fr] opacity-100 translate-y-0'
                : 'mt-0 grid-rows-[0fr] opacity-0 -translate-y-1 pointer-events-none'
            }`}
            aria-hidden={!shouldShowSaveButton}
          >
            <div className="overflow-hidden">
              <SaveButton hidden={!shouldShowSaveButton} />
            </div>
          </div>
        </div>
      </form>

      {toastKey && dismissedToastKey !== toastKey ? (
        <Toast
          message={state.message}
          variant={state.status === 'error' ? 'error' : 'success'}
          onDismiss={() => {
            setDismissedToastKey(toastKey)
          }}
        />
      ) : null}
    </>
  )
}
