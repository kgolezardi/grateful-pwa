import type { JournalItem } from '@/app/types/journal'

export type VisibilityPreference = 'all' | 'since_connection'

export type PartnerMode = 'individual' | 'couple'

export type OutgoingRequestView = {
  id: string
  targetEmail: string
  requesterVisibility: VisibilityPreference
  status: 'pending' | 'declined'
  createdAt: string
}

export type IncomingRequestView = {
  id: string
  requesterId: string
  requesterEmail: string
  requesterName: string
  requesterAvatarUrl: string | null
  createdAt: string
}

export type PartnerConnectionView = {
  id: string
  connectedAt: string
  partnerId: string
  partnerEmail: string
  partnerName: string
  partnerAvatarUrl: string | null
  myVisibilityForPartner: VisibilityPreference
  partnerVisibilityForMe: VisibilityPreference
}

export type PartnerStatePayload = {
  mode: PartnerMode
  outgoingRequest: OutgoingRequestView | null
  incomingRequests: IncomingRequestView[]
  connection: PartnerConnectionView | null
  matchAcknowledgmentPending: boolean
  matchConnectionId: string | null
  showOutgoingRequestNotification: boolean
  showIncomingRequestsNotification: boolean
}

export type PartnerActionResult = {
  status: 'success' | 'error'
  message: string
}

export type PartnerEntryPayload = {
  entryDate: string
  exists: boolean
  items: JournalItem[]
}
