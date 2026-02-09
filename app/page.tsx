import Link from 'next/link'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { SignOutButton } from '@/app/components/sign-out-button'

type ProfileRow = {
  display_name: string | null
  onboarding_completed: boolean
  usage_mode: 'individual' | 'add_partner' | null
}

export default async function Home() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  const { data: profile, error } = await supabase
    .from('profiles')
    .select('display_name, onboarding_completed, usage_mode')
    .eq('id', user.id)
    .maybeSingle<ProfileRow>()

  if (error || !profile?.onboarding_completed) {
    redirect('/onboarding')
  }

  return (
    <main className="flex flex-1 items-center justify-center p-6">
      <div className="w-full max-w-md space-y-4 rounded-2xl bg-white/80 p-6 shadow-sm ring-1 ring-warm-200 backdrop-blur">
        <h1 className="text-3xl font-bold text-warm-800">Welcome back{profile.display_name ? `, ${profile.display_name}` : ''}</h1>
        <p className="text-sm text-sand-700">You are signed in as:</p>
        <p className="break-all text-sm font-medium text-warm-800">{user.email}</p>
        <p className="text-sm text-sand-700">
          Mode: {profile.usage_mode === 'add_partner' ? 'Add partner' : 'Individual'}
        </p>
        <div className="flex items-center gap-2 pt-2">
          <Link
            href="/settings"
            className="rounded-lg border border-warm-300 px-4 py-2 text-sm font-medium text-warm-800 transition hover:bg-warm-100"
          >
            Settings
          </Link>
          <SignOutButton />
        </div>
      </div>
    </main>
  )
}
