'use server'

import { createClient } from '@/lib/supabase/server'
import type {
  JournalEntryPayload,
  JournalItem,
  UpsertJournalEntryInput,
  UpsertJournalEntryResult,
} from '@/app/types/journal'

type JournalEntryRow = {
  entry_date: string
  items: unknown
}

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/
const MAX_ITEMS = 10
const MAX_ITEM_LENGTH = 200

function getTodayIsoUtc() {
  return new Date().toISOString().slice(0, 10)
}

function isValidDateIso(value: string) {
  return DATE_REGEX.test(value)
}

function isFutureDate(dateIso: string) {
  return dateIso > getTodayIsoUtc()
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
    .slice(0, MAX_ITEMS)
    .map((item, index) => ({ text: item.text, position: index }))
}

function normalizeInputItems(items: string[]): JournalItem[] {
  return items
    .map((item) => item.trim())
    .filter((item) => item.length > 0)
    .slice(0, MAX_ITEMS)
    .map((text, position) => ({ text, position }))
}

function mapSaveErrorMessage(rawMessage: string) {
  const message = rawMessage.toLowerCase()

  if (message.includes('permission denied') || message.includes('rls')) {
    return 'Could not save this entry due to a permissions issue. Please sign in again.'
  }

  return 'Could not save your gratitude list. Please try again.'
}

export async function loadJournalEntryAction(dateIso: string): Promise<JournalEntryPayload> {
  if (!isValidDateIso(dateIso)) {
    throw new Error('Please choose a valid date.')
  }

  if (isFutureDate(dateIso)) {
    throw new Error('Future dates are not available.')
  }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    throw new Error('Please sign in again.')
  }

  const { data, error } = await supabase
    .from('journal_entries')
    .select('entry_date, items')
    .eq('user_id', user.id)
    .eq('entry_date', dateIso)
    .maybeSingle<JournalEntryRow>()

  if (error) {
    throw new Error('Could not load this day.')
  }

  return {
    entryDate: dateIso,
    items: data ? parseItems(data.items) : [],
    exists: Boolean(data),
  }
}

export async function upsertJournalEntryAction(
  input: UpsertJournalEntryInput
): Promise<UpsertJournalEntryResult> {
  if (!isValidDateIso(input.entryDate)) {
    return {
      status: 'error',
      message: 'Please choose a valid date.',
    }
  }

  if (isFutureDate(input.entryDate)) {
    return {
      status: 'error',
      message: 'Future dates cannot be edited.',
    }
  }

  if (input.items.length > MAX_ITEMS) {
    return {
      status: 'error',
      message: `You can save up to ${MAX_ITEMS} gratitude items per day.`,
    }
  }

  const trimmedItems = input.items.map((item) => item.trim())
  if (trimmedItems.some((item) => item.length > MAX_ITEM_LENGTH)) {
    return {
      status: 'error',
      message: `Each gratitude item must be ${MAX_ITEM_LENGTH} characters or fewer.`,
    }
  }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return {
      status: 'error',
      message: 'Please sign in again.',
    }
  }

  const items = normalizeInputItems(trimmedItems)

  const { error } = await supabase.from('journal_entries').upsert(
    {
      user_id: user.id,
      entry_date: input.entryDate,
      items,
    },
    {
      onConflict: 'user_id,entry_date',
    }
  )

  if (error) {
    const details =
      process.env.NODE_ENV === 'development'
        ? ` [${error.code ?? 'no-code'}] ${error.message}${error.details ? ` | ${error.details}` : ''}${error.hint ? ` | hint: ${error.hint}` : ''}`
        : ''

    return {
      status: 'error',
      message: `${mapSaveErrorMessage(error.message)}${details}`,
    }
  }

  return {
    status: 'success',
    message: 'Saved.',
    savedAt: new Date().toISOString(),
  }
}
