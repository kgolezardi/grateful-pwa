'use client'

import { type ReactNode } from 'react'

type ProfileMenuProps = {
  displayName: string
  avatarUrl?: string | null
  onClick: () => void
  disabled?: boolean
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

function AvatarContent({ displayName, avatarUrl }: { displayName: string; avatarUrl?: string | null }) {
  return avatarUrl ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={avatarUrl} alt={displayName ? `${displayName} avatar` : 'Profile avatar'} className="h-full w-full object-cover" />
  ) : (
    <AvatarFallback name={displayName} />
  )
}

function AvatarShell({ children, disabled = false }: { children: ReactNode; disabled?: boolean }) {
  return (
    <span
      className={`block h-11 w-11 overflow-hidden rounded-full border border-neutral-200 bg-white shadow-sm ${
        disabled ? 'opacity-70' : ''
      }`}
    >
      {children}
    </span>
  )
}

export function ProfileMenu({
  displayName,
  avatarUrl,
  onClick,
  disabled = false,
}: ProfileMenuProps) {
  if (disabled) {
    return (
      <AvatarShell disabled>
        <AvatarContent displayName={displayName} avatarUrl={avatarUrl} />
      </AvatarShell>
    )
  }

  return (
    <button
      type="button"
      onClick={onClick}
      className="h-11 w-11 overflow-hidden rounded-full border border-neutral-200 bg-white shadow-sm"
      aria-label="Open settings"
    >
      <AvatarContent displayName={displayName} avatarUrl={avatarUrl} />
    </button>
  )
}
