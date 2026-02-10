# Phase 7: Polish, Animations & PWA Hardening — Implementation Plan

## Summary

Phase 7 finalizes the app’s iPhone-native feel and reliability while preserving all Phase 1–6 behavior contracts.

1. Harden PWA offline behavior with versioned app-shell caching.
2. Add clear offline UX states for journal and partner surfaces.
3. Polish transitions and motion across key journeys.
4. Refine mobile ergonomics (safe area, keyboard handling, touch feedback).
5. Complete end-to-end iPhone Add-to-Home-Screen QA.

## Scope

### In Scope

1. Service worker caching strategy and lifecycle hardening.
2. Offline-aware UI indicators and non-destructive fallback behavior.
3. Motion polish on login/onboarding/journal and date transitions.
4. iPhone UX refinements for keyboard and safe-area ergonomics.
5. QA checklist and verification docs for PWA and mobile experience.

### Out of Scope

1. New core product features (streaks, push notifications, AI recap, reactions).
2. Changes to partner lifecycle business logic.
3. Reintroduction of client realtime subscriptions for journal/partner surfaces.
4. Database schema changes unless strictly required by a discovered bug.

## Behavior Requirements

1. App remains usable offline for cached shell routes.
2. Journal save is disabled while offline with explicit, friendly messaging.
3. Partner panel behavior remains consistent with Phase 6 placement rules.
4. Polling remains the live-refresh strategy (10s, visible tab).
5. Reduced-motion users receive non-animated equivalents for all new motion.

## App/API Changes

1. `app/components/service-worker-registrar.tsx`
   - handle update lifecycle events and SW messaging
2. `public/sw.js`
   - implement versioned caches + route-aware fetch strategies
3. `app/components/app-header.tsx`
   - optional network status indicator
4. `app/components/journal-editor.tsx`
   - offline-aware save behavior and stale-data indicators
5. `app/components/offline-banner.tsx` (new)
   - global inline offline notice
6. `app/lib/network-status.ts` (new)
   - client-side online/offline state helper
7. `app/types/journal.ts`
   - optional stale/offline display metadata

## UI/UX Changes

1. Add subtle page-enter transitions for login, onboarding, and journal surfaces.
2. Add staged row/section entrance transitions for date changes.
3. Keep celebration/match overlays and extend motion consistency.
4. Add tactile touch feedback states to primary interactive controls.
5. Preserve existing safe-area behavior and improve keyboard visibility ergonomics.

## PWA Hardening Details

1. Cache model
   - app shell precache for essential routes/assets
   - cache-first for static assets
   - network-first for document navigations
   - network-only for Supabase/API writes
2. Lifecycle
   - cache version constant
   - stale cache cleanup on activate
   - controlled update messaging to client
3. Fallbacks
   - offline banner and stale-data context
   - no background write queue in this phase

## Validation and Verification Plan

1. Functional checks
   - offline launch from A2HS
   - offline banner visibility and reconnect clearing
   - disabled save while offline
   - preserved Phase 6 couple-mode behavior
2. Accessibility checks
   - reduced motion
   - color contrast for status indicators
3. Commands
   - `npm run lint`
   - `npx tsc --noEmit`
   - `npm run build` (record known `next/font` network limitation if encountered)
4. Device QA
   - physical iPhone Safari + standalone A2HS run-through

## Risks and Mitigations

1. stale cache confusion
   - show explicit offline + last synced messaging
2. update interruptions during editing
   - defer aggressive refresh and respect dirty draft guards
3. keyboard-induced layout shifts
   - bounded scroll-into-view behavior and manual device verification

## Assumptions

1. Polling remains the only live refresh mechanism for journal/partner surfaces.
2. Offline support in this phase is read-focused; queued offline writes are out of scope.
3. Existing icon assets are retained unless QA identifies quality/sizing gaps.
4. No schema migration is required for Phase 7.
