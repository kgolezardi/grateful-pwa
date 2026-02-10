'use server'

import { createClient } from '@/lib/supabase/server'
import type {
  IncomingRequestView,
  OutgoingRequestView,
  PartnerActionResult,
  PartnerConnectionView,
  PartnerEntryPayload,
  PartnerStatePayload,
  VisibilityPreference,
} from '@/app/types/partner'
import type { JournalItem } from '@/app/types/journal'

type PartnerConnectionRow = {
  id: string
  requester_id: string
  requester_email: string
  target_email: string
  target_id: string | null
  status: 'pending' | 'accepted' | 'declined' | 'withdrawn'
  requester_visibility: VisibilityPreference
  target_visibility: VisibilityPreference
  created_at: string
  connected_at: string | null
  requester_match_seen_at: string | null
  target_match_seen_at: string | null
}

type ProfileRow = {
  id: string
  display_name: string | null
  avatar_url: string | null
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

function normalizeEmail(value: string) {
  return value.trim().toLowerCase()
}

function toNameFromEmail(email: string) {
  const local = email.split('@')[0] ?? 'Partner'
  return local
    .split(/[._-]/g)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')
}

function parseVisibility(value: string): VisibilityPreference | null {
  if (value === 'all' || value === 'since_connection') {
    return value
  }

  return null
}

function mapPartnerErrorMessage(raw: string) {
  const normalized = raw.toLowerCase()

  if (normalized.includes('duplicate key value') || normalized.includes('one_open_outgoing')) {
    return 'You already have a partner request in progress. You can withdraw it first if needed.'
  }

  if (normalized.includes('yourself')) {
    return 'That email is yours. Try your partner\'s email instead.'
  }

  if (normalized.includes('active partner connection')) {
    return 'This match cannot be completed because one account already has an active connection.'
  }

  return 'Could not update partner status. Please try again.'
}

type CreateOrMatchResult =
  | { status: 'matched'; connectionId: string; partnerEmail: string; partnerName: string }
  | { status: 'pending'; partnerEmail: string; partnerName: string }
  | { status: 'error'; message: string }

async function getUserContext() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user?.id || !user.email) {
    return { supabase, user: null, email: '' }
  }

  return { supabase, user, email: normalizeEmail(user.email) }
}

async function loadAcceptedConnection(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string
): Promise<PartnerConnectionRow | null> {
  const { data } = await supabase
    .from('partner_connections')
    .select(
      'id, requester_id, requester_email, target_email, target_id, status, requester_visibility, target_visibility, created_at, connected_at, requester_match_seen_at, target_match_seen_at'
    )
    .eq('status', 'accepted')
    .or(`requester_id.eq.${userId},target_id.eq.${userId}`)
    .order('connected_at', { ascending: false })
    .limit(1)

  if (!data || data.length === 0) {
    return null
  }

  return data[0] as PartnerConnectionRow
}

async function createOrMatchPartnerConnectionInternal(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
  userEmail: string,
  partnerEmail: string,
  requesterVisibility: VisibilityPreference
): Promise<CreateOrMatchResult> {
  const normalizedPartnerEmail = normalizeEmail(partnerEmail)

  if (!normalizedPartnerEmail || !normalizedPartnerEmail.includes('@')) {
    return {
      status: 'error',
      message: 'Please enter a valid partner email.',
    }
  }

  if (normalizedPartnerEmail === userEmail) {
    return {
      status: 'error',
      message: "That email is yours. Try your partner's email instead.",
    }
  }

  const accepted = await loadAcceptedConnection(supabase, userId)
  if (accepted) {
    return {
      status: 'error',
      message: 'You are already connected with a partner.',
    }
  }

  const openOutgoing = await loadOutgoingRequest(supabase, userId)
  if (openOutgoing) {
    return {
      status: 'error',
      message: 'You already have a request in progress. Withdraw it first if needed.',
    }
  }

  const { data: reciprocal } = await supabase
    .from('partner_connections')
    .select('id')
    .in('status', ['pending', 'declined'])
    .eq('requester_email', normalizedPartnerEmail)
    .eq('target_email', userEmail)
    .limit(1)
    .maybeSingle<{ id: string }>()

  if (reciprocal) {
    const { error: acceptError } = await supabase
      .from('partner_connections')
      .update({
        status: 'accepted',
        target_id: userId,
        target_visibility: requesterVisibility,
        requester_match_seen_at: null,
        target_match_seen_at: null,
      })
      .eq('id', reciprocal.id)
      .in('status', ['pending', 'declined'])

    if (acceptError) {
      return {
        status: 'error',
        message: mapPartnerErrorMessage(acceptError.message),
      }
    }

    return {
      status: 'matched',
      connectionId: reciprocal.id,
      partnerEmail: normalizedPartnerEmail,
      partnerName: toNameFromEmail(normalizedPartnerEmail),
    }
  }

  const { error } = await supabase.from('partner_connections').insert({
    requester_id: userId,
    target_email: normalizedPartnerEmail,
    requester_visibility: requesterVisibility,
    status: 'pending',
  })

  if (error) {
    return {
      status: 'error',
      message: mapPartnerErrorMessage(error.message),
    }
  }

  return {
    status: 'pending',
    partnerEmail: normalizedPartnerEmail,
    partnerName: toNameFromEmail(normalizedPartnerEmail),
  }
}

async function loadOutgoingRequest(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string
): Promise<OutgoingRequestView | null> {
  const { data } = await supabase
    .from('partner_connections')
    .select('id, target_email, requester_visibility, status, created_at')
    .eq('requester_id', userId)
    .in('status', ['pending', 'declined'])
    .order('created_at', { ascending: false })
    .limit(1)

  if (!data || data.length === 0) {
    return null
  }

  const row = data[0] as {
    id: string
    target_email: string
    requester_visibility: VisibilityPreference
    status: 'pending' | 'declined'
    created_at: string
  }

  return {
    id: row.id,
    targetEmail: row.target_email,
    requesterVisibility: row.requester_visibility,
    status: row.status,
    createdAt: row.created_at,
  }
}

async function loadIncomingRequests(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
  email: string
): Promise<IncomingRequestView[]> {
  const { data } = await supabase
    .from('partner_connections')
    .select('id, requester_id, requester_email, created_at')
    .eq('status', 'pending')
    .neq('requester_id', userId)
    .or(`target_id.eq.${userId},target_email.eq.${email}`)
    .order('created_at', { ascending: true })

  if (!data || data.length === 0) {
    return []
  }

  const rows = data as Array<{ id: string; requester_id: string; requester_email: string; created_at: string }>
  const requesterIds = Array.from(new Set(rows.map((row) => row.requester_id)))

  const { data: requesterProfiles } = await supabase
    .from('profiles')
    .select('id, display_name, avatar_url')
    .in('id', requesterIds)
    .returns<ProfileRow[]>()

  const profileById = new Map(
    (requesterProfiles ?? []).map((profile) => [profile.id, profile] as const)
  )

  return rows.map((row) => {
    const profile = profileById.get(row.requester_id)
    return {
      id: row.id,
      requesterId: row.requester_id,
      requesterEmail: row.requester_email,
      requesterName: profile?.display_name?.trim() || toNameFromEmail(row.requester_email),
      requesterAvatarUrl: profile?.avatar_url ?? null,
      createdAt: row.created_at,
    }
  })
}

async function loadPartnerProfile(
  supabase: Awaited<ReturnType<typeof createClient>>,
  partnerId: string
): Promise<ProfileRow | null> {
  const { data } = await supabase
    .from('profiles')
    .select('id, display_name, avatar_url')
    .eq('id', partnerId)
    .maybeSingle<ProfileRow>()

  return data ?? null
}

export async function loadPartnerStateAction(): Promise<PartnerStatePayload> {
  const { supabase, user, email } = await getUserContext()

  if (!user) {
    return {
      mode: 'individual',
      outgoingRequest: null,
      incomingRequests: [],
      connection: null,
      matchAcknowledgmentPending: false,
      matchConnectionId: null,
      showOutgoingRequestNotification: false,
      showIncomingRequestsNotification: false,
    }
  }

  const accepted = await loadAcceptedConnection(supabase, user.id)

  let connection: PartnerConnectionView | null = null

  if (accepted) {
    const isRequester = accepted.requester_id === user.id
    const partnerId = isRequester ? accepted.target_id : accepted.requester_id
    const partnerEmail = isRequester ? accepted.target_email : accepted.requester_email

    if (partnerId) {
      const partnerProfile = await loadPartnerProfile(supabase, partnerId)

      connection = {
        id: accepted.id,
        connectedAt: accepted.connected_at ?? accepted.created_at,
        partnerId,
        partnerEmail,
        partnerName:
          partnerProfile?.display_name?.trim() ||
          toNameFromEmail(partnerEmail),
        partnerAvatarUrl: partnerProfile?.avatar_url ?? null,
        myVisibilityForPartner: isRequester
          ? accepted.requester_visibility
          : accepted.target_visibility,
        partnerVisibilityForMe: isRequester
          ? accepted.target_visibility
          : accepted.requester_visibility,
      }
    }
  }

  const outgoingRequest = connection ? null : await loadOutgoingRequest(supabase, user.id)
  const incomingRequests =
    connection || outgoingRequest ? [] : await loadIncomingRequests(supabase, user.id, email)

  const matchAcknowledgmentPending = Boolean(
    accepted &&
      (accepted.requester_id === user.id
        ? !accepted.requester_match_seen_at
        : !accepted.target_match_seen_at)
  )

  return {
    mode: connection ? 'couple' : 'individual',
    outgoingRequest,
    incomingRequests,
    connection,
    matchAcknowledgmentPending,
    matchConnectionId: matchAcknowledgmentPending && accepted ? accepted.id : null,
    showOutgoingRequestNotification: Boolean(outgoingRequest),
    showIncomingRequestsNotification: !outgoingRequest && incomingRequests.length > 0,
  }
}

export async function withdrawPartnerRequestAction(formData: FormData): Promise<PartnerActionResult> {
  const { supabase, user } = await getUserContext()

  if (!user) {
    return { status: 'error', message: 'Please sign in again.' }
  }

  const connectionId = String(formData.get('connectionId') ?? '')

  if (!connectionId) {
    return { status: 'error', message: 'Missing request identifier.' }
  }

  const { error } = await supabase
    .from('partner_connections')
    .update({ status: 'withdrawn' })
    .eq('id', connectionId)
    .eq('requester_id', user.id)
    .in('status', ['pending', 'declined'])

  if (error) {
    return {
      status: 'error',
      message: mapPartnerErrorMessage(error.message),
    }
  }

  return {
    status: 'success',
    message: 'Request withdrawn. You can send a different one any time.',
  }
}

export async function acceptPartnerRequestAction(formData: FormData): Promise<PartnerActionResult> {
  const { supabase, user } = await getUserContext()

  if (!user) {
    return { status: 'error', message: 'Please sign in again.' }
  }

  const connectionId = String(formData.get('connectionId') ?? '')
  const targetVisibility = parseVisibility(String(formData.get('targetVisibility') ?? 'all'))

  if (!connectionId) {
    return { status: 'error', message: 'Missing request identifier.' }
  }

  if (!targetVisibility) {
    return { status: 'error', message: 'Please choose a valid visibility option.' }
  }

  const { data: connection } = await supabase
    .from('partner_connections')
    .select('id, target_email')
    .eq('id', connectionId)
    .eq('status', 'pending')
    .or(`target_id.eq.${user.id},target_email.eq.${normalizeEmail(user.email ?? '')}`)
    .maybeSingle<{ id: string; target_email: string }>()

  if (!connection) {
    return {
      status: 'error',
      message: 'That request is no longer available.',
    }
  }

  const { error } = await supabase
    .from('partner_connections')
    .update({
      status: 'accepted',
      target_id: user.id,
      target_visibility: targetVisibility,
      requester_match_seen_at: null,
      target_match_seen_at: null,
    })
    .eq('id', connectionId)
    .eq('status', 'pending')

  if (error) {
    return {
      status: 'error',
      message: mapPartnerErrorMessage(error.message),
    }
  }

  return {
    status: 'success',
    message: 'You are now connected. Sweet.',
  }
}

export async function declinePartnerRequestAction(formData: FormData): Promise<PartnerActionResult> {
  const { supabase, user } = await getUserContext()

  if (!user) {
    return { status: 'error', message: 'Please sign in again.' }
  }

  const connectionId = String(formData.get('connectionId') ?? '')

  if (!connectionId) {
    return { status: 'error', message: 'Missing request identifier.' }
  }

  const { error } = await supabase
    .from('partner_connections')
    .update({ status: 'declined' })
    .eq('id', connectionId)
    .eq('status', 'pending')
    .or(`target_id.eq.${user.id},target_email.eq.${normalizeEmail(user.email ?? '')}`)

  if (error) {
    return {
      status: 'error',
      message: mapPartnerErrorMessage(error.message),
    }
  }

  return {
    status: 'success',
    message: 'Request declined.',
  }
}

export async function createOrMatchPartnerConnectionAction(
  formData: FormData
): Promise<
  | { status: 'matched'; connectionId: string; partnerEmail: string; partnerName: string }
  | { status: 'pending'; partnerEmail: string; partnerName: string }
  | { status: 'error'; message: string }
> {
  const { supabase, user, email } = await getUserContext()

  if (!user) {
    return { status: 'error', message: 'Please sign in again.' }
  }

  const partnerEmail = String(formData.get('partnerEmail') ?? '')
  const requesterVisibility = parseVisibility(String(formData.get('requesterVisibility') ?? 'all'))

  if (!requesterVisibility) {
    return {
      status: 'error',
      message: 'Please choose a valid visibility option.',
    }
  }

  return createOrMatchPartnerConnectionInternal(
    supabase,
    user.id,
    email,
    partnerEmail,
    requesterVisibility
  )
}

export async function acknowledgeMatchAction(formData: FormData): Promise<PartnerActionResult> {
  const { supabase, user } = await getUserContext()

  if (!user) {
    return { status: 'error', message: 'Please sign in again.' }
  }

  const connectionId = String(formData.get('connectionId') ?? '')
  if (!connectionId) {
    return { status: 'error', message: 'Missing connection identifier.' }
  }

  const { data: connection } = await supabase
    .from('partner_connections')
    .select('id, requester_id')
    .eq('id', connectionId)
    .eq('status', 'accepted')
    .or(`requester_id.eq.${user.id},target_id.eq.${user.id}`)
    .maybeSingle<{ id: string; requester_id: string }>()

  if (!connection) {
    return { status: 'error', message: 'Connection not found.' }
  }

  const payload =
    connection.requester_id === user.id
      ? { requester_match_seen_at: new Date().toISOString() }
      : { target_match_seen_at: new Date().toISOString() }

  const { error } = await supabase.from('partner_connections').update(payload).eq('id', connectionId)

  if (error) {
    return {
      status: 'error',
      message: mapPartnerErrorMessage(error.message),
    }
  }

  return {
    status: 'success',
    message: 'Match celebration acknowledged.',
  }
}

export async function removePartnerConnectionAction(formData: FormData): Promise<PartnerActionResult> {
  const { supabase, user } = await getUserContext()

  if (!user) {
    return { status: 'error', message: 'Please sign in again.' }
  }

  const connectionId = String(formData.get('connectionId') ?? '')

  if (!connectionId) {
    return { status: 'error', message: 'Missing connection identifier.' }
  }

  const { error } = await supabase
    .from('partner_connections')
    .delete()
    .eq('id', connectionId)
    .or(`requester_id.eq.${user.id},target_id.eq.${user.id}`)

  if (error) {
    return {
      status: 'error',
      message: mapPartnerErrorMessage(error.message),
    }
  }

  return {
    status: 'success',
    message: 'Connection removed.',
  }
}

export async function updateConnectionVisibilityAction(formData: FormData): Promise<PartnerActionResult> {
  const { supabase, user } = await getUserContext()

  if (!user) {
    return { status: 'error', message: 'Please sign in again.' }
  }

  const connectionId = String(formData.get('connectionId') ?? '')
  const myVisibilityForPartner = parseVisibility(String(formData.get('myVisibilityForPartner') ?? 'all'))

  if (!connectionId || !myVisibilityForPartner) {
    return {
      status: 'error',
      message: 'Please select a valid visibility setting.',
    }
  }

  const { data: connection } = await supabase
    .from('partner_connections')
    .select('id, requester_id, status')
    .eq('id', connectionId)
    .eq('status', 'accepted')
    .or(`requester_id.eq.${user.id},target_id.eq.${user.id}`)
    .maybeSingle<{ id: string; requester_id: string; status: 'accepted' }>()

  if (!connection) {
    return {
      status: 'error',
      message: 'Connection not found.',
    }
  }

  const payload =
    connection.requester_id === user.id
      ? { requester_visibility: myVisibilityForPartner }
      : { target_visibility: myVisibilityForPartner }

  const { error } = await supabase
    .from('partner_connections')
    .update(payload)
    .eq('id', connectionId)

  if (error) {
    return {
      status: 'error',
      message: mapPartnerErrorMessage(error.message),
    }
  }

  return {
    status: 'success',
    message: 'Visibility updated.',
  }
}

export async function loadPartnerEntryForDateAction(dateIso: string): Promise<PartnerEntryPayload | null> {
  const { supabase, user } = await getUserContext()

  if (!user) {
    return null
  }

  const accepted = await loadAcceptedConnection(supabase, user.id)
  if (!accepted) {
    return null
  }

  const partnerId = accepted.requester_id === user.id ? accepted.target_id : accepted.requester_id

  if (!partnerId) {
    return null
  }

  const { data } = await supabase
    .from('journal_entries')
    .select('items')
    .eq('user_id', partnerId)
    .eq('entry_date', dateIso)
    .maybeSingle<JournalEntryRow>()

  return {
    entryDate: dateIso,
    exists: Boolean(data),
    items: parseItems(data?.items),
  }
}
