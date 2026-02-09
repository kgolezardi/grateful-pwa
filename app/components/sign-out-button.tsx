import { signOutAction } from '@/app/login/actions'

export function SignOutButton() {
  return (
    <form action={signOutAction}>
      <button
        type="submit"
        className="rounded-lg border border-warm-300 px-4 py-2 text-sm font-medium text-warm-800 transition hover:bg-warm-100"
      >
        Sign out
      </button>
    </form>
  )
}
