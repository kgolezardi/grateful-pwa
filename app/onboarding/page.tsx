import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { OnboardingForm } from './onboarding-form'

type ProfileRow = {
  display_name: string | null
  avatar_url: string | null
  usage_mode: 'individual' | 'add_partner' | null
  onboarding_completed: boolean
}

export default async function OnboardingPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('display_name, avatar_url, usage_mode, onboarding_completed')
    .eq('id', user.id)
    .maybeSingle<ProfileRow>()

  if (profile?.onboarding_completed) {
    redirect('/')
  }

  return (
    <main className="mx-auto w-full max-w-screen-sm flex-1 px-4 pb-10 pt-[calc(env(safe-area-inset-top)+4.75rem)]">
      <h1 className="text-3xl font-bold text-neutral-900">Welcome to Grateful</h1>
      <p className="mt-2 text-sm text-neutral-600">
        Let&apos;s shape your cozy gratitude corner before we begin.
      </p>

      <div className="mt-6">
        <OnboardingForm
          userId={user.id}
          initialDisplayName={profile?.display_name ?? ''}
          initialAvatarUrl={profile?.avatar_url ?? ''}
          initialUsageMode={profile?.usage_mode ?? 'individual'}
        />
      </div>
    </main>
  )
}
