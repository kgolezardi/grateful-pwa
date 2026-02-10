export type JournalItem = {
  text: string
  position: number
}

export type JournalViewMode = 'read' | 'edit'

export type JournalDraftState = {
  entryDate: string
  loadedItems: string[]
  draftItems: string[]
  isDirty: boolean
}

export type JournalEntryPayload = {
  entryDate: string
  items: JournalItem[]
  exists: boolean
}

export type UpsertJournalEntryInput = {
  entryDate: string
  items: string[]
}

export type UpsertJournalEntryResult = {
  status: 'success' | 'error'
  message: string
  savedAt?: string
}
