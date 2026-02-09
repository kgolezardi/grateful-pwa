import Link from 'next/link'
import { redirect } from 'next/navigation'
import { SignOutButton } from '@/app/components/sign-out-button'
import { createClient } from '@/lib/supabase/server'
import { SettingsForm } from './settings-form'

type ProfileRow = {
  display_name: string | null
  avatar_url: string | null
  usage_mode: 'individual' | 'add_partner' | null
  onboarding_completed: boolean
}

export default async function SettingsPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  const { data: profile, error } = await supabase
    .from('profiles')
    .select('display_name, avatar_url, usage_mode, onboarding_completed')
    .eq('id', user.id)
    .maybeSingle<ProfileRow>()

  if (error || !profile?.onboarding_completed) {
    redirect('/onboarding')
  }

  return (
    <main className="flex flex-1 items-center justify-center p-6">
      <div className="w-full max-w-md rounded-2xl bg-white/80 p-6 shadow-sm ring-1 ring-warm-200 backdrop-blur">
        <h1 className="text-3xl font-bold text-warm-800">Settings</h1>
        <p className="mt-2 text-sm text-sand-700">Update your profile information.</p>

        <div className="mt-6">
          <SettingsForm
            userId={user.id}
            initialDisplayName={profile.display_name ?? ''}
            initialAvatarUrl={profile.avatar_url ?? ''}
            initialUsageMode={profile.usage_mode ?? 'individual'}
          />
        </div>

        <div className="mt-6 flex items-center gap-2">
          <Link
            href="/"
            className="rounded-lg border border-warm-300 px-4 py-2 text-sm font-medium text-warm-800 transition hover:bg-warm-100"
          >
            Back to home
          </Link>
          <SignOutButton />
        </div>
      </div>
    </main>
  )
}
