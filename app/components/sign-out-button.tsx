'use client'

import { signOutAction } from '@/app/login/actions'

export function SignOutButton() {
  return (
    <form
      action={signOutAction}
      onSubmit={(event) => {
        if (!window.confirm('Sign out now? You can jump back in any time.')) {
          event.preventDefault()
        }
      }}
    >
      <button
        type="submit"
        className="w-full rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700 ring-1 ring-red-200 transition hover:bg-red-100"
      >
        Sign out
      </button>
    </form>
  )
}
