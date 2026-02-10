# Phase 6: Partner Entries & Visibility — Implementation Plan

## Summary

Phase 6 finalizes couple-mode journal behavior so partner entries feel native to the main journaling flow and load in sync with the user's own entries.

1. Keep partner entries visible under the user's entries in both read and edit modes.
2. Show couple-mode title as `"{currentUser} & {partner}"` (me first).
3. Make partner item numbering colorful and playful.
4. Load user and partner entries at the same time on initial load and date changes.
5. Validate and document visibility semantics for `all` vs `since_connection`.

## Scope

### In Scope

1. Couple-mode header title rendering (`Me & Partner`) only when accepted connection exists.
2. Partner panel rendering under journal content in both read and edit states.
3. Colorful rotating badge styles for partner entry enumeration.
4. Concurrent loading path for user entry + partner state + partner entry on initial load and date switch.
5. Partial failure handling that surfaces inline, section-specific errors.
6. Phase 6 documentation updates and verification checklist.

### Out of Scope

1. New partner lifecycle states or connection workflow changes.
2. Offline caching or background sync improvements.
3. New database tables or enum/state expansion unrelated to visibility semantics.
4. Phase 7 animation/PWA hardening tasks.

## Behavior Requirements

1. Partner panel is rendered below the user's journal section regardless of edit or read mode.
2. In couple mode, app title must read `"{me} & {partner}"`.
3. Partner entry numbering uses rotating colorful badge styles.
4. User and partner data requests must begin together on initial page load and date changes.

### Acceptance Criteria

1. On date switch, both entry requests begin together.
2. If one side fails, render the successful side and show inline error for the failed side.
3. Couple title appears only when accepted connection exists.

## Data and RLS Semantics

1. Keep existing `journal_entries` RLS policies for partner visibility with two rules:
   - accepted + `all`: partner can read all historical entries.
   - accepted + `since_connection`: partner can read only `entry_date >= connected_at::date`.
2. Confirm denied access for `pending`, `declined`, and `withdrawn` partner connection rows.
3. Confirm boundary behavior where entry date equals `connected_at::date` is included for `since_connection`.
4. No new schema migration unless validation reveals policy mismatch.

## App/API Changes

1. `app/components/app-header.tsx`
   - Add `journalTitle?: string` prop.
   - Render `journalTitle` when provided, otherwise keep current single-user fallback.
2. `app/components/partner-entry-panel.tsx`
   - Add `isLoading?: boolean` and `errorMessage?: string | null` props.
   - Support loading placeholder, inline error, and normal entry/empty states.
3. `app/components/journal-editor.tsx`
   - Add states:
     - `partnerEntryLoading: boolean`
     - `partnerEntryError: string | null`
     - `journalEntryError: string | null`
   - Derive title for couple mode:
     - `journalTitle = couple ? `${displayName} & ${partnerName}` : undefined`
4. `app/page.tsx`
   - Fetch initial user entry, partner state, and partner entry concurrently via `Promise.all`.

## UI Changes

1. Header title
   - Couple mode: `Me & Partner`.
   - Individual mode: unchanged existing title behavior.
2. Partner entry panel
   - Keep placement below user journal content.
   - Add loading skeleton rows during couple-mode fetches.
   - Add inline partner error card on partner-side fetch failure.
   - Apply colorful rotating badge styles to partner item numbering.
3. Journal section
   - Add inline user-side date-load error card (`journalEntryError`) without blocking partner panel rendering.

## Loading and Error Strategy

1. Initial load
   - Use `Promise.all` in server component (`app/page.tsx`) so all three requests start together.
2. Date changes
   - Use `Promise.allSettled` in client (`journal-editor.tsx`) for:
     - `loadJournalEntryAction(dateIso)`
     - `loadPartnerStateAction()`
     - `loadPartnerEntryForDateAction(dateIso)`
3. Partial success behavior
   - User fails + partner succeeds: show user inline error; partner section still updates.
   - Partner fails + user succeeds: show partner inline error; user section remains usable.
   - Both fail: show both inline errors, do not silently mask failures.
4. Error reset
   - Clear per-section error state on the next successful fetch for that section.

## Validation and Verification Plan

1. Functional scenarios
   - Individual mode title fallback and no partner panel.
   - Couple mode title format and reversion after disconnection.
   - Partner panel visibility in both read and edit modes.
   - Concurrent initial and date-switch loading.
   - Partial-failure combinations (user only, partner only, both).
   - Visibility enforcement for `all`, `since_connection`, and non-accepted states.
2. Regression checks
   - Unsaved changes guard still works.
   - Save/edit flow remains unchanged.
   - Realtime partner-state refresh remains date-aware.
3. Commands
   - `npm run lint`
   - `npx tsc --noEmit`
   - `npm run build` (may fail in restricted environments due to external font fetch).

## Risks and Mitigations

1. Risk: stale UI after partial failures.
   - Mitigation: explicit section-level error states and clearing only on section success.
2. Risk: race conditions on rapid date navigation.
   - Mitigation: keep request-id guard and ignore late responses.
3. Risk: title mismatch during live partner-state changes.
   - Mitigation: derive title directly from latest `partnerState`.
4. Risk: RLS edge-case regressions around date boundary.
   - Mitigation: include explicit boundary scenario in Phase 6 validation matrix.

## Assumptions

1. Couple title order is always me-first (`"{currentUser} & {partner}"`).
2. Partial render with inline errors is preferred over all-or-nothing loading.
3. Partner display name source remains current profile/connection fallback logic.
4. No schema migration is needed unless RLS validation reveals a concrete mismatch.
