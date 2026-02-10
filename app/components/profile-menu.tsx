'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { signOutAction } from '@/app/login/actions'

type ProfileMenuProps = {
  displayName: string
  avatarUrl?: string | null
  onSettingsClick?: () => void
  settingsDisabled?: boolean
  disabled?: boolean
}

function GearIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
      <path
        fill="currentColor"
        d="M19.43 12.98c.04-.32.07-.65.07-.98s-.03-.66-.08-.98l2.11-1.65a.5.5 0 0 0 .12-.64l-2-3.46a.5.5 0 0 0-.6-.22l-2.49 1a7.14 7.14 0 0 0-1.69-.98l-.38-2.65a.5.5 0 0 0-.5-.42h-4a.5.5 0 0 0-.49.42L9.12 5.1c-.61.24-1.17.56-1.69.95l-2.5-1a.5.5 0 0 0-.6.22l-2 3.46a.5.5 0 0 0 .12.64l2.1 1.65c-.05.33-.08.66-.08.99s.03.66.08.99l-2.1 1.65a.5.5 0 0 0-.12.64l2 3.46c.14.24.43.34.69.22l2.5-1c.52.39 1.08.71 1.69.95l.38 2.67c.04.24.25.41.49.41h4c.24 0 .45-.17.49-.41l.38-2.67c.61-.24 1.18-.56 1.7-.95l2.48 1c.26.12.55.02.69-.22l2-3.46a.5.5 0 0 0-.12-.64l-2.11-1.65ZM12 15.5A3.5 3.5 0 1 1 12 8.5a3.5 3.5 0 0 1 0 7Z"
      />
    </svg>
  )
}

function SignOutIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
      <path
        fill="currentColor"
        d="M10 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h5v-2H5V5h5V3Zm7.59 8.59L15 9l-1.41 1.41L14.17 11H8v2h6.17l-.58.59L15 15l2.59-2.59a2 2 0 0 0 0-2.82Z"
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
    <div className="flex h-full w-full items-center justify-center bg-primary-100 text-sm font-semibold text-primary-700">
      {initials || 'G'}
    </div>
  )
}

export function ProfileMenu({
  displayName,
  avatarUrl,
  onSettingsClick,
  settingsDisabled = false,
  disabled = false,
}: ProfileMenuProps) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false)
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpen(false)
      }
    }

    window.addEventListener('mousedown', handleClickOutside)
    window.addEventListener('keydown', handleKeyDown)

    return () => {
      window.removeEventListener('mousedown', handleClickOutside)
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [])

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        disabled={disabled}
        className="h-11 w-11 overflow-hidden rounded-full border border-neutral-200 bg-white shadow-sm"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Open profile menu"
      >
        {avatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={avatarUrl} alt={displayName ? `${displayName} avatar` : 'Profile avatar'} className="h-full w-full object-cover" />
        ) : (
          <AvatarFallback name={displayName} />
        )}
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 z-50 mt-2 w-48 rounded-2xl border border-neutral-200 bg-white p-2 shadow-xl"
        >
          <div className="px-2 pb-2 pt-1 text-xs font-medium text-neutral-500">
            {displayName || 'Your account'}
          </div>

          {settingsDisabled ? (
            <div className="flex min-h-11 items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-neutral-400">
              <GearIcon />
              Settings
            </div>
          ) : onSettingsClick ? (
            <button
              type="button"
              onClick={() => {
                setOpen(false)
                onSettingsClick()
              }}
              className="flex min-h-11 w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm font-medium text-neutral-700 transition hover:bg-neutral-100"
            >
              <GearIcon />
              Settings
            </button>
          ) : (
            <Link
              href="/settings"
              onClick={() => setOpen(false)}
              className="flex min-h-11 items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-neutral-700 transition hover:bg-neutral-100"
            >
              <GearIcon />
              Settings
            </Link>
          )}

          <form
            action={signOutAction}
            onSubmit={(event) => {
              if (!window.confirm('Sign out now? You can jump back in any time.')) {
                event.preventDefault()
                return
              }
              setOpen(false)
            }}
          >
            <button
              type="submit"
              className="flex min-h-11 w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm font-medium text-red-600 transition hover:bg-red-50"
            >
              <SignOutIcon />
              Sign out
            </button>
          </form>
        </div>
      )}
    </div>
  )
}
