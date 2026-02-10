# Phase 4: Core Journal + Proxy Hardening + iPhone UI Refactor — Implementation Plan

## Summary

Phase 4 now covers two layers:

1. Core journal behavior and persistence (`journal_entries`, date navigation, edit support)
2. iPhone-first UI refactor (sticky app chrome, avatar menu, explicit save, read/edit mode)

This update removes the heavy card-in-card shell and replaces it with full-page mobile flow, playful microcopy, and clearer interaction states.

## Scope / Out of Scope

### In Scope

1. Journal at `/` for onboarded users
2. Sticky header with app identity and profile menu
3. Date navigation in header (`< date >`)
4. Explicit save flow (no autosave)
5. Read/edit modes with unsaved-changes guard
6. Randomized placeholder pool for gratitude fields
7. Colorful numeric enumerators
8. Confetti on successful save for today
9. Outer page-card removal across `/`, `/login`, `/onboarding`, `/settings`
10. Proxy hardening for static/public assets

### Out of Scope

1. Partner workflows (Phase 5+)
2. Realtime collaboration
3. Offline sync hardening
4. New database migrations

## Planned File Changes

1. `app/components/app-header.tsx` (new)
2. `app/components/profile-menu.tsx` (new)
3. `app/components/unsaved-changes-sheet.tsx` (new)
4. `app/components/journal-editor.tsx` (rewritten)
5. `app/page.tsx` (use new journal/header model)
6. `app/settings/page.tsx` (sticky header + no outer card)
7. `app/login/page.tsx` (no outer card)
8. `app/onboarding/page.tsx` (no outer card)
9. `app/types/journal.ts` (added view/draft types)
10. `app/globals.css` (confetti animation + subtle background layering)
11. `lib/supabase/proxy.ts` (public asset passthrough)
12. `proxy.ts` (expanded matcher exclusions)
13. `docs/plan-phase4.md`
14. `docs/PHASE4-COMPLETE.md`

## Implementation Details

### 1. App Chrome

1. Add sticky header for authenticated surfaces
2. Keep header visually flat at top
3. Elevate header with border/shadow/blur after scroll
4. Integrate date controls in the same sticky region for journal page

### 2. Profile Menu

1. Avatar button opens floating menu
2. Menu actions:
   - Settings (gear icon)
   - Sign out (icon + action)
3. Accessible dismiss behavior:
   - outside click
   - Escape key

### 3. Journal Interaction Model

1. Mode initialization:
   - today + no entry => `edit`
   - otherwise => `read`
2. Read mode:
   - styled item rows
   - clear empty state
   - explicit `Edit` button
3. Edit mode:
   - dynamic rows (3 min, 10 max)
   - `Cancel` + `Save` actions
   - no background autosave

### 4. Save and Dirty State

1. Save only on explicit tap
2. Track dirty state by comparing normalized draft vs loaded snapshot
3. Save feedback states:
   - idle
   - saving
   - saved
   - error
4. On save success:
   - update loaded snapshot
   - mark entry as existing
   - return to read mode

### 5. Unsaved Change Guard

Prompt appears when dirty edits exist and user attempts:

1. Date navigation
2. Leaving edit mode
3. Opening Settings from profile menu

Choices:

1. Keep editing
2. Discard changes

### 6. Prompt Placeholders and Enumerators

1. Placeholder list comes from curated playful examples
2. Placeholders are shuffled per edit session, then stay stable during that session
3. Rows use colorful numbered badges (instead of mechanical text labels)

### 7. Completion Animation

1. Confetti burst shown when:
   - selected date is today
   - save succeeds
   - at least one item exists
2. Reduced-motion users skip confetti

### 8. Proxy Updates

1. Keep auth/onboarding logic unchanged
2. Bypass auth redirects for public assets and PWA files

## Redirect Matrix

1. Unauthenticated `/` -> `/login`
2. Authenticated incomplete onboarding `/` -> `/onboarding`
3. Authenticated complete onboarding `/` -> journal page
4. Authenticated `/onboarding` after completion -> `/`
5. Public files bypass redirect checks:
   - `/manifest.webmanifest`
   - `/sw.js`
   - static/font/media assets

## Test Cases and Scenarios

1. Journal renders with sticky app bar and avatar menu
2. Header transitions from flat to elevated on scroll
3. Date nav works: previous/next with today guard
4. Today/no-entry starts in edit mode
5. Existing entries open in read mode
6. Edit mode supports dynamic rows up to 10
7. Save only occurs on explicit Save tap
8. Save success persists after reload
9. Unsaved changes prompt appears on date/menu/cancel exits
10. Placeholders are shuffled but stable while editing
11. Colorful numeric badges render in read and edit views
12. Confetti appears for successful today-save
13. `npm run lint` passes
14. `npx tsc --noEmit` passes
15. `npm run build` attempted (font fetch limitation may remain in restricted env)

## Risks and Mitigations

1. Sticky/menu complexity can cause state edge cases
   - Mitigation: isolate header, menu, and confirm sheet into focused components
2. Unsaved-guard friction
   - Mitigation: short copy with clear discard/continue choices
3. Animated celebration impacting accessibility
   - Mitigation: respect reduced-motion preference
4. Random placeholder instability
   - Mitigation: shuffle once per edit session, not per keystroke

## Assumptions and Defaults

1. No new DB migration required
2. Journal persistence API remains server actions in `app/actions/journal.ts`
3. Save success exits edit mode back to read mode
4. Date window remains last 14 days + today
5. Authenticated sticky header used on `/` and `/settings`
