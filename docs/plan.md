# Grateful — Implementation Plan

## Phase 1: Project Setup & Foundation

Set up the project skeleton with all core tooling configured and a basic shell UI.

**Tasks:**

1. Initialize Next.js 16 project with App Router, React 19, and TypeScript
2. Install and configure Tailwind CSS 4
3. Set up Supabase project (client library, environment variables, types)
4. Design the full database schema up front (users/profiles, entries, connections) — even though later tables won't be used until later phases, having the schema settled early avoids rework
5. Add PWA manifest (`manifest.json`) and a basic service worker stub
6. Create the app shell: mobile-first layout container, bottom nav placeholder, and a loading state
7. Set up a shared UI foundation (base typography, color palette, spacing tokens)

**Milestone:** The app runs locally, displays a styled shell layout, and is recognized as a PWA by the browser (installable prompt available).

---

## Phase 2: Authentication

Implement passwordless login with Supabase Email OTP.

**Tasks:**

1. Build a login page with email input
2. Integrate Supabase Auth — send OTP on submit, show verification code input
3. Handle the OTP verification flow and session creation
4. Add auth middleware to protect all routes except login
5. Handle session refresh and redirect logic (logged-in users skip login, logged-out users get redirected)
6. Add a sign-out action

**Milestone:** A user can sign up / log in using only their email and a one-time code, and is redirected to the main app. Unauthenticated users cannot access protected pages.

---

## Phase 3: Onboarding & Profile

After first login, guide the user through a quick profile setup.

**Tasks:**

1. Create the `profiles` table (if not using Supabase's built-in user metadata) and set up row-level security (RLS)
2. Build the onboarding flow — two steps:
   - Step 1: Enter display name, optionally upload a profile photo (Supabase Storage)
   - Step 2: Choose "Continue as individual" or "Add a partner" (partner flow is wired up in Phase 5; for now the button just saves the choice and continues)
3. Detect first-time users (no profile yet) and redirect them to onboarding
4. Build a profile/settings page where users can edit their name and photo later

**Milestone:** New users land on onboarding after their first login, complete their profile, and can edit it from a settings page. Returning users go straight to the journal.

---

## Phase 4: Core Journal

Build the main journaling experience — the heart of the app.

**Tasks:**

1. Create the `entries` table (user_id, date, items as an ordered array or child rows) and RLS policies so users can only read/write their own entries
2. Build the journal page for "today":
   - Show the daily prompt: *"What are three things about today you're grateful for?"*
   - Render three text inputs by default
   - Dynamically add more inputs as existing ones are filled in
   - Auto-save entries (debounced) so there's no explicit save button — keep friction low
3. Implement date navigation with a horizontal swipeable carousel (e.g. a date strip at the top)
   - Swiping left/right moves between days
   - Past entries are read-only (or editable — your call during review)
   - Future dates are not accessible
4. Show an empty state for days with no entry

**Milestone:** A user can write today's gratitude items, see them persist across sessions, and swipe through past dates to review their history.

---

## Phase 5: Partner Matching

Implement the two-way handshake system for connecting partners.

**Tasks:**

1. Create the `connections` table (requester_id, target_email, status, visibility preferences) and appropriate RLS policies
2. Build the "Add Partner" flow (accessible from onboarding step 2 and from settings):
   - User enters their partner's email
   - System creates a pending connection request
3. On the receiving side:
   - Show incoming connection requests (e.g. a banner or notification on the journal page, and in settings)
   - Partner can accept (creating a mutual connection) or decline
   - Accepting includes the visibility choice (see all entries, or only entries since connection) — default: see everything
4. Allow withdrawing a pending outgoing request
5. Allow removing an established connection (from settings)
6. Ensure the user can continue using the app normally while a request is pending
7. Add real-time updates (Supabase Realtime) so the partner sees the request without refreshing

**Milestone:** Two users can send, accept, and manage connection requests. A mutual partnership is established and visible in both users' settings.

---

## Phase 6: Partner Entries & Visibility

Let connected partners view each other's journal entries.

**Tasks:**

1. Update RLS policies on `entries` to allow a connected partner to read entries, respecting the visibility setting (all entries vs. only entries since the connection date)
2. Add a toggle or tab on the journal page to switch between "My entries" and the partner's entries
   - Show partner's name and photo
   - Partner entries are always read-only
3. Allow viewing partner's entries for a given day even if the user hasn't written their own yet
4. Add a visibility setting in the settings page so users can change their preference after the initial choice

**Milestone:** Connected partners can browse each other's gratitude entries day by day, governed by the visibility preference each user has set.

---

## Phase 7: Polish, Animations & PWA Hardening

Make the app feel delightful and native on iPhone.

**Tasks:**

1. Add animations:
   - Page transitions (onboarding steps, login → journal)
   - Subtle entrance animations on journal items
   - A celebratory animation after completing today's entry (e.g. confetti or a gentle glow)
   - Smooth carousel transitions for date navigation
   - Subtle entrance animations for full-screen messages and modals
2. PWA hardening:
   - Offline support via service worker caching (at minimum, cache the app shell; journal data can show a "you're offline" state)
   - Proper iOS meta tags (`apple-mobile-web-app-capable`, status bar style, splash screens)
   - App icon in multiple sizes
3. Mobile UX refinements:
   - Safe area insets for iPhone notch/home indicator
   - Keyboard-aware input behavior (inputs scroll into view, no layout jumps)
   - Touch feedback on interactive elements
4. General QA pass: test the full flow end-to-end on an actual iPhone via Safari "Add to Home Screen" (manual)

**Milestone:** The app is installable, feels native on iPhone, handles offline gracefully, and has polished animations throughout the key user flows.
