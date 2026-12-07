# Architecture

## Current structure

Phase 1 build is underway (Steps 0-4 of
[plans/phase-1-frontend-build.md](../plans/phase-1-frontend-build.md) —
Foundations, Accounts & Sync Health, Unified Chat List, Thread Chat View,
Realtime — are implemented and integrated against the live backend; the
responsive/a11y pass (Step 5) is partially done — mobile account switcher,
focus return/trap basics, error-retry states — but tablet drawer polish and
the full keyboard-nav audit remain):

```
src/
├─ app/router.tsx        # React Router data router — /, /login, /register,
│                          /accounts/callback (OAuth redirect target),
│                          /app/* (protected: dashboard, mailbox, accounts, settings)
├─ features/
│  ├─ landing/, auth/     # LandingPage, LoginPage, RegisterPage
│  ├─ dashboard/          # DashboardPage
│  ├─ accounts/           # AccountsPage (S6), AccountsCallbackPage
│  ├─ mailbox/            # MailboxPage + ThreadList/ThreadChatView (S1, S2)
│  └─ settings/           # SettingsPage
├─ components/
│  ├─ auth/ProtectedRoute.tsx
│  ├─ brand/MailMoleMark.tsx  # shared logo (icon badge + wordmark)
│  └─ layout/             # RootLayout (owns mobile-sidebar open state +
│                            mounts useRealtime once), Sidebar, TopBar,
│                            PageTransition (150ms route fade)
├─ lib/
│  ├─ api/                # client.ts (envelope-unwrapping fetch wrapper,
│  │                        401→refresh retry, friendly error copy), auth.ts,
│  │                        accounts.ts, threads.ts (useThreads + infinite
│  │                        variant, optimistic send)
│  ├─ ws/                 # socket.io singleton + useRealtime bridge
│  │                        (thread:/message:upsert, account:health →
│  │                        invalidations; auth:expired → silent refresh)
│  ├─ navigation.ts       # single source of truth for the nav item list
│  └─ providers.ts        # PROVIDER_LABELS/formatProvider/toConnectSlug —
│                            the gmail/GMAIL casing asymmetry lives here once
├─ store/                 # useAuthStore (Zustand) — the only client-state
│                            store; accounts are server state (TanStack Query),
│                            no separate accounts store
├─ types/                 # auth.ts, accounts.ts, threads.ts
├─ main.tsx               # entry point — QueryClientProvider + RouterProvider
└─ index.css              # `@import "tailwindcss";` (v4) + brand theme tokens
```

Not yet built: the responsive/a11y pass (Step 5) beyond what's already in —
mobile sidebar drawer, mobile account switcher, focus return on the thread
panel, and error-retry states exist; tablet drawer polish and the full
keyboard-nav audit do not.

## Design system

Visual design (colors, typography, component patterns) is documented in
[design/design-system.md](./design/design-system.md) — read it before
touching any screen's markup. In short: Inter font, a custom indigo/blue
brand ramp overriding Tailwind's default `indigo` scale (both set via
`@theme` in `index.css`), calm/rounded/soft-shadow cards, one accent color.

## Tech choices (in place)

React Router (data router) · TanStack Query (server state — accounts,
threads, messages all live here; the only Zustand stores are `useAuthStore`
and the tiny `useRealtimeStatus`) — global defaults are `staleTime 30s`,
`retry 1` (slow AI endpoints must not hammer 3x), thread queries add a
2-minute `refetchInterval` polling fallback behind the socket · Tailwind CSS v4 via the `@tailwindcss/postcss` plugin (see gotcha below) ·
`@tanstack/react-virtual` for the thread list · React Hook Form + Zod are
installed but not yet wired into the auth forms (they use plain `useState`
today). `socket.io-client` powers `lib/ws` (Step 4, wired in `RootLayout`).

**Styling gotcha:** Tailwind v4 has two integration paths — the
`@tailwindcss/postcss` plugin (what this project uses, registered in
`postcss.config.js`, consumed by webpack's `postcss-loader`) and the Vite
plugin (`@tailwindcss/vite`, removed 2026-09-08 when the repo went
webpack-only). Don't add both — running both processes Tailwind twice and
only a partial output wins (silently drops color/theme utilities like
`bg-indigo-600`, keeps structural ones like `flex`). Also use the v4
`@import "tailwindcss";` in `index.css`, not the v3
`@tailwind base/components/utilities;` directives — the latter compiles
under v4 but drops theme-dependent classes.

## Conventions

- Every folder under `src/` gets a `README.md` describing what it contains —
  see `.claude/skills/project-docs/SKILL.md` for the convention.
- Provider casing: the backend uses lowercase `gmail`/`outlook` only in the
  connect URL's path segment, but uppercase `GMAIL`/`OUTLOOK` everywhere
  else (response bodies, the OAuth callback's query params). Always go
  through `lib/providers.ts` rather than hardcoding a case.

## Backend

Talks to `mailmole-backend` (sibling repo). Contract is frozen for Phase 1 —
see [api.md](./api.md). All backend routes live under the `/api` prefix;
the backend also serves this SPA's shell and `bundle.js` on the same origin
(dev shell proxies from the webpack-dev-server, prod from
`mailmole-backend/public`). CORS is configured on the backend for the
webpack dev origin; Auth and Accounts endpoints are live and integrated.
