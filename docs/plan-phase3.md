# Phase 3: Onboarding & Profile + Proxy Onboarding Guard — Implementation Plan

## Summary

Phase 3 adds a complete first-run onboarding flow and profile management. It also upgrades proxy routing so authenticated users must complete onboarding before accessing protected app pages.

Because `profiles` are auto-created by trigger at signup, first-time detection is based on an explicit `onboarding_completed` flag on `profiles`.

## Scope

1. Add profile fields needed for onboarding completion and user mode preference
2. Build onboarding flow (display name, optional avatar, individual vs add partner)
3. Add first-login detection and onboarding-aware redirects in proxy and server routes
4. Build settings/profile page for ongoing edits
5. Keep partner wiring deferred to Phase 5, but persist “add partner” intent now

## Out of Scope

1. Partner request/accept/decline flows
2. Journal input and date carousel
3. Realtime partner updates

## Planned File Changes

1. `supabase/migrations/<timestamp>_phase3_onboarding_profile.sql` (new)
2. `lib/supabase/proxy.ts` (update onboarding-aware guard logic)
3. `app/page.tsx` (update to onboarding-or-home routing)
4. `app/onboarding/page.tsx` (new)
5. `app/onboarding/actions.ts` (new)
6. `app/settings/page.tsx` (new)
7. `app/settings/actions.ts` (new)
8. `app/components/avatar-uploader.tsx` (new reusable client component)
9. `docs/plan-phase3.md` (new)
10. `docs/PHASE3-COMPLETE.md` (new)

## Implementation Details

### 1. Database Migration

Create a migration that:

1. Creates enum:
   - `create type profile_usage_mode as enum ('individual', 'add_partner');`
2. Adds to `public.profiles`:
   - `onboarding_completed boolean not null default false`
   - `usage_mode profile_usage_mode`
3. Keeps existing RLS policies (no new policy required because users already update own profile)
4. Adds an index if needed later (not required in Phase 3)

Notes:
1. Keep `handle_new_user` trigger unchanged; defaults handle new columns safely.
2. `display_name` remains required at app-level validation (not DB-level) in this phase.

### 2. Proxy Changes (`lib/supabase/proxy.ts`)

Update authenticated path handling:

1. Keep existing auth behavior:
   - unauthenticated -> `/login` (except `/login`, `/auth`)
   - authenticated hitting `/login` -> `/`
2. Add onboarding state fetch for authenticated users:
   - query `profiles` by `user.id`, select `onboarding_completed`
3. Add redirects:
   - if `onboarding_completed = false` and path is not `/onboarding` and not `/auth`, redirect to `/onboarding`
   - if `onboarding_completed = true` and path starts with `/onboarding`, redirect to `/`
4. Error fallback:
   - if profile read fails or row missing, treat as incomplete and route to `/onboarding` (safe default)

### 3. Onboarding Route

Create `/onboarding` with two-step UX:

1. Step 1:
   - required display name input
   - optional avatar upload
2. Step 2:
   - choice buttons: `Continue as individual` or `Add a partner`
   - persist choice as `usage_mode`
3. Submit action writes:
   - `display_name`
   - `avatar_url` (optional)
   - `usage_mode`
   - `onboarding_completed = true`
4. Success redirect:
   - redirect to `/`

Validation:
1. `displayName.trim().length >= 2` and sensible max length (for example 50)
2. `usageMode` must be one of enum values
3. Avatar upload is optional and non-blocking

### 4. Avatar Upload Strategy

Use client-side upload with browser Supabase client:

1. Upload to bucket `avatars` path `<user_id>/avatar-<timestamp>.<ext>`
2. Retrieve public URL via `getPublicUrl`
3. Pass URL in form submission to server action

Constraints:
1. Accept image MIME types only
2. Cap file size (for example 2 MB) in client validation
3. Show inline upload error without blocking non-avatar onboarding completion

### 5. Settings/Profile Page

Create `/settings` for post-onboarding edits:

1. Preload profile data server-side
2. Allow updating:
   - display name
   - avatar
   - usage mode (optional, keep editable for now)
3. Reuse avatar uploader and server-side validation
4. Keep sign-out access available

### 6. Home Route Update (`app/page.tsx`)

1. Keep server-side auth check
2. Read profile completion state
3. If incomplete, redirect `/onboarding` (defense in depth with proxy)
4. If complete, render temporary signed-in home/journal placeholder for Phase 4

### 7. UX and Mobile Constraints

1. Keep mobile-first card layout consistent with existing warm/sage/sand theme
2. Ensure keyboard-friendly inputs and no horizontal overflow
3. Preserve clear pending/error/success states for form actions

## Redirect Matrix After Phase 3

1. Unauthenticated `GET /` -> `/login`
2. Unauthenticated `GET /onboarding` -> `/login`
3. Authenticated + incomplete onboarding `GET /` -> `/onboarding`
4. Authenticated + incomplete onboarding `GET /settings` -> `/onboarding`
5. Authenticated + complete onboarding `GET /onboarding` -> `/`
6. Authenticated + complete onboarding `GET /` -> show home/journal placeholder

## Test Cases and Scenarios

### Manual Functional Scenarios

1. New user logs in first time and lands on `/onboarding`
2. User submits display name only, skips avatar, chooses `individual`, reaches `/`
3. User uploads avatar, chooses `add_partner`, reaches `/`
4. Refresh/revisit `/onboarding` after completion redirects to `/`
5. Visit `/settings`, edit profile, changes persist
6. Signed-out access to `/onboarding` and `/settings` redirects to `/login`
7. Invalid display name shows validation error and blocks submit
8. Invalid avatar file type/size shows upload error

### Command Checks

1. `npm run lint`
2. `npm run build` (acknowledge sandbox/network limits if Inter font fetch fails)

## Risks and Mitigations

1. Risk: Redirect loops in proxy
   - Mitigation: explicit path allow/deny checks and matrix validation
2. Risk: Missing profile row edge case
   - Mitigation: safe fallback to onboarding and defensive checks in `app/page.tsx`
3. Risk: Avatar upload failures degrade onboarding UX
   - Mitigation: avatar remains optional; submission allowed without image

## Assumptions and Defaults

1. First-login detection uses `profiles.onboarding_completed` (explicit flag)
2. Step 2 choice is persisted to `profiles.usage_mode`
3. `usage_mode` values are `individual` and `add_partner`
4. Onboarding completion requires display name, not avatar
5. `/` remains a temporary authenticated landing until Phase 4 journal UI
