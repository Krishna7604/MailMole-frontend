# Overview

**Status:** Phase 1 build in progress (Foundations, Accounts & Sync Health,
Unified Chat List, Thread Chat View implemented; Realtime and the
responsive/a11y pass are not yet — see the plan for exact step status).

MailMole-frontend is the React SPA for MailMole, an AI-native unified
mailbox (see [product.md](./product.md) for the full product scope and
[ia.md](./ia.md) for screens). It's the frontend counterpart to
`mailmole-backend` (sibling folder, NestJS API) — see
[api.md](./api.md) for the contract between them. Phase 1 build plan is
[plans/phase-1-frontend-build.md](../plans/phase-1-frontend-build.md).

## Built so far

- webpack + React + TypeScript setup, package management on Yarn.
- Phase 1 screens implemented: landing, login/register, dashboard,
  accounts (S6), unified chat list + thread view (S1/S2) — see
  [architecture.md](./architecture.md) for the actual `src/` layout.
- Auth (Zustand store + protected routes), a typed API client with 401→
  refresh retry, and TanStack Query hooks per resource.
- Not yet: realtime (socket.io wiring), AI/automations/Mole Chat (out of
  scope for Phase 1 by design — see [product.md](./product.md)).

## Stack

- Build tool: webpack (dev server on :5173, prod emits `bundle.js` into
  `mailmole-backend/public`) · Framework: React 19 · Language: TypeScript
- Package manager: Yarn · Lint: oxlint
- Routing: React Router · Server state: TanStack Query · UI state: Zustand
- Styling: Tailwind CSS v4 (via `@tailwindcss/postcss` — see
  [architecture.md](./architecture.md) for a gotcha around the two v4
  integration paths)
- Virtualization: `@tanstack/react-virtual` · Realtime (installed, not
  wired yet): `socket.io-client` · Forms (installed, not wired yet): React
  Hook Form + Zod
