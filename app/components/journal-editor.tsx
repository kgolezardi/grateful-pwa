'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { AppHeader } from '@/app/components/app-header'
import { CelebrationScreen } from '@/app/components/celebration-screen'
import { UnsavedChangesSheet } from '@/app/components/unsaved-changes-sheet'
import { loadJournalEntryAction, upsertJournalEntryAction } from '@/app/actions/journal'
import {
  acknowledgeMatchAction,
  acceptPartnerRequestAction,
  createOrMatchPartnerConnectionAction,
  declinePartnerRequestAction,
  loadPartnerEntryForDateAction,
  loadPartnerStateAction,
  withdrawPartnerRequestAction,
} from '@/app/actions/partner'
import type { JournalEntryPayload } from '@/app/types/journal'
import type { PartnerEntryPayload, PartnerStatePayload, VisibilityPreference } from '@/app/types/partner'
import { OutgoingRequestSheet } from '@/app/components/outgoing-request-sheet'
import { IncomingRequestsSheet } from '@/app/components/incoming-requests-sheet'
import { PartnerEntryPanel } from '@/app/components/partner-entry-panel'
import { MatchScreen } from '@/app/components/match-screen'
import { OfflineBanner } from '@/app/components/offline-banner'
import { useNetworkStatus } from '@/app/lib/network-status'

const MIN_ROWS = 3
const MAX_ROWS = 10
const MAX_ITEM_LENGTH = 200

const PLACEHOLDERS = [
  'My partner made coffee this morning before I even woke up.',
  'My dad sent me a meme that made me laugh out loud.',
  'My dog was uncontrollably happy to see me when I walked in the door.',
  "Had a 20-minute phone call with an old friend I haven't seen in years.",
  'My toddler actually ate their vegetables without a negotiation process.',
  "My grandmother told me a story about her childhood I'd never heard before.",
  'A stranger held the elevator door for me when I was running late.',
  'The meeting that could have been an email... was actually just an email.',
  'I successfully plugged the USB drive in on the first try.',
  'I parallel parked perfectly on the first attempt and someone saw it.',
  "Found a crisp $20 bill in a winter coat I haven't worn since last year.",
  'Managed to keep my white shirt clean while eating spaghetti.',
  'My cat decided to sit on my lap instead of my keyboard for once.',
  'I woke up thinking it was Wednesday, but it was actually Friday.',
  'The avocado I opened for breakfast was perfectly ripe.',
  "I finally finished that book I've been reading for two months.",
  'Caught all the green lights on my drive home from work.',
  'The barista remembered my name and my order.',
  'It was sunny during my lunch break so I got to eat outside.',
  'I remembered to cancel that free trial before they charged me.',
  'Slept in for an extra 30 minutes without feeling guilty about it.',
]

const BADGE_STYLES = [
  'bg-emerald-100 text-emerald-700',
  'bg-sky-100 text-sky-700',
  'bg-amber-100 text-amber-700',
  'bg-rose-100 text-rose-700',
  'bg-indigo-100 text-indigo-700',
  'bg-teal-100 text-teal-700',
]

type JournalViewMode = 'read' | 'edit'

type SaveUiState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'saving' }
  | { status: 'saved' }
  | { status: 'error'; message: string }

type JournalEditorProps = {
  displayName: string
  avatarUrl?: string | null
  initialEntry: JournalEntryPayload
  initialPartnerState: PartnerStatePayload
  initialPartnerEntry: PartnerEntryPayload | null
  todayIso: string
  initialOffline: boolean
  initialLastSyncedAt?: string | null
}

function shuffleItems(items: string[]) {
  const next = [...items]

  for (let i = next.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1))
    const temp = next[i]
    next[i] = next[j]
    next[j] = temp
  }

  return next
}

function seededShuffle(items: string[], seedText: string) {
  const next = [...items]
  let seed = 0

  for (let index = 0; index < seedText.length; index += 1) {
    seed = (seed * 31 + seedText.charCodeAt(index)) >>> 0
  }

  for (let i = next.length - 1; i > 0; i -= 1) {
    seed = (seed * 1664525 + 1013904223) >>> 0
    const j = seed % (i + 1)
    const temp = next[i]
    next[i] = next[j]
    next[j] = temp
  }

  return next
}

function normalizeItems(items: string[]) {
  return items
    .map((item) => item.trim())
    .filter((item) => item.length > 0)
    .slice(0, MAX_ROWS)
}

function toDraftRows(items: string[], options?: { pruneTrailingEmpty?: boolean }) {
  const rows = items.slice(0, MAX_ROWS)
  const pruneTrailingEmpty = options?.pruneTrailingEmpty ?? false

  if (pruneTrailingEmpty) {
    while (rows.length > 0 && !rows[rows.length - 1]?.trim()) {
      rows.pop()
    }
  }

  while (rows.length < MIN_ROWS) {
    rows.push('')
  }

  if (rows.length < MAX_ROWS && rows[rows.length - 1]?.trim()) {
    rows.push('')
  }

  return rows
}

function areEqualItems(a: string[], b: string[]) {
  if (a.length !== b.length) {
    return false
  }

  return a.every((value, index) => value === b[index])
}

function formatDateLabel(dateIso: string, todayIso: string) {
  if (dateIso === todayIso) {
    return 'Today'
  }

  const yesterday = new Date(`${todayIso}T00:00:00`)
  yesterday.setDate(yesterday.getDate() - 1)

  if (dateIso === yesterday.toISOString().slice(0, 10)) {
    return 'Yesterday'
  }

  return new Date(`${dateIso}T12:00:00`).toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  })
}

function shouldStartInEditMode(dateIso: string, todayIso: string, entryExists: boolean) {
  return dateIso === todayIso && !entryExists
}

function offsetDateIso(dateIso: string, dayOffset: number) {
  const next = new Date(`${dateIso}T00:00:00`)
  next.setDate(next.getDate() + dayOffset)
  return next.toISOString().slice(0, 10)
}

export function JournalEditor({
  displayName,
  avatarUrl,
  initialEntry,
  initialPartnerState,
  initialPartnerEntry,
  todayIso,
  initialOffline,
  initialLastSyncedAt = null,
}: JournalEditorProps) {
  const router = useRouter()
  const liveNetworkStatus = useNetworkStatus()
  const networkStatus =
    initialOffline && liveNetworkStatus !== 'offline' ? ('offline' as const) : liveNetworkStatus
  const isOffline = networkStatus === 'offline'
  const initialItems = useMemo(
    () => normalizeItems(initialEntry.items.map((item) => item.text)),
    [initialEntry.items]
  )

  const [selectedDate, setSelectedDate] = useState(initialEntry.entryDate)
  const [loadedItems, setLoadedItems] = useState<string[]>(initialItems)
  const [draftRows, setDraftRows] = useState<string[]>(() => toDraftRows(initialItems))
  const [entryExists, setEntryExists] = useState(initialEntry.exists)
  const [mode, setMode] = useState<JournalViewMode>(
    shouldStartInEditMode(initialEntry.entryDate, todayIso, initialEntry.exists) ? 'edit' : 'read'
  )
  const [saveUiState, setSaveUiState] = useState<SaveUiState>({ status: 'idle' })
  const [placeholders, setPlaceholders] = useState<string[]>(() =>
    seededShuffle(PLACEHOLDERS, `${initialEntry.entryDate}:${displayName}`)
  )
  const [unsavedSheetOpen, setUnsavedSheetOpen] = useState(false)
  const [celebrationVisible, setCelebrationVisible] = useState(false)
  const [celebrationKey, setCelebrationKey] = useState(0)
  const [newRowIndex, setNewRowIndex] = useState<number | null>(null)
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false)
  const [partnerState, setPartnerState] = useState<PartnerStatePayload>(initialPartnerState)
  const [partnerEntry, setPartnerEntry] = useState<PartnerEntryPayload | null>(initialPartnerEntry)
  const [partnerEntryLoading, setPartnerEntryLoading] = useState(false)
  const [partnerEntryError, setPartnerEntryError] = useState<string | null>(null)
  const [journalEntryError, setJournalEntryError] = useState<string | null>(null)
  const [partnerBusy, setPartnerBusy] = useState(false)
  const [partnerMessage, setPartnerMessage] = useState('')
  const [outgoingSheetOpen, setOutgoingSheetOpen] = useState(false)
  const [incomingSheetOpen, setIncomingSheetOpen] = useState(false)
  const [matchBusy, setMatchBusy] = useState(false)
  const [matchError, setMatchError] = useState('')
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(initialLastSyncedAt)

  const pendingActionRef = useRef<null | (() => void)>(null)
  const loadRequestRef = useRef(0)
  const rowAnimationTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const textareaRefs = useRef<Array<HTMLTextAreaElement | null>>([])

  const normalizedDraft = useMemo(() => normalizeItems(draftRows), [draftRows])
  const isDirty = mode === 'edit' && !areEqualItems(normalizedDraft, loadedItems)
  const isDateChanging = saveUiState.status === 'loading'
  const canGoNext = selectedDate < todayIso
  const selectedDateLabel = formatDateLabel(selectedDate, todayIso)
  const matchScreenVisible = partnerState.matchAcknowledgmentPending
  const journalTitle =
    partnerState.mode === 'couple' && partnerState.connection
      ? `${displayName} & ${partnerState.connection.partnerName}`
      : undefined
  const partnerErrorForDisplay =
    isOffline && !partnerEntry
      ? "Partner updates are unavailable while you're offline."
      : partnerEntryError

  const refreshPartnerEntryForSelectedDate = useCallback(
    async (entryDate: string) => {
      if (isOffline) {
        return
      }

      try {
        const nextPartnerEntry = await loadPartnerEntryForDateAction(entryDate)
        setPartnerEntry(nextPartnerEntry)
        setPartnerEntryError(null)
        setLastSyncedAt(new Date().toISOString())
      } catch {
        setPartnerEntry(null)
        setPartnerEntryError("Could not load your partner's entry for this day.")
      }
    },
    [isOffline]
  )

  const refreshPartnerState = useCallback(
    async (entryDate: string, options?: { showLoading?: boolean }) => {
      if (isOffline) {
        return
      }

      if (options?.showLoading) {
        setPartnerEntryLoading(true)
      }

      const [nextPartnerStateResult, nextPartnerEntryResult] = await Promise.allSettled([
        loadPartnerStateAction(),
        loadPartnerEntryForDateAction(entryDate),
      ])

      if (nextPartnerStateResult.status === 'fulfilled') {
        const nextState = nextPartnerStateResult.value
        setPartnerState(nextState)
        setLastSyncedAt(new Date().toISOString())

        if (nextState.mode === 'couple') {
          if (nextPartnerEntryResult.status === 'fulfilled') {
            setPartnerEntry(nextPartnerEntryResult.value)
            setPartnerEntryError(null)
          } else {
            setPartnerEntry(null)
            setPartnerEntryError("Could not load your partner's entry for this day.")
          }
        } else {
          setPartnerEntry(null)
          setPartnerEntryError(null)
        }
      } else {
        setPartnerEntryError('Could not refresh partner status right now.')
      }

      if (options?.showLoading) {
        setPartnerEntryLoading(false)
      }
    },
    [isOffline]
  )

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
  }, [])

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)')

    function handleMotionPreference() {
      setPrefersReducedMotion(mediaQuery.matches)
    }

    handleMotionPreference()
    mediaQuery.addEventListener('change', handleMotionPreference)

    return () => {
      mediaQuery.removeEventListener('change', handleMotionPreference)
    }
  }, [])

  useEffect(() => {
    return () => {
      if (rowAnimationTimeoutRef.current) {
        clearTimeout(rowAnimationTimeoutRef.current)
      }
    }
  }, [])

  useEffect(() => {
    if (isOffline || partnerState.mode !== 'couple' || !partnerState.connection?.partnerId) {
      return
    }

    const intervalId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void refreshPartnerEntryForSelectedDate(selectedDate)
      }
    }, 10000)

    return () => {
      window.clearInterval(intervalId)
    }
  }, [isOffline, partnerState.mode, partnerState.connection?.partnerId, refreshPartnerEntryForSelectedDate, selectedDate])

  useEffect(() => {
    const shouldPoll =
      (partnerState.mode === 'individual' && !!partnerState.outgoingRequest) ||
      (partnerState.mode === 'individual' && !partnerState.outgoingRequest) ||
      (partnerState.mode === 'couple' && partnerState.matchAcknowledgmentPending)

    if (isOffline || !shouldPoll) {
      return
    }

    const intervalId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void refreshPartnerState(selectedDate)
      }
    }, 10000)

    return () => {
      window.clearInterval(intervalId)
    }
  }, [
    isOffline,
    partnerState.mode,
    partnerState.outgoingRequest,
    partnerState.matchAcknowledgmentPending,
    refreshPartnerState,
    selectedDate,
  ])

  function startEditMode() {
    setDraftRows(toDraftRows(loadedItems))
    setPlaceholders(shuffleItems(PLACEHOLDERS))
    setMode('edit')
    setSaveUiState({ status: 'idle' })
  }

  function attemptAction(action: () => void) {
    if (isDirty) {
      pendingActionRef.current = action
      setUnsavedSheetOpen(true)
      return
    }

    action()
  }

  function handleKeepEditing() {
    pendingActionRef.current = null
    setUnsavedSheetOpen(false)
  }

  function handleDiscardChanges() {
    const action = pendingActionRef.current
    pendingActionRef.current = null
    setUnsavedSheetOpen(false)
    action?.()
  }

  const loadDate = useCallback(
    async (dateIso: string) => {
      if (dateIso > todayIso || dateIso === selectedDate) {
        return
      }

      loadRequestRef.current += 1
      const requestId = loadRequestRef.current

      setSelectedDate(dateIso)
      setSaveUiState({ status: 'loading' })
      setPartnerEntryLoading(partnerState.mode === 'couple')

      const [entryResult, nextPartnerStateResult, nextPartnerEntryResult] = await Promise.allSettled([
        loadJournalEntryAction(dateIso),
        loadPartnerStateAction(),
        loadPartnerEntryForDateAction(dateIso),
      ])

      if (requestId !== loadRequestRef.current) {
        return
      }

      if (entryResult.status === 'fulfilled') {
        const entry = entryResult.value
        const nextItems = normalizeItems(entry.items.map((item) => item.text))
        setLoadedItems(nextItems)
        setDraftRows(toDraftRows(nextItems))
        setEntryExists(entry.exists)
        setMode(shouldStartInEditMode(dateIso, todayIso, entry.exists) ? 'edit' : 'read')
        setPlaceholders(shuffleItems(PLACEHOLDERS))
        setJournalEntryError(null)
        setLastSyncedAt(new Date().toISOString())
      } else {
        setLoadedItems([])
        setDraftRows(toDraftRows([]))
        setEntryExists(false)
        setMode('read')
        setJournalEntryError(
          entryResult.reason instanceof Error ? entryResult.reason.message : 'Could not load this day.'
        )
      }

      if (nextPartnerStateResult.status === 'fulfilled') {
        const nextState = nextPartnerStateResult.value
        setPartnerState(nextState)

        if (nextState.mode === 'couple') {
          if (nextPartnerEntryResult.status === 'fulfilled') {
            setPartnerEntry(nextPartnerEntryResult.value)
            setPartnerEntryError(null)
          } else {
            setPartnerEntry(null)
            setPartnerEntryError("Could not load your partner's entry for this day.")
          }
        } else {
          setPartnerEntry(null)
          setPartnerEntryError(null)
        }
      } else {
        setPartnerEntryError('Could not refresh partner status right now.')
      }

      setPartnerEntryLoading(false)
      setSaveUiState({ status: 'idle' })
    },
    [partnerState.mode, selectedDate, todayIso]
  )

  function goPreviousDay() {
    if (isDateChanging) {
      return
    }

    attemptAction(() => {
      void loadDate(offsetDateIso(selectedDate, -1))
    })
  }

  function goNextDay() {
    if (!canGoNext || isDateChanging) {
      return
    }

    attemptAction(() => {
      const nextDate = offsetDateIso(selectedDate, 1)
      void loadDate(nextDate > todayIso ? todayIso : nextDate)
    })
  }

  function handleInputChange(index: number, value: string) {
    setDraftRows((prev) => {
      const next = [...prev]
      next[index] = value.slice(0, MAX_ITEM_LENGTH)
      const beforeLength = prev.length
      const afterRows = toDraftRows(next)

      if (afterRows.length > beforeLength) {
        const addedIndex = afterRows.length - 1
        setNewRowIndex(addedIndex)

        if (rowAnimationTimeoutRef.current) {
          clearTimeout(rowAnimationTimeoutRef.current)
        }

        rowAnimationTimeoutRef.current = setTimeout(() => {
          setNewRowIndex(null)
        }, 320)
      }

      return afterRows
    })

    setSaveUiState({ status: 'idle' })
  }

  function handleInputKeyDown(index: number, event: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key !== 'Enter' || event.shiftKey) {
      return
    }

    event.preventDefault()
    const nextField = textareaRefs.current[index + 1]

    if (nextField) {
      nextField.focus()
      return
    }

    textareaRefs.current[index]?.blur()
  }

  function handleInputBlur(index: number) {
    setDraftRows((prev) => {
      const next = [...prev]
      const trimmed = next[index]?.trim() ?? ''

      if (next[index] !== trimmed) {
        next[index] = trimmed
      }

      return toDraftRows(next, { pruneTrailingEmpty: true })
    })
  }

  function handleInputFocus(index: number) {
    window.setTimeout(() => {
      const field = textareaRefs.current[index]
      if (!field) {
        return
      }

      const top = field.getBoundingClientRect().top + window.scrollY - 116
      window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' })
    }, 30)
  }

  async function handleSave() {
    if (!isDirty) {
      return
    }

    if (isOffline) {
      setSaveUiState({
        status: 'error',
        message: "You're offline right now. Reconnect to save your gratitude list.",
      })
      return
    }

    setSaveUiState({ status: 'saving' })

    const result = await upsertJournalEntryAction({
      entryDate: selectedDate,
      items: normalizedDraft,
    })

    if (result.status === 'error') {
      setSaveUiState({ status: 'error', message: result.message })
      return
    }

    setLoadedItems(normalizedDraft)
    setDraftRows(toDraftRows(normalizedDraft))
    setEntryExists(true)
    setMode('read')
    setSaveUiState({ status: 'saved' })

    if (selectedDate === todayIso && normalizedDraft.length > 0) {
      if (!prefersReducedMotion) {
        setCelebrationKey((prev) => prev + 1)
      }
      setCelebrationVisible(true)
    }
  }

  async function runPartnerMutation(
    mutation: () => Promise<{ status: 'success' | 'error'; message: string }>
  ) {
    setPartnerBusy(true)
    setPartnerMessage('')

    const result = await mutation()
    setPartnerMessage(result.message)
    await refreshPartnerState(selectedDate)
    setPartnerBusy(false)
  }

  async function handleAcknowledgeMatch() {
    if (!partnerState.matchConnectionId) {
      return
    }

    setMatchBusy(true)
    setMatchError('')
    const formData = new FormData()
    formData.set('connectionId', partnerState.matchConnectionId)
    const result = await acknowledgeMatchAction(formData)

    if (result.status === 'error') {
      setMatchError(result.message)
      setMatchBusy(false)
      return
    }

    await refreshPartnerState(selectedDate)
    setMatchBusy(false)
  }

  return (
    <div className="relative flex min-h-[100dvh] flex-col page-enter">
      <AppHeader
        displayName={displayName}
        journalTitle={journalTitle}
        networkStatus={networkStatus}
        avatarUrl={avatarUrl}
        dateLabel={selectedDateLabel}
        onPreviousDate={goPreviousDay}
        onNextDate={goNextDay}
        canGoNextDate={canGoNext}
        isDateNavigationBusy={isDateChanging}
        onSettingsClick={() => {
          attemptAction(() => {
            router.push('/settings')
          })
        }}
        showOutgoingRequestNotification={partnerState.showOutgoingRequestNotification}
        showIncomingRequestsNotification={partnerState.showIncomingRequestsNotification}
        onOutgoingRequestNotificationClick={() => setOutgoingSheetOpen(true)}
        onIncomingRequestsNotificationClick={() => setIncomingSheetOpen(true)}
      />

      <main className="mx-auto w-full max-w-screen-sm flex-1 px-4 pb-10 pt-4">
        <OfflineBanner visible={isOffline} />

        <section className="space-y-2">
          <h1 className="text-2xl font-bold text-neutral-900">What are three things about today you&apos;re grateful for?</h1>
          <p className="text-sm text-neutral-600">
            Tiny wins count. Silly wins count. Every little bright spot counts.
          </p>
          {lastSyncedAt ? (
            <p suppressHydrationWarning className="text-xs text-neutral-500">
              Last synced {new Date(lastSyncedAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}
            </p>
          ) : null}
        </section>

        <section className="mt-6">
          {mode === 'read' ? (
            <div className="space-y-4">
              {loadedItems.length > 0 ? (
                <div className="space-y-3">
                  {loadedItems.map((item, index) => (
                    <article
                      key={`read-item-${index}`}
                      className="fade-up-in flex items-start gap-3 rounded-2xl bg-white px-4 py-3 shadow-sm ring-1 ring-neutral-200"
                      style={{ animationDelay: `${index * 45}ms` }}
                    >
                      <span
                        className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
                          BADGE_STYLES[index % BADGE_STYLES.length]
                        }`}
                      >
                        {index + 1}
                      </span>
                      <p className="text-sm leading-6 text-neutral-800">{item}</p>
                    </article>
                  ))}
                </div>
              ) : (
                <div className="rounded-2xl bg-white px-4 py-5 text-sm text-neutral-600 shadow-sm ring-1 ring-neutral-200">
                  {entryExists
                    ? 'No gratitude items in this entry yet. Tap edit whenever you want to add some.'
                    : "Nothing logged for this day yet. You can still add a little gratitude note if you'd like."}
                </div>
              )}

                <button
                  type="button"
                  onClick={startEditMode}
                  disabled={isDateChanging}
                  className="min-h-11 rounded-xl bg-primary-500 px-5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-primary-600 active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-neutral-200 disabled:text-neutral-400"
                >
                Edit
              </button>

            </div>
          ) : (
            <div className="space-y-4">
              <div className="space-y-3">
                {draftRows.map((value, index) => (
                  <div
                    key={`draft-item-${index}`}
                    className={`fade-up-in rounded-2xl bg-white p-3 shadow-sm ring-1 ring-neutral-200 ${
                      newRowIndex === index ? 'new-input-appear' : ''
                    }`}
                    style={{ animationDelay: `${index * 40}ms` }}
                  >
                    <div className="flex items-start gap-3">
                      <span
                        className={`mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
                          BADGE_STYLES[index % BADGE_STYLES.length]
                        }`}
                        aria-hidden="true"
                      >
                        {index + 1}
                      </span>
                      <div className="w-full space-y-1">
                        <label htmlFor={`gratitude-${index}`} className="sr-only">
                          Gratitude item {index + 1}
                        </label>
                        <textarea
                          id={`gratitude-${index}`}
                          ref={(element) => {
                            textareaRefs.current[index] = element
                          }}
                          rows={2}
                          value={value}
                          onChange={(event) => handleInputChange(index, event.target.value)}
                          onKeyDown={(event) => handleInputKeyDown(index, event)}
                          onBlur={() => handleInputBlur(index)}
                          onFocus={() => handleInputFocus(index)}
                          className="w-full resize-none rounded-xl border border-neutral-300 bg-white px-3 py-2 text-base text-neutral-900 outline-none transition focus:border-primary-500 focus:ring-4 focus:ring-primary-100"
                          placeholder={placeholders[index % placeholders.length]}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    attemptAction(() => {
                      setDraftRows(toDraftRows(loadedItems))
                      setMode('read')
                      setSaveUiState({ status: 'idle' })
                    })
                  }}
                  disabled={isDateChanging || saveUiState.status === 'saving'}
                  className="btn-secondary min-h-11 flex-1"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  onClick={() => {
                    void handleSave()
                  }}
                  disabled={!isDirty || saveUiState.status === 'saving' || isDateChanging || isOffline}
                  className="min-h-11 flex-1 rounded-xl bg-primary-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-primary-600 active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-neutral-200 disabled:text-neutral-400"
                >
                  {saveUiState.status === 'saving'
                    ? 'Saving...'
                    : isOffline
                      ? 'Offline'
                      : saveUiState.status === 'saved'
                        ? 'Saved'
                        : 'Save'}
                </button>
              </div>

              {saveUiState.status === 'error' && (
                <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700 ring-1 ring-red-200">
                  {saveUiState.message}
                </p>
              )}
            </div>
          )}

          {journalEntryError ? (
            <p className="mt-4 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700 ring-1 ring-red-200">
              {journalEntryError}
            </p>
          ) : null}
        </section>

        {partnerState.mode === 'couple' && partnerState.connection ? (
          <PartnerEntryPanel
            connection={partnerState.connection}
            entry={partnerEntry}
            isLoading={partnerEntryLoading}
            errorMessage={partnerErrorForDisplay}
          />
        ) : null}
      </main>

      <UnsavedChangesSheet
        open={unsavedSheetOpen}
        onKeepEditing={handleKeepEditing}
        onDiscard={handleDiscardChanges}
      />

      <CelebrationScreen
        visible={celebrationVisible}
        burstSeed={celebrationKey}
        onClose={() => setCelebrationVisible(false)}
      />

      <OutgoingRequestSheet
        open={outgoingSheetOpen}
        targetEmail={partnerState.outgoingRequest?.targetEmail ?? ''}
        isBusy={partnerBusy}
        message={partnerMessage}
        onClose={() => setOutgoingSheetOpen(false)}
        onWithdraw={() => {
          if (!partnerState.outgoingRequest) {
            return
          }

          void runPartnerMutation(async () => {
            const formData = new FormData()
            formData.set('connectionId', partnerState.outgoingRequest!.id)
            const result = await withdrawPartnerRequestAction(formData)
            if (result.status === 'success') {
              setOutgoingSheetOpen(false)
            }
            return result
          })
        }}
      />

      <IncomingRequestsSheet
        open={incomingSheetOpen}
        requests={partnerState.incomingRequests}
        isBusy={partnerBusy}
        message={partnerMessage}
        defaultVisibility="all"
        onClose={() => setIncomingSheetOpen(false)}
        onAccept={(connectionId: string, visibility: VisibilityPreference) => {
          void runPartnerMutation(async () => {
            const formData = new FormData()
            formData.set('connectionId', connectionId)
            formData.set('targetVisibility', visibility)
            const result = await acceptPartnerRequestAction(formData)
            if (result.status === 'success') {
              setIncomingSheetOpen(false)
            }
            return result
          })
        }}
        onReject={(connectionId: string) => {
          void runPartnerMutation(async () => {
            const formData = new FormData()
            formData.set('connectionId', connectionId)
            return declinePartnerRequestAction(formData)
          })
        }}
        onManualMatch={(email: string, visibility: VisibilityPreference) => {
          void runPartnerMutation(async () => {
            const formData = new FormData()
            formData.set('partnerEmail', email)
            formData.set('requesterVisibility', visibility)
            const result = await createOrMatchPartnerConnectionAction(formData)
            if (result.status !== 'error') {
              setIncomingSheetOpen(false)
              return result.status === 'matched'
                ? { status: 'success' as const, message: 'Perfect timing. You are matched instantly.' }
                : {
                    status: 'success' as const,
                    message: `Nice move. We're waiting for ${result.partnerEmail} to join the party.`,
                  }
            }

            return { status: 'error' as const, message: result.message }
          })
        }}
      />

      <MatchScreen
        visible={matchScreenVisible}
        mode="match"
        partnerName={partnerState.connection?.partnerName}
        onPrimaryAction={() => {
          if (!matchBusy) {
            void handleAcknowledgeMatch()
          }
        }}
        primaryLabel={matchBusy ? 'One moment...' : 'Yay, let\'s go!'}
      />

      {matchError ? (
        <p className="fixed bottom-6 left-1/2 z-[90] w-[min(92vw,420px)] -translate-x-1/2 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700 ring-1 ring-red-200">
          {matchError}
        </p>
      ) : null}
    </div>
  )
}
