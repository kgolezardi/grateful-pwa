import { redirect } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { loadPartnerStateAction } from '@/app/actions/partner'
import { SignOutButton } from '@/app/components/sign-out-button'
import { ProfileForm } from './profile-form'
import { PartnerSettings } from './partner-settings'

type ProfileRow = {
  display_name: string | null
  avatar_url: string | null
  onboarding_completed: boolean
}

export default async function SettingsPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/intro')
  }

  const { data: profile, error } = await supabase
    .from('profiles')
    .select('display_name, avatar_url, onboarding_completed')
    .eq('id', user.id)
    .maybeSingle<ProfileRow>()

  if (error || !profile?.onboarding_completed) {
    redirect('/onboarding')
  }

  const initialPartnerState = await loadPartnerStateAction()

  return (
    <div className="min-h-screen">
      <main className="mx-auto w-full max-w-screen-sm px-4 pb-10 pt-[calc(env(safe-area-inset-top)+16px)]">
        <Link
          href="/"
          className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-neutral-200 bg-white text-neutral-700 shadow-sm transition hover:bg-neutral-100"
          aria-label="Back to journal"
        >
          <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
            <path
              fill="currentColor"
              d="M14.71 6.29a1 1 0 0 1 0 1.42L10.41 12l4.3 4.29a1 1 0 1 1-1.42 1.42l-5-5a1 1 0 0 1 0-1.42l5-5a1 1 0 0 1 1.42 0Z"
            />
          </svg>
        </Link>

        <h1 className="mt-4 text-2xl font-bold text-neutral-900">Settings</h1>
        <p className="mt-1 text-sm text-neutral-600">Tune your profile and keep it feeling like you.</p>

        <div className="mt-5">
          <ProfileForm
            userId={user.id}
            initialDisplayName={profile.display_name ?? ''}
            initialAvatarUrl={profile.avatar_url ?? ''}
          />
        </div>

        <PartnerSettings initialPartnerState={initialPartnerState} />

        <section className="mt-10 border-t border-neutral-200 pt-5">
          <h2 className="text-sm font-semibold text-neutral-900">Account</h2>
          <p className="mt-1 text-sm text-neutral-600">Need a pause? You can sign out any time.</p>
          <div className="mt-3">
            <SignOutButton />
          </div>
        </section>
      </main>
    </div>
  )
}
