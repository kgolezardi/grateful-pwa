# Phase 5: Partner Matching + Couple Mode Journal — Implementation Plan

## Summary

Phase 5 implements the partner lifecycle end-to-end:

1. Outgoing request flow (send, waiting hourglass, withdraw)
2. Incoming request flow (bell, accept, reject, reject all)
3. Manual email match from receiver/settings context
4. Database invariants to avoid conflicting states (e.g. bell + hourglass)
5. Couple mode journal section that shows partner entries in both read and edit modes
6. Realtime refresh for partner state changes

## Scope

### In Scope

1. `partner_connections` lifecycle hardening (`pending`, `accepted`, `declined`, `withdrawn`)
2. One-open-outgoing-request constraint per requester
3. Auto-rejection of incoming requests for users who already have outgoing/accepted state
4. Header indicators:
   - hourglass for outgoing waiting
   - bell for incoming requests
5. Outgoing waiting sheet and incoming requests sheet
6. Settings partner management section
7. Couple mode partner entry panel in journal
8. Server actions for all partner operations
9. Supabase Realtime subscriptions for UI state updates

### Out of Scope

1. Partner visibility enforcement in journal RLS (full semantics are finalized in Phase 6)
2. Offline sync
3. Push notifications

## Database Changes

Migration: `supabase/migrations/20260210103000_phase5_partner_matching.sql`

1. Add `withdrawn` to `connection_status` enum
2. Add columns to `partner_connections`:
   - `requester_email`
   - `declined_at`
   - `withdrawn_at`
3. Add unique partial index:
   - one open outgoing row per requester where status in `('pending','declined')`
4. Add trigger function `enforce_partner_connection_invariants()` to:
   - normalize emails
   - set `requester_email`
   - resolve `target_id` from email
   - reject self-match
   - auto-decline incoming when target already has accepted/open-outgoing state
   - set lifecycle timestamps (`declined_at`, `withdrawn_at`, `connected_at`)
   - auto-decline incoming addressed to users who become blocked for incoming actions
5. Replace partner connection RLS policies with JWT/email-safe variants (no direct `auth.users` access in policy clauses)

## App/API Changes

### New Types

1. `app/types/partner.ts`
   - partner mode/state payloads
   - incoming/outgoing request views
   - connection view
   - visibility preference type
   - partner entry payload

### New Server Actions

1. `app/actions/partner.ts`
   - `loadPartnerStateAction`
   - `createPartnerRequestAction`
   - `withdrawPartnerRequestAction`
   - `acceptPartnerRequestAction`
   - `declinePartnerRequestAction`
   - `declineAllPartnerRequestsAction`
   - `manualPartnerMatchAction`
   - `removePartnerConnectionAction`
   - `updateConnectionVisibilityAction`
   - `loadPartnerEntryForDateAction`

## UI Changes

### Header + Indicators

1. `app/components/app-header.tsx`
   - adds optional hourglass and bell icon buttons next to profile avatar

### Request Sheets

1. `app/components/outgoing-request-sheet.tsx`
   - playful waiting copy + withdraw action
2. `app/components/incoming-requests-sheet.tsx`
   - incoming list
   - accept/reject
   - reject all
   - manual email match
   - accept-time visibility selection

### Couple Mode Journal Surface

1. `app/components/partner-entry-panel.tsx`
   - partner avatar/name
   - partner items or empty state
2. `app/components/journal-editor.tsx`
   - partner state + entry loading
   - realtime refresh
   - hourglass/bell sheet integration
   - partner panel rendered in both read/edit contexts

### Settings Integration

1. `app/settings/partner-settings.tsx` (new)
   - connected state controls (visibility + remove)
   - outgoing wait state + withdraw
   - send request / manual match
   - incoming requests entrypoint
   - realtime updates
2. `app/settings/page.tsx`
   - loads partner state and renders `PartnerSettings`

### Journal Bootstrapping

1. `app/page.tsx`
   - loads initial partner state + partner entry and passes into `JournalEditor`

## UX Rules Implemented

1. If user has outgoing request (pending/declined-not-withdrawn), they see hourglass and waiting UX
2. If user has actionable incoming requests and no outgoing/accepted conflict, they see bell
3. Receiver can accept one request, reject one, reject all, or manual-match by email
4. Requester never gets explicit rejection signal in UI language
5. Couple mode always shows partner content area regardless of own edit/read mode

## Validation and Verification Plan

1. Lint: `npm run lint`
2. Types: `npx tsc --noEmit`
3. Build: `npm run build` (expected to fail in restricted env if Google Fonts cannot be fetched)

## Risks and Mitigations

1. Trigger complexity and race conditions
   - Mitigation: lifecycle checks are centralized in one DB trigger and backed by unique partial index
2. Realtime over-refreshing
   - Mitigation: subscriptions are table-scoped and only trigger partner-state refresh
3. Privacy leakage in requester UI
   - Mitigation: requester-facing copy remains waiting-oriented; no explicit declined surface

## Assumptions

1. “Open outgoing” includes `declined` until requester manually withdraws
2. Visibility defaults to `all` unless user explicitly picks `since_connection`
3. Connection removal is implemented as row deletion in this phase
