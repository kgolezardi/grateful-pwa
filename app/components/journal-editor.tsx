'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { DateCarousel } from '@/app/components/date-carousel'
import { loadJournalEntryAction, upsertJournalEntryAction } from '@/app/actions/journal'
import type { JournalEntryPayload } from '@/app/types/journal'

const MIN_ROWS = 3
const MAX_ROWS = 10
const MAX_ITEM_LENGTH = 200
const DEBOUNCE_MS = 700
const SWIPE_THRESHOLD_PX = 40

type SaveUiState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'saving' }
  | { status: 'saved'; savedAt: string }
  | { status: 'error'; message: string }

type JournalEditorProps = {
  displayName: string
  initialEntry: JournalEntryPayload
  todayIso: string
}

function buildRecentDates(todayIso: string, daysBack: number) {
  const base = new Date(`${todayIso}T00:00:00`)
  const dates: string[] = []

  for (let offset = daysBack; offset >= 0; offset -= 1) {
    const next = new Date(base)
    next.setDate(base.getDate() - offset)
    dates.push(next.toISOString().slice(0, 10))
  }

  return dates
}

function inputsFromItems(items: string[]) {
  const normalized = items.slice(0, MAX_ROWS)

  while (normalized.length < MIN_ROWS) {
    normalized.push('')
  }

  if (normalized.length < MAX_ROWS && normalized[normalized.length - 1]?.trim()) {
    normalized.push('')
  }

  return normalized
}

function normalizeForSave(inputs: string[]) {
  return inputs
    .map((item) => item.trim())
    .filter((item) => item.length > 0)
    .slice(0, MAX_ROWS)
}

function toCacheKey(items: string[]) {
  return JSON.stringify(items)
}

function formatSavedTime(savedAtIso: string) {
  const date = new Date(savedAtIso)

  return date.toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  })
}

export function JournalEditor({ displayName, initialEntry, todayIso }: JournalEditorProps) {
  const initialItems = useMemo(
    () => initialEntry.items.map((item) => item.text),
    [initialEntry.items]
  )

  const [selectedDate, setSelectedDate] = useState(initialEntry.entryDate)
  const [inputs, setInputs] = useState(() => inputsFromItems(initialItems))
  const [entryExists, setEntryExists] = useState(initialEntry.exists)
  const [saveUiState, setSaveUiState] = useState<SaveUiState>({ status: 'idle' })

  const dateOptions = useMemo(() => buildRecentDates(todayIso, 14), [todayIso])
  const canGoNext = selectedDate < todayIso

  const lastSavedCacheRef = useRef<Map<string, string>>(new Map())
  const saveSequenceRef = useRef(0)
  const activeSaveRef = useRef(0)
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const lastTouchXRef = useRef<number | null>(null)
  const selectedDateRef = useRef(selectedDate)
  const inputsRef = useRef(inputs)

  useEffect(() => {
    const normalizedInitial = normalizeForSave(initialItems)
    lastSavedCacheRef.current.set(initialEntry.entryDate, toCacheKey(normalizedInitial))
  }, [initialEntry.entryDate, initialItems])

  useEffect(() => {
    selectedDateRef.current = selectedDate
  }, [selectedDate])

  useEffect(() => {
    inputsRef.current = inputs
  }, [inputs])

  const saveNow = useCallback(async (targetDate: string, targetInputs: string[]) => {
    const normalized = normalizeForSave(targetInputs)
    const nextKey = toCacheKey(normalized)
    const previousKey = lastSavedCacheRef.current.get(targetDate)

    if (nextKey === previousKey) {
      return
    }

    saveSequenceRef.current += 1
    const requestId = saveSequenceRef.current
    activeSaveRef.current = requestId
    setSaveUiState({ status: 'saving' })

    const result = await upsertJournalEntryAction({
      entryDate: targetDate,
      items: normalized,
    })

    if (requestId !== activeSaveRef.current) {
      return
    }

    if (result.status === 'error') {
      if (targetDate !== selectedDateRef.current) {
        return
      }

      setSaveUiState({
        status: 'error',
        message: result.message,
      })
      return
    }

    lastSavedCacheRef.current.set(targetDate, nextKey)

    if (targetDate === selectedDateRef.current) {
      setEntryExists(normalized.length > 0)
      setSaveUiState({
        status: 'saved',
        savedAt: result.savedAt ?? new Date().toISOString(),
      })
    }
  }, [])

  const flushPendingSave = useCallback(() => {
    if (!debounceTimerRef.current) {
      return
    }

    clearTimeout(debounceTimerRef.current)
    debounceTimerRef.current = null
    void saveNow(selectedDateRef.current, inputsRef.current)
  }, [saveNow])

  useEffect(() => {
    if (selectedDate > todayIso) {
      return
    }

    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current)
    }

    debounceTimerRef.current = setTimeout(() => {
      debounceTimerRef.current = null
      void saveNow(selectedDate, inputs)
    }, DEBOUNCE_MS)

    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current)
      }
    }
  }, [inputs, saveNow, selectedDate, todayIso])

  useEffect(() => {
    return () => {
      flushPendingSave()
    }
  }, [flushPendingSave])

  const loadDate = useCallback(
    async (dateIso: string) => {
      if (dateIso > todayIso || dateIso === selectedDateRef.current) {
        return
      }

      flushPendingSave()
      selectedDateRef.current = dateIso
      setSelectedDate(dateIso)
      setSaveUiState({ status: 'loading' })

      try {
        const entry = await loadJournalEntryAction(dateIso)
        const itemTexts = entry.items.map((item) => item.text)
        const normalized = normalizeForSave(itemTexts)
        lastSavedCacheRef.current.set(dateIso, toCacheKey(normalized))

        setInputs(inputsFromItems(itemTexts))
        setEntryExists(entry.exists)
        setSaveUiState({ status: 'idle' })
      } catch (error) {
        setInputs(inputsFromItems([]))
        setEntryExists(false)
        setSaveUiState({
          status: 'error',
          message: error instanceof Error ? error.message : 'Could not load this day.',
        })
      }
    },
    [flushPendingSave, todayIso]
  )

  function goPreviousDay() {
    const index = dateOptions.indexOf(selectedDate)
    if (index <= 0) {
      return
    }
    void loadDate(dateOptions[index - 1])
  }

  function goNextDay() {
    if (!canGoNext) {
      return
    }

    const index = dateOptions.indexOf(selectedDate)
    if (index < 0 || index >= dateOptions.length - 1) {
      return
    }
    void loadDate(dateOptions[index + 1])
  }

  function handleInputChange(index: number, value: string) {
    setInputs((prev) => {
      const next = [...prev]
      next[index] = value.slice(0, MAX_ITEM_LENGTH)
      return inputsFromItems(next)
    })
  }

  function handleTouchStart(event: React.TouchEvent<HTMLDivElement>) {
    lastTouchXRef.current = event.changedTouches[0]?.clientX ?? null
  }

  function handleTouchEnd(event: React.TouchEvent<HTMLDivElement>) {
    if (lastTouchXRef.current === null) {
      return
    }

    const touchX = event.changedTouches[0]?.clientX ?? lastTouchXRef.current
    const delta = touchX - lastTouchXRef.current
    lastTouchXRef.current = null

    if (Math.abs(delta) < SWIPE_THRESHOLD_PX) {
      return
    }

    if (delta < 0) {
      goPreviousDay()
      return
    }

    goNextDay()
  }

  const showEmptyState = !entryExists && normalizeForSave(inputs).length === 0

  return (
    <main className="flex flex-1 items-center justify-center p-6">
      <div className="w-full max-w-md space-y-4 rounded-xl bg-white p-6 shadow-md">
        <header className="space-y-2">
          <h1 className="text-2xl font-bold text-neutral-900">
            {displayName ? `${displayName},` : ''} What are three things about today you&apos;re grateful for?
          </h1>
          <p className="text-sm text-neutral-600">
            Add as many as you want. Your notes save automatically.
          </p>
        </header>

        <DateCarousel
          dates={dateOptions}
          selectedDate={selectedDate}
          todayIso={todayIso}
          canGoNext={canGoNext}
          onSelectDate={(dateIso) => {
            void loadDate(dateIso)
          }}
          onGoPrevious={goPreviousDay}
          onGoNext={goNextDay}
        />

        <div
          className="space-y-3"
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          {inputs.map((value, index) => (
            <div key={`item-${index}`} className="space-y-1">
              <label htmlFor={`gratitude-${index}`} className="text-sm font-medium text-neutral-700">
                Gratitude {index + 1}
              </label>
              <textarea
                id={`gratitude-${index}`}
                value={value}
                onChange={(event) => handleInputChange(index, event.target.value)}
                onBlur={flushPendingSave}
                rows={2}
                className="w-full resize-none rounded-lg border border-neutral-300 bg-white px-4 py-3 text-neutral-900 outline-none transition-all duration-150 focus:border-primary-500 focus:ring-4 focus:ring-primary-100"
                placeholder="A tiny bright spot from today..."
              />
            </div>
          ))}
        </div>

        {showEmptyState && (
          <p className="rounded-lg bg-neutral-50 px-3 py-2 text-sm text-neutral-600 ring-1 ring-neutral-200">
            No entry yet for this day. Start with one small moment and keep going.
          </p>
        )}

        <div className="flex items-center justify-between gap-2 border-t border-neutral-100 pt-3">
          <p className="text-xs text-neutral-500">Swipe the inputs area to move between days.</p>
          <div className="text-xs font-medium">
            {saveUiState.status === 'loading' && <span className="text-neutral-600">Loading...</span>}
            {saveUiState.status === 'saving' && <span className="text-neutral-700">Saving...</span>}
            {saveUiState.status === 'saved' && (
              <span className="text-primary-700">Saved at {formatSavedTime(saveUiState.savedAt)}</span>
            )}
            {saveUiState.status === 'error' && (
              <button
                type="button"
                onClick={() => {
                  void saveNow(selectedDate, inputs)
                }}
                className="rounded bg-red-50 px-2 py-1 text-red-700 ring-1 ring-red-200 hover:bg-red-100"
              >
                Couldn&apos;t save. Retry
              </button>
            )}
          </div>
        </div>
      </div>
    </main>
  )
}
