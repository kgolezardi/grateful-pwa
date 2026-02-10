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
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700 ring-1 ring-red-200 transition hover:bg-red-100"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="h-4 w-4"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M14 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
          <path d="M10 17l5-5-5-5" />
          <path d="M15 12H3" />
        </svg>
        <span>Sign out</span>
      </button>
    </form>
  )
}
