# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**Grateful** is a mobile-first Progressive Web App (PWA) for daily gratitude journaling, designed for individuals or couples. Users answer the daily prompt "What are three things about today you're grateful for?" and can optionally connect with a partner to view each other's entries.

**Current Status:** Phase 7 complete (polish, animations, and PWA hardening). Phase 1-7 are complete. See `docs/plan-phase7.md` and `docs/PHASE7-COMPLETE.md` for details.

## Development Commands

```bash
# Start development server (Turbopack)
npm run dev

# Production build
npm run build

# Start production server
npm start

# Lint with ESLint
npm run lint

# Database migrations (Supabase)
npm run db:link                    # Link to remote Supabase project (one-time)
npm run db:push                    # Push local migrations to remote database
npm run db:reset                   # Reset local database to match migrations
npm run db:migration:new <name>    # Create a new migration file
npm run db:migration:up            # Apply pending migrations locally
```

**CLI Note:** DB scripts use `npx supabase ...`. If `npx` prompts with
`Need to install the following packages: supabase@...`, this means Supabase CLI is not installed locally in `node_modules/.bin` and `npx` is fetching it on demand.

The dev server runs on `http://localhost:3000`.

## Tech Stack

- **Framework:** Next.js 16 (App Router, Turbopack)
- **UI:** React 19, Tailwind CSS 4, Inter font
- **Backend:** Supabase (PostgreSQL + Auth + Storage)
- **Language:** TypeScript
- **PWA:** Native Next.js support (manifest + hardened service worker caching + offline-aware UI)

## Architecture

### Supabase Client Pattern (Next.js 16)

This project uses `@supabase/ssr` with Next.js 16's async cookies API. There are **three** client creation patterns:

1. **Browser Client** (`lib/supabase/client.ts`) — Use in Client Components
   - `createBrowserClient()` from `@supabase/ssr`

2. **Server Client** (`lib/supabase/server.ts`) — Use in Server Components, Server Actions, Route Handlers
   - `createServerClient()` with async `cookies()` (Next.js 16 requirement)
   - Always `await cookies()` before using
   - Includes try/catch on `setAll()` because Server Components are read-only

3. **Proxy Client** (`lib/supabase/proxy.ts`) — Session refresh and route protection in `proxy.ts`
   - **Critical:** Always use `getUser()`, never `getSession()` on the server
   - `getUser()` revalidates the token with Supabase Auth; `getSession()` does not
   - Redirect logic currently implemented:
     - Unauthenticated users -> `/login` (except `/login` and `/auth`)
     - Authenticated users visiting `/login` -> `/`
     - Authenticated users with incomplete onboarding -> `/onboarding`
     - Authenticated users with complete onboarding visiting `/onboarding` -> `/`

### Next.js 16 Proxy (Not Middleware)

Next.js 16 replaces `middleware.ts` with `proxy.ts`:
- Runs on Node.js runtime (not Edge)
- Exports `proxy()` function (not `middleware()`)
- Currently enabled and calls `updateSession(request)`
- Matcher excludes static assets and image/file extensions
- Phase 4 hardening:
  - Explicitly excludes `manifest.webmanifest` and `sw.js`
  - Includes defensive passthrough in `lib/supabase/proxy.ts` for public/static asset requests

### Authentication (Phase 2)

- **Route:** `/login` (`app/login/page.tsx`)
- **Mode:** Email OTP, code-only flow
- **Server actions:**
  - `sendOtpAction` — sends OTP using Supabase Auth
  - `verifyOtpAction` — verifies 6-digit OTP and creates session
  - `signOutAction` — signs out and redirects to `/login`
- **State handling:** email persisted in query params (`/login?email=...`) for flow resilience on refresh

### Onboarding & Profile (Phase 3)

- **Routes:**
  - `/onboarding` (`app/onboarding/page.tsx`) — two-step onboarding flow
  - `/settings` (`app/settings/page.tsx`) — profile editing after onboarding
- **Profile completion tracking:**
  - `profiles` are auto-created on signup, so first-login detection uses `profiles.onboarding_completed` (not profile existence)
- **Server actions:**
  - `completeOnboardingAction` — validates and saves profile, then:
    - if user chooses partner path, attempts immediate create-or-match
    - returns outcome state for onboarding full-screen result UI
  - `updateProfileAction` — updates profile fields in settings
- **Onboarding step 2 UX:**
  - Prompt: "Do you want to share your gratitudes with a partner?"
  - Default selection is **add partner**
  - Primary option includes inline email input
  - Secondary option: "Maybe later, enjoy the app individually"
  - Full-screen outcomes after submit:
    - `It's a match` (heart animation) when reciprocal open request exists
    - `If your partner has Grateful installed, we'll inform them` when request remains pending
- **Avatar upload:**
  - Client-side upload to Supabase Storage bucket `avatars`
  - Path format: `{user_id}/avatar-{timestamp}.{ext}`
  - Current app-level limit: 5 MB (`app/components/avatar-uploader.tsx`)

### Core Journal & App Chrome (Phase 4)

- **Route:** `/` (`app/page.tsx`) is now the full journal experience for authenticated+onboarded users
- **Server actions:**
  - `loadJournalEntryAction` — fetches entry for selected date
  - `upsertJournalEntryAction` — explicit save for selected date
- **Interaction model:**
  - Explicit save only (no auto-save)
  - Read/Edit modes:
    - Today with no entry starts in edit mode
    - Existing entries and past dates default to read mode with explicit Edit action
  - Unsaved-change guard appears when trying to navigate away from dirty draft
  - Date navigation is in sticky app chrome (`<  date  >`), with no backward date limit and no future navigation
  - Date-change loading state is shown inside the date control; key controls are disabled while loading
  - Journal textareas support:
    - Enter -> focus next row
    - Shift+Enter -> newline
  - Dynamic rows:
    - min 3, max 10
    - new row animates in
    - trailing empty rows are pruned on blur (not on each keystroke)
- **Celebration flow:**
  - On successful save for today, show full-screen “Wonderful” celebration page
  - Includes centered animated icon and confetti
  - Respect `prefers-reduced-motion`
- **Partner match interstitial (Phase 5.1):**
  - When a connection is accepted and current user has not acknowledged the match for that connection, show full-screen `It's a match` overlay on journal load/state refresh
  - Acknowledgment is persisted per-user per-connection

### Partner Matching & Lifecycle (Phase 5/5.1)

- **Server actions:** `app/actions/partner.ts`
  - Request flow: create, withdraw, accept, decline, manual match
  - Shared create-or-match helper used across onboarding and settings flows
  - Match acknowledgment: `acknowledgeMatchAction`
  - Partner-state loader: `loadPartnerStateAction`
- **Header indicators:**
  - Outgoing-request notification shown for requester open outgoing request (`pending` or `declined` not withdrawn)
  - Incoming-requests notification shown for actionable incoming requests
  - Keep state/prop naming behavior-based (`...Notification`) rather than icon-based
- **Incoming request accept UX:**
  - Tapping accept opens one in-app modal that combines visibility choice + final confirm action
  - Do not use chained browser `window.confirm` prompts for accept flow
- **Settings partner section UX constraints:**
  - No separate nested "Incoming requests" card; incoming rows live directly in Partner section
  - No "Reject all" action in current UX
  - "Enter partner email myself" is shown as a plain action in header area when incoming list is present
- **Header/profile interaction:**
  - `profile-menu.tsx` is click-driven in current app flow so unsaved-change guards can run before navigation
- **Reciprocal open-request rule:**
  - If user A sends a request to user B and B already has an open request to A (`pending` or `declined`), they are matched immediately

### Partner Entries & Visibility (Phase 6)

- **Partner panel placement:** partner entries render below the user's journal section in both read and edit modes
- **Couple-mode title:** in accepted couple mode, app title is `{me} & {partner}` (not `{me}'s Journal`)
- **Colorful enumeration:** partner-entry badges rotate through colorful styles, aligned with user-entry visual treatment
- **Synchronized loading:** user entry + partner state + partner entry load concurrently on initial load and date changes
- **Partial failure handling:** if one side fails, render the successful side and show inline error for the failed side
- **Live-update strategy decision:** for now, journal uses polling fallback (10s, visible tab) for partner-state and partner-entry refresh; do not rely on client realtime subscriptions for these surfaces

### Database Schema

All tables use Row Level Security (RLS). Key tables:

- **`profiles`** — One-to-one with `auth.users`. Auto-created on signup via trigger.
- **`journal_entries`** — Stores daily gratitude items as JSONB array in `items` column
  - Format: `[{ "text": "...", "position": 0 }, ...]`
  - Unique constraint on `(user_id, entry_date)`
  - Partners can read based on visibility settings
- **`partner_connections`** — Two-way handshake for partner matching
  - `target_email` used for pending requests (target may not have account yet)
  - `target_id` filled when request is accepted
  - `requester_email` is stored and normalized for lookup/perf/security-safe matching
  - `status` supports: `pending`, `accepted`, `declined`, `withdrawn`
  - `declined` is treated as requester-open state until requester withdraws (privacy behavior)
  - Match acknowledgment fields:
    - `requester_match_seen_at`
    - `target_match_seen_at`
  - `requester_visibility` and `target_visibility` control what each partner can see:
    - `'all'` — see all entries (default)
    - `'since_connection'` — only entries where `entry_date >= connected_at`

**RLS Design Notes:**
- Wrap `auth.uid()` in subselects: `(select auth.uid())` for performance
- Multiple SELECT policies combine with OR logic
- Partners can read entries only when `status = 'accepted'` and visibility allows
- Do **not** query `auth.users` directly in RLS policies for app tables; this can cause `42501 permission denied for table users` for authenticated API requests
- For email-based checks in RLS, use JWT claims, e.g. `(select auth.jwt() ->> 'email')`, not a join/subquery against `auth.users`

### Database Migrations

This project uses **Supabase migrations** for version-controlled schema changes. All database modifications should be done via migrations, not manual SQL execution.

**Migration Workflow:**

1. **Initial Setup** (one-time):
   ```bash
   npm run db:link
   # Follow prompts to link to your Supabase project
   ```

2. **Apply Existing Migrations** (when cloning or updating):
   ```bash
   npm run db:push
   # Pushes all migrations to remote database
   ```

3. **Create New Migration**:
   ```bash
   npm run db:migration:new add_feature_x
   # Creates supabase/migrations/<timestamp>_add_feature_x.sql
   # Write your SQL changes in this file
   npm run db:push  # Apply to remote
   ```

4. **Local Development** (optional):
   ```bash
   npm run db:reset     # Reset local DB to match migrations
   npm run db:migration:up  # Apply pending migrations to local DB
   ```

**Important:**
- All schema changes must be in `supabase/migrations/`
- Migrations are auto-timestamped and run in order
- Storage buckets are created via migrations (see initial_schema.sql)

### Tailwind CSS 4 Theme & Design System

Custom theme in `app/globals.css` using `@theme` directive:
- **Colors:**
  - `primary-*` (emerald/teal #10b981) — Primary actions, CTAs, success states
  - `neutral-*` (cool gray) — Text hierarchy, backgrounds, surfaces
  - `success-*` (reuses primary green) — Success messages and confirmations
- **Font:** Inter via `next/font/google`
- **Page background:** `bg-neutral-50` (light gray)
- **Surface background:** `bg-white` on cards with `shadow-md` (no borders)
- No `tailwind.config.js` — all config in CSS
- Auto-discovers template files (no `content` array)

**Design System Patterns:**
- **Spacing Scale:** 4px base unit (p-2 = 8px, p-3 = 12px, p-4 = 16px, p-6 = 24px)
- **Border Radius:** Cards use `rounded-xl` (16px), inputs/buttons use `rounded-lg` (12px)
- **Shadows:** iOS-style layered shadows (`shadow-md` on cards, `shadow-sm` on buttons, `shadow-lg` on avatars)
- **Buttons:**
  - Primary: `bg-primary-500 hover:bg-primary-600` with `shadow-sm`
  - Secondary: use shared `.btn-secondary` style in `app/globals.css` for higher contrast and consistency
  - Disabled: `bg-neutral-200 text-neutral-400` (low contrast)
- **Inputs:** `border-neutral-300` with `focus:border-primary-500 focus:ring-4 focus:ring-primary-100`
- **iOS Input Rule:** keep `input`, `textarea`, and `select` at `font-size: 16px` to prevent iOS Safari/PWA zoom on focus
- **Typography Hierarchy:**
  - Headings: `text-neutral-900` (dark)
  - Body: `text-neutral-600` (medium)
  - Helper text: `text-neutral-500` (light)
  - Labels: `text-neutral-700 font-medium`

### PWA Setup

- **Manifest:** `app/manifest.ts` exports `MetadataRoute.Manifest`
- **Service Worker:** `public/sw.js` (Phase 7 hardened)
  - Versioned caches: `APP_SHELL_CACHE`, `RUNTIME_CACHE`, `SW_VERSION`
  - App-shell precache for core routes/assets
  - Network-first for navigations, cache-first for static assets, network-only for Supabase/write paths
  - Message protocol supports `GET_VERSION` and `SKIP_WAITING`
- **Registration:** `app/components/service-worker-registrar.tsx` client component
  - Handles SW update lifecycle signals without forcing immediate reload
- **iOS Support:** `appleWebApp` metadata in `app/layout.tsx`
- **Status Bar Integration:** keep `appleWebApp.statusBarStyle = 'black-translucent'` and `viewport.themeColor` aligned with top halo so iOS standalone does not show a white seam at the top

## Implementation Phases

The project follows a 7-phase plan (see `docs/plan.md`):

1. ✅ **Project Setup & Foundation** — Complete
2. ✅ **Authentication** — Complete (Email OTP + proxy guard)
3. ✅ **Onboarding & Profile** — Complete (display name, avatar upload, settings page, onboarding-aware proxy)
4. ✅ **Core Journal + iPhone UI Refactor** — Daily prompt, dynamic inputs, explicit save, read/edit mode, sticky app chrome, celebration flow, proxy hardening
5. ✅ **Partner Matching** — Two-way handshake, accept/decline/withdraw, indicators, settings + onboarding partner actions
5.1 ✅ **Partner Prompt + Match Acknowledgment** — onboarding partner prompt redesign, full-screen outcomes, persistent per-user match acknowledgment
6. ✅ **Partner Entries & Visibility** — Complete (couple title + synchronized loading + partner panel polish + visibility semantics verification)
7. ✅ **Polish & PWA Hardening** — Complete (animations, offline support, iOS refinements, PWA caching hardening)

## Key Design Decisions

### Why JSONB for Journal Items?
Gratitude items are stored as a JSONB array on `journal_entries` (not a separate table) because:
- Items are always fetched with their entry (no independent queries)
- Simple structure (text + position)
- Typical list is 3–5 items
- Atomic writes (entry + items in single INSERT/UPDATE)

### Why Per-User Visibility?
Each user independently controls what their partner can see of **their** entries:
- `requester_visibility` — what the target can see of requester's entries
- `target_visibility` — what the requester can see of target's entries
This allows asymmetric visibility (e.g., Alice shares all with Bob, but Bob only shares recent with Alice).

### Why Email-Based Matching?
Partner matching uses email addresses (not user IDs) because:
- The target user may not have an account yet when the request is sent
- Allows showing "pending invitation" states
- On acceptance, the system fills `target_id` and establishes the connection

## File Structure

```
app/
  globals.css                    # Tailwind 4 theme
  layout.tsx                     # Root layout with PWA metadata
  page.tsx                       # Authenticated home (onboarding-aware)
  loading.tsx                    # Global loading state
  manifest.ts                    # PWA manifest
  actions/
    journal.ts                   # Journal server actions
    partner.ts                   # Partner server actions
  types/
    journal.ts                   # Journal types
    partner.ts                   # Partner types/state payloads
  login/
    actions.ts                   # Auth server actions
    page.tsx                     # Login + OTP code flow
  onboarding/
    actions.ts                   # Onboarding server action
    state.ts                     # Onboarding action state type/defaults
    onboarding-form.tsx          # Two-step onboarding form
    page.tsx                     # Onboarding route
  settings/
    actions.ts                   # Profile update server action
    state.ts                     # Settings action state type/defaults
    profile-form.tsx             # Profile settings form (name + avatar)
    partner-settings.tsx         # Partner management section
    page.tsx                     # Settings route
  components/
    service-worker-registrar.tsx # PWA service worker registration
    offline-banner.tsx           # Global offline notice for journal screens
    avatar-uploader.tsx          # Reusable avatar picker/uploader UI
    app-header.tsx               # Sticky app chrome
    profile-menu.tsx             # Avatar-triggered menu
    unsaved-changes-sheet.tsx    # Dirty-draft guard sheet
    celebration-screen.tsx       # Full-screen save celebration
    match-screen.tsx             # Full-screen match/pending onboarding + match overlay
    outgoing-request-sheet.tsx   # Pending outgoing-request notification sheet
    incoming-requests-sheet.tsx  # Incoming-requests notification sheet
    partner-entry-panel.tsx      # Partner entry section on journal page
  lib/
    network-status.ts            # Online/offline state hook for client UI

lib/
  supabase/
    client.ts                    # Browser Supabase client
    server.ts                    # Server Supabase client (async cookies)
    proxy.ts                     # Session refresh + route guard logic

proxy.ts                         # Next.js 16 proxy (enabled)

public/
  sw.js                          # Service worker stub
  icon-*.png                     # PWA icons

supabase/
  migrations/                    # Database migrations (version-controlled)
    20260209203645_initial_schema.sql
    20260209221000_phase3_onboarding_profile.sql
    20260209224500_fix_partner_connections_select_policy.sql
    20260210103000_phase5_partner_matching.sql
    20260210113000_remove_profile_usage_mode.sql
    20260210120000_match_acknowledgement.sql
    20260210123000_match_reciprocal_open_requests.sql
    20260210141000_enable_realtime_for_partner_and_journal.sql
  config.toml                    # Supabase CLI configuration

docs/
  spec.md                        # Product specification
  plan.md                        # 7-phase implementation plan
  plan-phase1.md                 # Phase 1 detailed plan
  plan-phase2.md                 # Phase 2 detailed plan
  plan-phase3.md                 # Phase 3 detailed plan
  plan-phase4.md                 # Phase 4 detailed plan
  plan-phase5.md                 # Phase 5 + 5.1 detailed plan
  plan-phase6.md                 # Phase 6 detailed plan
  plan-phase7.md                 # Phase 7 detailed plan
  PHASE1-COMPLETE.md             # Phase 1 completion checklist
  PHASE2-COMPLETE.md             # Phase 2 completion checklist
  PHASE3-COMPLETE.md             # Phase 3 completion checklist
  PHASE4-COMPLETE.md             # Phase 4 completion checklist
  PHASE5-COMPLETE.md             # Phase 5 completion checklist
  PHASE6-COMPLETE.md             # Phase 6 status tracker
  PHASE7-COMPLETE.md             # Phase 7 status tracker
```

## Environment Variables

Required in `.env.local`:
```
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-or-publishable-key
```

**Note:** Supabase now calls this the "publishable key" but the variable name uses `ANON_KEY` for compatibility with `@supabase/ssr`.

## Next Steps

Post-Phase 7 guardrails:
1. Keep Phase 6 couple-mode behavior stable (couple title, synchronized loading, partial-failure handling, partner panel placement)
2. Keep polling-only refresh behavior consistent for incoming/outgoing/match updates and partner-entry updates
3. Keep reciprocal matching, privacy-safe requester behavior, and match-ack overlay behavior intact
4. Preserve established UX decisions (sticky chrome, explicit save, read/edit modes)
5. Preserve Phase 7 offline behavior (read-focused fallback, disabled saves while offline, explicit offline messaging)

## Mobile-First Design Principles

This is an iPhone-focused PWA:
- All UI should work on mobile viewport first
- Use `viewport-fit=cover` for safe area insets
- Consider iOS keyboard behavior (inputs scroll into view)
- Animations should feel native (smooth, purposeful)
- Test on actual iPhone via "Add to Home Screen"
- Keep microcopy warm and playful everywhere (avoid dry/system-like wording)
- Preserve clear action hierarchy: one primary CTA per view/step; secondary actions should be visually de-emphasized
- Avoid nested full-page card shells; prefer iPhone-native full-page composition with layered background atmosphere
- Keep authenticated navigation/action controls in sticky top chrome

## Repeated Pitfalls to Avoid

1. **`'use server'` file exports**
   - In Next.js server action files, export async functions only.
   - Move constants/types/initial form state to adjacent non-server modules (e.g. `state.ts`).

2. **RLS references to `auth.users`**
   - Avoid policy logic that directly queries `auth.users` from app-table policies.
   - Prefer JWT claim checks for current user email/identity.

3. **Onboarding state detection**
   - Do not use “profile row exists” as onboarding completion signal.
   - Always rely on `profiles.onboarding_completed`.

4. **Multi-step form remount behavior**
   - If a step unmounts/remounts upload components, pass current in-memory state (not initial props) to avoid losing selected avatar preview/value.

5. **Hydration mismatches from randomization**
   - Do not call non-deterministic logic (e.g. `Math.random()`) in initial SSR render output for client components.
   - If random order is needed (like placeholders), use deterministic initial seeding and reshuffle only in user-driven interactions.

6. **Dynamic-row UX jumps**
   - Do not prune trailing rows during every keystroke; this causes input jumpiness.
   - Prune trailing empty rows on blur/commit boundaries instead.

7. **iOS standalone gotchas**
   - If status bar seam appears, verify `statusBarStyle` + `themeColor` alignment before changing layout code.
   - If input focus zoom appears, verify form controls are at least `16px`.

8. **React 19 lint: avoid synchronous `setState` inside effects**
   - `react-hooks/set-state-in-effect` is enforced.
   - Prefer deriving UI state from action/props or updating state in event callbacks/subscriptions.

9. **Do not assume Supabase Realtime is active in target environments**
   - Realtime depends on publication/table replication setup in the connected Supabase project.
   - If live UX is required, verify project-level realtime configuration explicitly instead of assuming local code is enough.

10. **Current product preference: polling over subscriptions for journal/connection live refresh**
   - Do not reintroduce client realtime subscriptions for partner connections or journal entries unless explicitly requested.
   - Keep polling visibility-aware (visible tab checks) and scoped to relevant partner/journal states.

11. **Hydration mismatches from locale/time and online state**
   - Do not derive initial SSR markup from browser-only state like `navigator.onLine`.
   - For online/offline UI, prefer `useSyncExternalStore` with a stable server snapshot.
   - For locale-dependent timestamps (`toLocaleTimeString`), use `suppressHydrationWarning` or defer client-only formatting.

12. **iOS sticky-header/halo behavior is scroll-state sensitive**
   - Required behavior: at top, header is transparent so page halo is visible; once scrolled, header becomes frosted/opaque enough to prevent content bleed.
   - Keep iOS top safe-area and app header in the same transparency mode while scrolled.
   - Avoid adding fixed opaque backgrounds to the centered app column (`main`) to patch header issues; this creates desktop overlay artifacts.

13. **iOS frosted glass requires WebKit-aware styles**
   - Tailwind backdrop utilities alone may appear weaker in iOS standalone PWA than desktop.
   - Use explicit `-webkit-backdrop-filter` alongside `backdrop-filter` (see `.ios-frosted` and `.ios-frosted-soft` in `app/globals.css`) when tuning glass effects.
