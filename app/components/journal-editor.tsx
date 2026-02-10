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
import { Toast } from '@/app/components/toast'
import { useNetworkStatus } from '@/app/lib/network-status'
import { formatDateLabel, shiftIsoDate } from '@/app/lib/date-label'

const MIN_ROWS = 3
const MAX_ROWS = 10
const MAX_ITEM_LENGTH = 200

const PLACEHOLDERS = [
  'My toddler actually ate their vegetables without a negotiation process.',
  'The meeting that could have been an email... was actually just an email.',
  'I successfully plugged the USB drive in on the first try.',
  'I parallel parked perfectly on the first attempt and someone saw it.',
  "Found a crisp $20 bill in a winter coat I haven't worn since last year.",
  'Managed to keep my white shirt clean while eating spaghetti.',
  'My cat decided to sit on my lap instead of my keyboard for once.',
  'I woke up thinking it was Wednesday, but it was actually Friday.',
  'The avocado I opened for breakfast was perfectly ripe.',
  'Caught all the green lights on my drive home from work.',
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

function shouldStartInEditMode(dateIso: string, todayIso: string, entryExists: boolean) {
  return dateIso === todayIso && !entryExists
}

function offsetDateIso(dateIso: string, dayOffset: number) {
  return shiftIsoDate(dateIso, dayOffset)
}

export function JournalEditor({
  displayName,
  avatarUrl,
  initialEntry,
  initialPartnerState,
  initialPartnerEntry,
  todayIso,
  initialOffline,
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
  const [partnerMessageKind, setPartnerMessageKind] = useState<'success' | 'error'>('success')
  const [outgoingSheetOpen, setOutgoingSheetOpen] = useState(false)
  const [incomingSheetOpen, setIncomingSheetOpen] = useState(false)
  const [matchBusy, setMatchBusy] = useState(false)
  const [matchError, setMatchError] = useState('')
  const [dismissedToastKey, setDismissedToastKey] = useState<string | null>(null)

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
  const activeToast = matchError
    ? { variant: 'error' as const, message: matchError }
    : partnerMessage
      ? { variant: partnerMessageKind === 'error' ? ('error' as const) : ('success' as const), message: partnerMessage }
      : saveUiState.status === 'error'
        ? { variant: 'error' as const, message: saveUiState.message }
        : journalEntryError
          ? { variant: 'error' as const, message: journalEntryError }
            : null
  const activeToastKey = activeToast ? `${activeToast.variant}:${activeToast.message}` : null

  const refreshPartnerEntryForSelectedDate = useCallback(
    async (entryDate: string) => {
      if (isOffline) {
        return
      }

      try {
        const nextPartnerEntry = await loadPartnerEntryForDateAction(entryDate)
        setPartnerEntry(nextPartnerEntry)
        setPartnerEntryError(null)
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
    setPartnerMessageKind(result.status)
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
    <div className="relative flex min-h-[100dvh] flex-col">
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

      <main className="page-enter mx-auto w-full max-w-screen-sm flex-1 px-4 pb-10 pt-4">
        <OfflineBanner visible={isOffline} />

        {mode === 'edit' ? (
          <section className="space-y-2">
            <h1 className="text-2xl font-bold text-neutral-900">What are three things about today you&apos;re grateful for?</h1>
            <p className="text-sm text-neutral-600">
              Tiny wins count. Silly wins count. Every little bright spot counts.
            </p>
          </section>
        ) : null}

        <section className={mode === 'read' ? 'mt-4' : 'mt-6'}>
          {mode === 'read' ? (
            <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-neutral-200">
              <div className="flex items-start justify-between gap-3">
                <h1 className="text-lg font-semibold leading-7 text-neutral-900">
                  What are three things about today you&apos;re grateful for?
                </h1>
                <button
                  type="button"
                  onClick={startEditMode}
                  disabled={isDateChanging}
                  aria-label="Edit gratitude entry"
                  className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-xl bg-primary-500 px-3 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-primary-600 active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-neutral-200 disabled:text-neutral-400"
                >
                  <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
                    <path
                      d="M16.86 3.44a2.25 2.25 0 0 1 3.18 3.18L9.38 17.28l-4.13.94.94-4.13L16.86 3.44z"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <path d="M15.5 4.8l3.7 3.7" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                  </svg>
                  Edit
                </button>
              </div>

              <div className="mt-4 border-t border-neutral-100 pt-2">
                {loadedItems.length > 0 ? (
                  <div>
                    {loadedItems.map((item, index) => (
                      <article
                        key={`read-item-${index}`}
                        className={`fade-up-in flex items-start gap-3 rounded-xl px-1.5 py-2 ${
                          index > 0 ? 'border-t border-neutral-100' : ''
                        }`}
                        style={{ animationDelay: `${index * 45}ms` }}
                      >
                        <span
                          className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
                            BADGE_STYLES[index % BADGE_STYLES.length]
                          }`}
                        >
                          {index + 1}
                        </span>
                        <p className="pt-1 text-base leading-6 text-neutral-800">{item}</p>
                      </article>
                    ))}
                  </div>
                ) : (
                  <div className="px-1.5 py-6 text-center">
                    <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-neutral-100 text-neutral-500">
                      <svg viewBox="0 0 24 24" className="h-8 w-8" aria-hidden="true">
                        <path
                          d="M7.5 4.5h9a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2h-9a2 2 0 0 1-2-2v-11a2 2 0 0 1 2-2z"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.8"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                        <path d="M9 9.5h6M9 13h6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                      </svg>
                    </div>
                    <p className="text-base font-semibold text-neutral-800">No entry yet</p>
                    <p className="mt-1 text-sm text-neutral-600">
                      {entryExists
                        ? 'No gratitude items in this entry yet. Tap edit whenever you want to add some.'
                        : "Nothing logged for this day yet. You can still add a little gratitude note if you'd like."}
                    </p>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="rounded-2xl bg-white p-2.5 shadow-sm ring-1 ring-neutral-200">
                {draftRows.map((value, index) => (
                  <div
                    key={`draft-item-${index}`}
                    className={`fade-up-in rounded-xl px-1.5 py-2 transition-colors focus-within:bg-neutral-50 ${
                      index > 0 ? 'border-t border-neutral-100' : ''
                    } ${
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
                      <div className="w-full">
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
                          className="w-full resize-none rounded-xl border-0 bg-transparent px-2 py-1 text-base leading-5 text-neutral-900 outline-none placeholder:text-neutral-400 focus:ring-0"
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

            </div>
          )}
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

      {activeToast && activeToastKey && dismissedToastKey !== activeToastKey ? (
        <Toast
          message={activeToast.message}
          variant={activeToast.variant}
          onDismiss={() => {
            setDismissedToastKey(activeToastKey)
          }}
        />
      ) : null}
    </div>
  )
}
