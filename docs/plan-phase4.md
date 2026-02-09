# Phase 4: Core Journal + Proxy Hardening — Implementation Plan

## Summary

Phase 4 delivers the main journaling experience at `/` for onboarded users. The page now supports daily gratitude entry with dynamic input expansion, date-based navigation, and debounced auto-save to `journal_entries`.

This phase also hardens proxy behavior so public PWA/static assets are not redirected by auth/onboarding guards.

## Scope

1. Replace authenticated placeholder home with journal UI at `/`
2. Add date navigation for the last 14 days plus today
3. Add dynamic gratitude inputs (3 default, expands as needed)
4. Add debounced auto-save with clear save status feedback
5. Add server actions for loading and upserting journal entries
6. Keep existing auth + onboarding redirect behavior unchanged
7. Harden proxy matcher and server-side proxy handling for public asset passthrough

## Out of Scope

1. Partner matching and partner entry visibility (Phases 5–6)
2. Realtime updates
3. Offline sync/caching hardening (Phase 7)

## Planned File Changes

1. `app/page.tsx` — Replace placeholder content with journal entry page and initial data preload
2. `app/components/journal-editor.tsx` — New client-side journal editor with autosave and swipe navigation
3. `app/components/date-carousel.tsx` — New horizontal date selector with previous/next controls
4. `app/actions/journal.ts` — New server actions for load/upsert journal data
5. `app/types/journal.ts` — Shared journal payload and action result types
6. `lib/supabase/proxy.ts` — Defensive passthrough for known public assets
7. `proxy.ts` — Expanded matcher exclusions for PWA/static assets
8. `docs/plan-phase4.md` — Phase 4 implementation plan
9. `docs/PHASE4-COMPLETE.md` — Phase 4 completion status

## Implementation Details

### 1. Journal Route at `/`

1. Keep `/` protected as authenticated + onboarded route
2. Server-load profile and today's journal entry data
3. Render journal UI with mobile-first card layout
4. Keep settings and sign-out actions accessible from `/`

### 2. Journal Data Model Usage

1. Persist to `journal_entries` with `onConflict: 'user_id,entry_date'`
2. Save items as ordered JSON objects:
   - `[{ text: string, position: number }, ...]`
3. Normalize on save:
   - trim values
   - drop empty values
   - cap to 10 items
   - reindex positions from 0
4. Use `YYYY-MM-DD` date strings for load/save

### 3. Journal UI and Inputs

1. Prompt: “What are three things about today you're grateful for?”
2. Inputs behavior:
   - minimum of 3 rows
   - append a new row when the last row is filled
   - max of 10 rows
3. Empty state for no saved data on selected day
4. Past dates remain editable
5. Future dates are blocked by both UI navigation and server validation

### 4. Date Navigation

1. Date strip includes last 14 days + today (15 pills)
2. Active date highlighted
3. Prev/Next day controls
4. Swipe on editor area:
   - swipe left -> previous day
   - swipe right -> next day (if not future)
5. Date change loads selected day entry and resets UI state appropriately

### 5. Auto-save Behavior

1. Debounced save interval: 700ms
2. Save only when normalized payload differs from last saved snapshot
3. Race protection:
   - incrementing request sequence IDs
   - stale save responses ignored
4. Save status states:
   - `Loading...`
   - `Saving...`
   - `Saved at <time>`
   - `Couldn't save. Retry`
5. Pending debounce flushes on blur and date switch/unmount

### 6. Server Actions

1. `loadJournalEntryAction(dateIso)`:
   - validates date format
   - rejects future dates
   - checks auth user
   - loads row from `journal_entries`
   - returns normalized `JournalEntryPayload`
2. `upsertJournalEntryAction(input)`:
   - validates date and item constraints
   - rejects future dates
   - checks auth user
   - upserts normalized items into `journal_entries`
   - returns `UpsertJournalEntryResult` with save timestamp on success
3. Errors are mapped to user-friendly messages with optional dev detail suffixes

### 7. Proxy Updates

1. In `proxy.ts`, expand matcher exclusions to avoid guarding public assets:
   - `manifest.webmanifest`
   - `sw.js`
   - static/media/font extensions (`js`, `css`, `map`, `txt`, `xml`, `ico`, `woff`, `woff2`, `ttf`, `otf`, image types)
2. In `lib/supabase/proxy.ts`, add defensive early passthrough for known public asset paths/extensions
3. Keep auth/onboarding route logic unchanged for app pages

## Redirect Matrix

1. Unauthenticated `GET /` -> `/login`
2. Unauthenticated `GET /settings` -> `/login`
3. Authenticated + incomplete onboarding `GET /` -> `/onboarding`
4. Authenticated + complete onboarding `GET /` -> journal UI
5. Authenticated + complete onboarding `GET /onboarding` -> `/`
6. Public assets remain reachable without auth redirects:
   - `/manifest.webmanifest`
   - `/sw.js`
   - `/_next/static/*`
   - static extension assets

## Test Cases and Scenarios

1. Onboarded user lands on `/` and sees journal page
2. Selecting a prior date loads that date's entry
3. Typing updates auto-save after debounce and persists on refresh
4. Past date updates persist
5. Empty entry state works and persists as empty list
6. Rapid edits/date switches do not overwrite wrong date (stale-save protection)
7. Future day navigation is blocked
8. Signed-out user is redirected to `/login`
9. Incomplete onboarding user is redirected to `/onboarding`
10. `/manifest.webmanifest` and `/sw.js` are reachable without auth redirects
11. `npm run lint` passes
12. `npm run build` attempted (environment may block Google Fonts fetch)

## Risks and Mitigations

1. Risk: Auto-save race conditions
   - Mitigation: request sequencing and stale response ignore
2. Risk: Excessive write frequency
   - Mitigation: debounce and payload dedupe
3. Risk: Proxy catching public assets
   - Mitigation: matcher exclusions + defensive passthrough in proxy helper
4. Risk: Date boundary issues around midnight
   - Mitigation: strict `YYYY-MM-DD` handling and shared normalization

## Assumptions and Defaults

1. Existing `journal_entries` schema is sufficient; no migration needed
2. Journal remains at `/`
3. Past dates are editable
4. Future dates are blocked
5. Max visible item rows = 10
6. Debounce interval = 700ms
