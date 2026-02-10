import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { AppHeader } from '@/app/components/app-header'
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
    <div className="min-h-screen">
      <AppHeader
        displayName={profile.display_name?.trim() ?? ''}
        avatarUrl={profile.avatar_url}
        settingsDisabled
        backHref="/"
        backLabel="Journal"
      />

      <main className="mx-auto w-full max-w-screen-sm px-4 pb-10 pt-5">
        <h1 className="text-2xl font-bold text-neutral-900">Settings</h1>
        <p className="mt-1 text-sm text-neutral-600">Tune your profile and keep it feeling like you.</p>

        <div className="mt-5">
          <SettingsForm
            userId={user.id}
            initialDisplayName={profile.display_name ?? ''}
            initialAvatarUrl={profile.avatar_url ?? ''}
            initialUsageMode={profile.usage_mode ?? 'individual'}
          />
        </div>
      </main>
    </div>
  )
}
