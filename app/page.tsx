import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { JournalEditor } from '@/app/components/journal-editor'
import { loadPartnerEntryForDateAction, loadPartnerStateAction } from '@/app/actions/partner'
import type { JournalEntryPayload, JournalItem } from '@/app/types/journal'

type ProfileRow = {
  display_name: string | null
  avatar_url: string | null
  onboarding_completed: boolean
}

type JournalEntryRow = {
  items: unknown
}

function parseItems(items: unknown): JournalItem[] {
  if (!Array.isArray(items)) {
    return []
  }

  return items
    .map((raw, index) => {
      if (!raw || typeof raw !== 'object') {
        return null
      }

      const text = typeof raw.text === 'string' ? raw.text.trim() : ''
      if (!text) {
        return null
      }

      const position =
        typeof raw.position === 'number' && Number.isInteger(raw.position) ? raw.position : index

      return { text, position }
    })
    .filter((item): item is JournalItem => Boolean(item))
    .sort((a, b) => a.position - b.position)
    .slice(0, 10)
    .map((item, index) => ({ text: item.text, position: index }))
}

function getTodayIsoUtc() {
  return new Date().toISOString().slice(0, 10)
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
    .select('display_name, avatar_url, onboarding_completed')
    .eq('id', user.id)
    .maybeSingle<ProfileRow>()

  if (error || !profile?.onboarding_completed) {
    redirect('/onboarding')
  }

  const todayIso = getTodayIsoUtc()

  const [entryResult, initialPartnerState, initialPartnerEntry] = await Promise.all([
    supabase
      .from('journal_entries')
      .select('items')
      .eq('user_id', user.id)
      .eq('entry_date', todayIso)
      .maybeSingle<JournalEntryRow>(),
    loadPartnerStateAction(),
    loadPartnerEntryForDateAction(todayIso),
  ])

  const initialEntry: JournalEntryPayload = {
    entryDate: todayIso,
    items: parseItems(entryResult.data?.items),
    exists: Boolean(entryResult.data),
    isOffline: false,
    staleAt: new Date().toISOString(),
  }

  return (
    <JournalEditor
      displayName={profile.display_name?.trim() ?? ''}
      avatarUrl={profile.avatar_url}
      initialEntry={initialEntry}
      initialPartnerState={initialPartnerState}
      initialPartnerEntry={initialPartnerEntry}
      todayIso={todayIso}
      initialOffline={false}
      initialLastSyncedAt={new Date().toISOString()}
    />
  )
}
