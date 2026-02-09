# Phase 2: Authentication (Email OTP) + Proxy Enablement — Implementation Plan

## Summary

Phase 2 will replace the Phase 1 placeholder landing flow with a production-ready passwordless auth flow using Supabase Email OTP (code input), protect app routes via Next.js 16 `proxy.ts`, and add session-aware redirects so unauthenticated users are sent to `/login` and authenticated users bypass it.

This phase uses **code-only OTP** (no magic-link callback route support).

## Scope

1. Build login UI and OTP verification UX
2. Implement auth actions for send-code, verify-code, and sign-out
3. Enable and tighten proxy session refresh + route guarding
4. Add server-side session checks on auth-sensitive pages
5. Add basic authenticated app shell behavior for `/`
6. Add validation, error handling, and loading states
7. Add verification checks (manual + lint/type checks)

## Out of Scope

1. Profile onboarding flow (Phase 3)
2. Partner flows and journal feature logic (Phases 4+)
3. Auth provider expansion (Google/Apple/etc.)
4. Magic-link callback support

## Planned File Changes

1. `proxy.ts`
2. `lib/supabase/proxy.ts`
3. `app/login/page.tsx` (new)
4. `app/login/actions.ts` (new, server actions)
5. `app/components/sign-out-button.tsx` (new)
6. `app/page.tsx` (replace placeholder with auth-aware starter screen)

## Implementation Details

### 1. Enable Proxy and Route Protection

1. Import `updateSession` in `proxy.ts`
2. Replace pass-through logic with `return await updateSession(request)`
3. Keep matcher excluding static assets
4. In `lib/supabase/proxy.ts`, continue using `getUser()` for server-safe validation
5. Add redirect rules:
   - If no user and path is not `/login` or `/auth`, redirect to `/login`
   - If user and path is `/login`, redirect to `/`
6. Preserve `/auth` allowlist for future compatibility

### 2. Login + OTP Code UI

1. Create `app/login/page.tsx` with a two-step flow:
   - Step A: email input + send code
   - Step B: code input + verify code
2. Preserve email in query params (`/login?email=...`) after successful send for reload resilience
3. Apply mobile-first UX details:
   - Email keyboard (`type="email"`)
   - Numeric OTP keyboard (`inputMode="numeric"`, 6-digit constraint)
   - Disabled pending submit states
   - Inline success/error messaging
4. Add a “Use a different email” reset action

### 3. Auth Server Actions

1. Create `app/login/actions.ts` with:
   - `sendOtpAction`:
     - Validate email format
     - Call `supabase.auth.signInWithOtp({ email, options: { shouldCreateUser: true } })`
     - Return neutral success message or mapped errors
   - `verifyOtpAction`:
     - Validate email and 6-digit token
     - Call `supabase.auth.verifyOtp({ email, token, type: 'email' })`
     - On success redirect to `/`
   - `signOutAction`:
     - Call `supabase.auth.signOut()`
     - Redirect to `/login`
2. Use `createClient()` from `lib/supabase/server.ts` in all actions
3. Return predictable error messages for invalid/expired/rate-limited flows

### 4. Home Route as Authenticated Entry

1. Replace `app/page.tsx` with a server component that checks `supabase.auth.getUser()`
2. If no user, redirect to `/login` (defensive check in addition to proxy)
3. If user exists, show a minimal signed-in entry screen and sign-out control
4. Add `app/components/sign-out-button.tsx` posting to `signOutAction`

### 5. Session and Redirect Behavior Matrix

1. Unauthenticated `GET /` -> `/login`
2. Unauthenticated `GET /login` -> show login
3. Authenticated `GET /login` -> `/`
4. Authenticated `GET /` -> show authenticated starter screen
5. Sign out from `/` -> `/login`

### 6. UX and Safety Constraints

1. Do not leak account existence on OTP send
2. Include throttling-aware error copy
3. Sanitize OTP input to digits in UI, validate on server
4. Keep key usage aligned with existing publishable/anon env vars

## Public APIs / Interfaces / Types

1. New route: `/login`
2. New action state shape in `app/login/actions.ts`:
   - `status: 'idle' | 'success' | 'error'`
   - `message: string`
3. `proxy.ts` changes from pass-through to authenticated route guard
4. `lib/supabase/proxy.ts` adds authenticated-user redirect from `/login` to `/`

## Testing and Validation

### Manual Scenarios

1. Send OTP from `/login`, verify valid code, land on `/`
2. Enter invalid/expired code and confirm clear error message
3. Visit `/` while signed out and confirm redirect to `/login`
4. Visit `/login` while signed in and confirm redirect to `/`
5. Sign out and confirm `/` redirects back to `/login`
6. Refresh on step B and confirm flow remains understandable

### Command Checks

1. `npm run lint`
2. `npm run build`

## Risks and Mitigations

1. Redirect loops in proxy
   - Mitigation: explicit `/login` and `/auth` exceptions and static route matcher exclusions
2. OTP UX confusion after failed attempts
   - Mitigation: deterministic messaging and explicit “use a different email” reset
3. Session mismatch between proxy and page render
   - Mitigation: defensive server-side check in `app/page.tsx`

## Assumptions and Defaults

1. OTP mode is code-only in this phase
2. Supabase env vars are configured in `.env.local`
3. No new database migration is needed in Phase 2
4. `/` is a temporary authenticated landing until later phases replace it
5. Existing mobile-first design and theme remain unchanged
