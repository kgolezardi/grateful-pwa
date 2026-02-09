import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { JournalEditor } from '@/app/components/journal-editor'
import { SignOutButton } from '@/app/components/sign-out-button'
import type { JournalEntryPayload, JournalItem } from '@/app/types/journal'
import Link from 'next/link'

type ProfileRow = {
  display_name: string | null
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
    .select('display_name, onboarding_completed')
    .eq('id', user.id)
    .maybeSingle<ProfileRow>()

  if (error || !profile?.onboarding_completed) {
    redirect('/onboarding')
  }

  const todayIso = getTodayIsoUtc()

  const { data: entry } = await supabase
    .from('journal_entries')
    .select('items')
    .eq('user_id', user.id)
    .eq('entry_date', todayIso)
    .maybeSingle<JournalEntryRow>()

  const initialEntry: JournalEntryPayload = {
    entryDate: todayIso,
    items: parseItems(entry?.items),
    exists: Boolean(entry),
  }

  return (
    <>
      <div className="mx-auto w-full max-w-md px-6 pt-6">
        <div className="flex items-center justify-end gap-2">
          <Link
            href="/settings"
            className="rounded-lg bg-neutral-100 px-4 py-2 text-sm font-medium text-neutral-700 transition-all duration-150 hover:bg-neutral-200"
          >
            Settings
          </Link>
          <SignOutButton />
        </div>
      </div>
      <JournalEditor
        displayName={profile.display_name?.trim() ?? ''}
        initialEntry={initialEntry}
        todayIso={todayIso}
      />
    </>
  )
}
