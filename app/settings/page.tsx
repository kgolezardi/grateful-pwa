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
      <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-md">
        <h1 className="text-3xl font-bold text-neutral-900">Settings</h1>
        <p className="mt-2 text-sm text-neutral-600">Update your profile information.</p>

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
            className="rounded-lg bg-neutral-100 px-4 py-2 text-sm font-medium text-neutral-700 transition-all duration-150 hover:bg-neutral-200"
          >
            Back to home
          </Link>
          <SignOutButton />
        </div>
      </div>
    </main>
  )
}
