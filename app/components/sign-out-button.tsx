import { signOutAction } from '@/app/login/actions'

export function SignOutButton() {
  return (
    <form action={signOutAction}>
      <button
        type="submit"
        className="rounded-lg bg-neutral-100 px-4 py-2 text-sm font-medium text-neutral-700 transition-all duration-150 hover:bg-neutral-200"
      >
        Sign out
      </button>
    </form>
  )
}
