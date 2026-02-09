# Phase 1: Project Setup & Foundation — Implementation Plan

## Context

Grateful is a greenfield PWA — a shared daily gratitude journal for individuals or couples. The working directory contains only `spec.md` and `plan.md`. This phase sets up the complete project skeleton: Next.js 16 + Tailwind CSS 4 + Supabase + PWA manifest, along with the full database schema and a basic app shell.

---

## Step 1: Initialize Next.js 16 Project

```bash
npx create-next-app@latest . --yes
```

The `--yes` flag accepts defaults: TypeScript, ESLint, Tailwind CSS 4, App Router, Turbopack, `src/` directory disabled. This gives us the scaffolded structure:

```
app/
  globals.css
  layout.tsx
  page.tsx
public/
eslint.config.mjs
next.config.ts
postcss.config.mjs
tsconfig.json
package.json
```

Then install Supabase packages:

```bash
npm install @supabase/supabase-js @supabase/ssr
```

---

## Step 2: Tailwind CSS 4 Theme

Replace `app/globals.css` with a custom theme. Warm, calming palette suited to a gratitude journal — soft ambers, warm neutrals, gentle greens for accents.

**`app/globals.css`:**
```css
@import 'tailwindcss';

@theme {
  --font-sans: "Inter", ui-sans-serif, system-ui, sans-serif;

  --color-warm-50:  #fdf8f0;
  --color-warm-100: #f9eeda;
  --color-warm-200: #f2dbb5;
  --color-warm-300: #e8c389;
  --color-warm-400: #dda85e;
  --color-warm-500: #d4913d;
  --color-warm-600: #c67a32;
  --color-warm-700: #a5612b;
  --color-warm-800: #854e29;
  --color-warm-900: #6d4124;

  --color-sage-50:  #f4f7f4;
  --color-sage-100: #e2eae1;
  --color-sage-200: #c5d5c4;
  --color-sage-300: #9fb89e;
  --color-sage-400: #769875;
  --color-sage-500: #567b55;
  --color-sage-600: #436342;
  --color-sage-700: #364f36;
  --color-sage-800: #2d402d;
  --color-sage-900: #253526;

  --color-sand-50:  #faf8f5;
  --color-sand-100: #f0ece4;
  --color-sand-200: #e0d8c8;
  --color-sand-300: #cdc0a7;
  --color-sand-400: #b8a485;
  --color-sand-500: #a8906d;
  --color-sand-600: #9b7f61;
  --color-sand-700: #816852;
  --color-sand-800: #6a5646;
  --color-sand-900: #57473b;
}
```

Colors can be refined later, but this gives us utility classes like `bg-warm-50`, `text-sage-600`, etc.

---

## Step 3: Supabase Client Utilities

Create three files under `lib/supabase/`:

### `lib/supabase/client.ts` — Browser client (Client Components)
Uses `createBrowserClient` from `@supabase/ssr`.

### `lib/supabase/server.ts` — Server client (Server Components, Server Actions, Route Handlers)
Uses `createServerClient` from `@supabase/ssr` with async `cookies()` (Next.js 16 requirement).

### `lib/supabase/proxy.ts` — Session refresh logic
Creates a Supabase server client within the proxy context to refresh tokens on every request. Uses `getUser()` (never `getSession()`) to validate. Redirects unauthenticated users to `/login`.

### `proxy.ts` (root) — Next.js 16 proxy (replaces middleware.ts)
Imports `updateSession` from `lib/supabase/proxy` and applies it to all routes except static assets.

### `.env.local`
```
NEXT_PUBLIC_SUPABASE_URL=<project-url>
NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon-key>
```

---

## Step 4: Database Schema (Full SQL)

Design all tables up front. Run in Supabase SQL editor or as a migration. Key design decisions:

- **JSONB array** for gratitude items on `journal_entries` (items are always fetched with their entry, simple text + position, 3–5 items typical)
- **Per-user visibility** on `partner_connections`: `requester_visibility` and `target_visibility` columns, since each user independently controls what their partner can see
- **`target_email`** on connections for pending requests (target may not have an account yet); `target_id` filled on accept
- **`connected_at`** timestamp for filtering entries by "since connection" visibility

### Tables

1. **`profiles`** — id (PK, FK → auth.users), display_name, avatar_url, created_at, updated_at
2. **`journal_entries`** — id, user_id, entry_date, items (JSONB), created_at, updated_at; unique(user_id, entry_date)
3. **`partner_connections`** — id, requester_id, target_email, target_id (nullable), status (pending/accepted/declined), requester_visibility (all/since_connection, default 'all'), target_visibility (all/since_connection, default 'all'), connected_at, created_at, updated_at

### RLS Policies
- profiles: users read/write own; connected partners can read
- journal_entries: users CRUD own; connected partners SELECT based on visibility (all entries, or entry_date >= connected_at)
- partner_connections: users read own (as requester or target); requester can insert; both can update/delete

### Triggers
- Auto-create profile row on auth.users insert
- Auto-update `updated_at` on all tables

### Storage
- `avatars` bucket (public), path `{user_id}/avatar.{ext}`, RLS restricts upload/update/delete to own folder

---

## Step 5: PWA Setup (Manual Approach)

Use Next.js native PWA support — no third-party library needed for Phase 1. Serwist can be added in Phase 7 for full offline support.

### `app/manifest.ts`
Export a function returning `MetadataRoute.Manifest` with app name, icons, `display: 'standalone'`, theme/background colors.

### `public/sw.js`
Minimal service worker stub — just listens for `install` and `activate` events. Real caching strategies come in Phase 7.

### `app/components/service-worker-registrar.tsx`
Client component that registers `/sw.js` on mount.

### PWA metadata in `app/layout.tsx`
Add `appleWebApp` metadata (capable, statusBarStyle, title) and viewport theme color for iOS support.

### Icon files
Place `icon-192x192.png` and `icon-512x512.png` in `public/`. (Placeholder icons initially.)

---

## Step 6: App Shell UI

Build a minimal mobile-first layout that will wrap all pages.

### `app/layout.tsx`
- Import globals.css
- Set up `<html>` and `<body>` with base styling (`bg-warm-50 text-warm-900`)
- Include the ServiceWorkerRegistrar component
- iOS safe area support via `viewport-fit=cover` and padding with `env(safe-area-inset-*)`

### `app/page.tsx`
- Temporary landing page with app name and tagline
- This will be replaced by the login page in Phase 2

### `app/loading.tsx`
- A simple centered spinner/pulse animation as the global loading state

---

## Step 7: Git Init & Cleanup

```bash
git init
```

Update `.gitignore` to include `.env.local` (should already be there from create-next-app). Add `.env*.local` if not present.

---

## Final File Structure After Phase 1

```
app/
  globals.css          # Tailwind theme
  layout.tsx           # Root layout with PWA meta, safe areas
  page.tsx             # Placeholder landing page
  loading.tsx          # Global loading state
  manifest.ts          # PWA manifest
  components/
    service-worker-registrar.tsx
lib/
  supabase/
    client.ts          # Browser Supabase client
    server.ts          # Server Supabase client
    proxy.ts           # Session refresh utility
proxy.ts               # Next.js 16 proxy (auth guard)
public/
  sw.js                # Service worker stub
  icon-192x192.png     # PWA icon (placeholder)
  icon-512x512.png     # PWA icon (placeholder)
supabase/
  migrations/          # Database migrations
    20260209203645_initial_schema.sql
.env.local             # Supabase credentials
```

---

## Verification

1. `npm run dev` — app starts without errors, displays the landing page
2. Open DevTools → Application → Manifest — confirms PWA is recognized
3. Open DevTools → Application → Service Workers — SW is registered
4. Tailwind classes work (inspect the landing page for themed colors)
5. No TypeScript or ESLint errors (`npx eslint .` passes)
6. Run the schema SQL in Supabase SQL editor — all tables, policies, triggers, and storage bucket are created without errors
7. Confirm `.env.local` values are loaded (add a temporary `console.log` of the Supabase URL in `page.tsx` if needed)

---

## Decisions

- **Supabase**: User has an existing project — will provide URL and anon key for `.env.local`
- **Colors**: Warm earthy tones (amber/sage/sand) as proposed
- **Font**: Inter
