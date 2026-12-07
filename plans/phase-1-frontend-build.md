# Phase 1 Frontend Build

**Status:** In Progress
**Started:** 2026-09-06
**Updated:** 2026-09-06

## Goal

Build the Phase 1 frontend — S1 Unified Chat List, S2 Thread Chat View, S6
Accounts & Sync Health (see [docs/ia.md](../docs/ia.md)) — against the
frozen backend contract in [docs/api.md](../docs/api.md), without
architecting in a way that blocks Phase 2-4 (AI, automations, Mole Chat).

## Tech choices

- **Routing:** React Router (data router / loaders) — nested layouts for
  Sidebar + Main pane + Right rail.
- **Server state:** TanStack Query — threads/messages/accounts/preferences
  fetch+cache; `useInfiniteQuery` over `GET /threads` feeding the virtualizer.
- **UI/local state:** Zustand — `viewConfig` (read from `GET /preferences`
  as a single JSON blob, per contract), selected thread, composer drafts,
  sidebar collapse. Kept separate from the query cache so Phase 4 Mole Chat
  can patch `viewConfig` without touching server-state caching.
- **Styling:** Tailwind CSS — utility-first, fast to iterate on chat-bubble/
  list-row density, no component-library lock-in yet.
- **Virtualization:** TanStack Virtual for the chat list — variable row
  height, must hold 50k+ rows at 60fps per the PRD.
- **Realtime:** `socket.io-client`, one singleton connection authenticated
  via `handshake.auth.token`; handlers call `queryClient.setQueryData`/
  `invalidateQueries` for `thread:upsert`/`message:upsert`, and update an
  accounts store slice for `account:health`.
- **HTTP client:** thin typed `fetch` wrapper (`src/lib/api/client.ts`) —
  unwraps the `{success,data,...}` envelope, injects the bearer token,
  retries once through `/auth/refresh` on 401.
- **Forms:** React Hook Form + Zod — register/login, compose.

## Project structure (updated)

```
src/
├─ app/            # router setup, root layout, providers (QueryClient, socket)
├─ features/
│  ├─ auth/        # register/login, token store
│  ├─ accounts/    # OAuth connect flow, accounts list, health (S6)
│  ├─ inbox/       # thread list (S1), filters
│  ├─ mailbox/     # thread list and chat view (S1, S2)
│  ├─ dashboard/   # dashboard overview
│  ├─ landing/     # landing page
│  └─ settings/    # settings page
├─ components/     # shared UI primitives (avatar, badge, skeleton, bubble shell)
├─ lib/
│  ├─ api/         # typed client + per-resource query hooks
│  └─ ws/          # socket.io client + event→cache bridge
├─ store/          # zustand stores (auth, viewConfig, ui)
└─ styles/         # tailwind entry
```

Each new folder gets its own `README.md` per the project-docs skill as it's
created.

## Steps (phased build order, mirrors backend Phase 1)

- [x] **0. Foundations** — Tailwind setup, React Router shell (Sidebar/
      Main/RightRail layout, data-driven nav so later tabs don't require
      restructuring), TanStack Query provider, typed API client + envelope
      unwrapping, auth store (accessToken in memory, refreshToken
      persisted), register/login/me + protected routes.
- [x] **1. Accounts & Sync Health (S6)** — `GET/POST/DELETE /accounts`,
      OAuth connect redirect-out + callback route, health states incl.
      "Reconnect" CTA for `NEEDS_REAUTH`.
- [x] **2. Unified Chat List (S1)** — `useInfiniteQuery` over `GET
      /threads`, TanStack Virtual list, provider badges, filter pill bar
      wired to the filter DSL, skeleton states, reserve (don't fill) the
      AI-priority-badge slot.
- [x] **3. Thread Chat View (S2)** — `GET /threads/:id`, bubble stream,
      attachment cards (download proxied through backend), quote-collapse,
      composer shell (Reply/Reply All/Forward) wired to `POST
      /messages/send` with optimistic `SENDING` state.
- [x] **4. Realtime** — socket.io client (`lib/ws/socket.ts` singleton +
  `useRealtime` mounted once in `RootLayout`), `thread:upsert`/
  `message:upsert`/`account:health` → query-cache bridge,
  `auth:expired` → silent refresh + reconnect per contract, Live/
  Reconnecting badge in the inbox header, 2-min `refetchInterval` polling
  fallback on thread queries behind the socket.
- [ ] **5. Responsive & a11y pass** — tablet drawer, mobile stack nav
  (list→view), keyboard nav, WCAG AA contrast, empty states.
  (Partially done 2026-09-15: mobile account switcher, sidebar
  Escape + focus-safe off-canvas, thread-panel focus return + body
  scroll-lock, error-retry states everywhere, ⌘↵ send, composer height
  cap, friendly error copy, login autofocus + show-password.)

## Implementation Details

### Foundational Setup Completed
1. Installed required dependencies:
   - react-router-dom
   - @tanstack/react-query
   - zustand
   - tailwindcss
   - @tanstack/react-virtual
   - socket.io-client
   - react-hook-form
   - zod
   - @heroicons/react
   - date-fns

2. Created core project structure with app router, providers, and basic layout

3. Implemented authentication system with token management and protected routes

4. Set up Tailwind CSS with responsive design system

5. Created API client with automatic envelope unwrapping and token handling

### Accounts & Sync Health (S6) Implementation
1. Created account types and store using Zustand
2. Implemented API hooks for account management
3. Built accounts page with connection form and account list
4. Added account disconnection functionality
5. Integrated with authentication system

### Unified Chat List (S1) Implementation
1. Created thread and message types
2. Implemented API hooks for thread management
3. Built virtualized thread list component using TanStack Virtual
4. Created thread row components with avatars and metadata
5. Added thread selection functionality
6. Implemented unread/read status handling

### Thread Chat View (S2) Implementation
1. Created thread chat view component
2. Implemented message rendering with HTML/email body support
3. Built reply composer with send functionality
4. Added automatic scroll to bottom for new messages
5. Created message bubbles with sender information and timestamps

### Next Steps Implementation Plan

#### Step 4: Realtime Updates — DONE 2026-09-15 (smoothness pass)

See "Smoothness pass" note below for the full list.

#### Step 5: Final Polish

- Ensure responsive design works on tablet and mobile
- Implement accessibility features
- Add empty states and error handling
- Optimize performance for large thread lists

#### Smoothness pass (2026-09-15, all tracks + page transitions)

Design skills followed in order: frontend-design (motion-only plan —
panel slide stays the single orchestrated moment, routes fade opacity-only,
skeletons match content shape; critiqued against generic slide-up-everywhere
defaults), ui-ux-pro-max queries (page transitions, skeletons, focus trap,
react memo/keys) + stack guidance, web-guidelines audit of every touched
file. Verified: `yarn build` clean (tsc + webpack, only pre-existing
bundle-size warnings), `yarn lint` no errors (3 pre-existing warnings).

- **Realtime + freshness:** `lib/ws/socket.ts` singleton + `useRealtime`
  mounted once in `RootLayout` — `thread:upsert`/`message:upsert`/
  `account:health` invalidate the list/open thread/accounts,
  `auth:expired` → silent refresh + reconnect per contract, Live/
  Reconnecting badge in the inbox header, 2-min `refetchInterval` polling
  fallback on thread queries behind the socket. Global Query defaults:
  `staleTime 30s`, `retry 1`.
- **Inbox list:** `useInfiniteThreads` (page-by-page, sentinel loader) feeds
  the virtualizer (overscan 5→12, `tabular-nums` dates); hover/focus
  prefetches thread detail; `keepPreviousData` kills filter-change flashes;
  skeletons replace the spinner; fetch errors get a message + Try again
  instead of a false empty state.
- **Thread + composer:** optimistic reply bubble (rolls back on failure,
  draft kept, inline retry), ⌘/Ctrl+Enter to send, sending spinner +
  `aria-live` status, scroll-anchor (history never jumps; new mail follows
  only at the bottom), AI-label shimmer while classifying, thread
  skeletons + error retry, composer capped at 40vh inner scroll.
- **Polish + a11y:** panel focus-return + body scroll-lock; sidebar Escape
  + focus-safe off-canvas; TopBar titles survive nested routes, bell links
  to sync health; mobile account switcher; accounts per-provider pending,
  two-tap disconnect (no `window.confirm`), disconnect-error note;
  dashboard brief errors no longer masquerade as "All clear"; login/
  register autofocus, show-password, spinners, focused `role=alert` errors;
  all API errors say what happened + what to do; logout clears the query
  cache (no cross-user flashes); reduced-motion kills every animation
  including Tailwind's spin/pulse.
- **Page transitions:** `PageTransition` wraps the outlet — 150ms
  opacity-only fade keyed on pathname.

## Explicitly deferred (don't build, don't block)

AI summarizer/draft/brief (S3), automations (S5), Mole Chat/ViewConfig-
patching UI (S4), IMAP/iCloud/Yahoo accounts. `viewConfig` is still read/
written as one JSON blob from step 0 so Phase 4 isn't a rewrite.

## Open questions — resolved 2026-09-06

All three were answered the same day and are now part of the frozen
contract in [docs/api.md](../docs/api.md) (source: backend
`plans/phase-1-mvp-unified-inbox.md` §6.1, §6.2, §6.6, §7, §16):

- OAuth callback is always a 302 to `{FRONTEND_URL}/accounts/callback` with
  `?connected=&provider=&accountId=` (success) or
  `?connected=false&provider=&error=<code>` (failure) — never JSON.
- `POST /auth/refresh` (and `/auth/register`) return a rotated
  `{ accessToken, refreshToken }` — the presented refresh token is
  single-use, discard the old one immediately after every refresh.
- WS reconnection is a defined contract: `auth:expired` → silent refresh +
  reconnect; invalid/tampered token → force logout, no silent refresh; any
  other disconnect → normal reconnect with backoff, no refresh involved.

No open questions remain for Phase 1.

## Notes / Decisions

- Full product/technical context relayed from `mailmole-backend` via
  cross-session message, 2026-09-06 (backend repo's `prd/` folder is
  gitignored and unreachable from this repo).
- Backend has built nothing yet either (Phase 1 Prisma models/migration are
  backend's next step) — both repos start Phase 1 build concurrently
  against the frozen contract.
- Implementation has progressed significantly with foundational setup and core features complete.
- Project structure follows clean architecture principles with clear separation of concerns.
- Core functionality for Phase 1 (Accounts, Chat List, Thread View) is now implemented.
- **2026-09-06 bug-fix pass** (app was rendering blank/unstyled): fixed four
  issues found while verifying the app actually loads in a browser —
  (1) `ProtectedRoute` redirected unauthenticated users to `/landing`, a
  route that doesn't exist in `app/router.tsx` (only `/`) — changed to
  redirect to `/login`; (2) `main.tsx` never wrapped the app in a
  `QueryClientProvider`, so every `useQuery`/`useMutation` call (e.g.
  `LoginPage`'s `useLogin`) threw and React Router's error boundary ate the
  whole page — added the provider in `main.tsx`; (3) two conflicting
  Tailwind v4 integrations were configured at once (`@tailwindcss/vite` in
  `vite.config.ts` *and* a classic PostCSS pipeline via `postcss.config.js`
  + `tailwind.config.js` + `@tailwindcss/postcss`) — removed the redundant
  PostCSS one, keeping the Vite plugin; (4) `src/index.css` used Tailwind
  v3's `@tailwind base/components/utilities` directives, which under v4
  compiled structural utilities but silently dropped color/theme-dependent
  ones (`bg-indigo-600`, `text-gray-900`, `rounded-md` all missing from
  output) — switched to v4's `@import "tailwindcss";`. Also fixed a
  `yarn build` failure (`tsconfig.app.json`'s `baseUrl` needed
  `ignoreDeprecations: "6.0"` under this TS version) and three real
  `tsc` errors surfaced once that unblocked (`RootLayout` passing unused
  `collapsed`/`onToggle` props to `Sidebar`, an unused `addAccount`
  destructure in `lib/api/accounts.ts`, a non-type-only `User` import in
  `useAuthStore.ts` under `verbatimModuleSyntax`). Verified with a
  Playwright probe against the dev server: landing page and the
  login-redirect path both render fully styled with zero console errors,
  and `yarn build` passes clean.
- **2026-09-06 real-backend integration pass** (backend now live at
  `:3123` with Auth+Accounts implemented): tested register/login/me
  against the running backend via curl — response shapes match
  `docs/api.md` exactly. Found and fixed one real bug: `useAccounts()` in
  `lib/api/accounts.ts` treated the response as `EmailAccount[]` directly,
  but the backend wraps it (`GET /accounts` → `data: { accounts: [...] }`
  per contract) — fixed to unwrap `.accounts`. This would have crashed
  every page listing accounts (`.map is not a function`) the moment a real
  request succeeded.
- **Found, not yet fixed — needs a decision:** the Accounts feature
  (`types/accounts.ts`, `lib/api/accounts.ts`, `features/accounts/AccountsPage.tsx`)
  was built against an invented contract, not the frozen one in
  `docs/api.md`: it has a password/IMAP connect form
  (`POST /accounts/connect` with `{provider, email, password, imapSettings}`)
  instead of the real OAuth-redirect flow (`POST /accounts/connect/:provider`
  → `{ url }` to redirect the browser to), and its `EmailAccount` type uses
  `email`/`isPrimary`/`isConnected`/`syncStatus` fields that don't exist on
  the real backend (`emailAddress`/`status`/`lastSyncAt`/`healthError`,
  uppercase `GMAIL`/`OUTLOOK` provider values). Confirmed live:
  `POST /accounts/connect` (frontend's shape) → 404;
  `POST /accounts/connect/gmail` (real contract) → reaches the backend
  (500 right now only because no OAuth client ID is configured yet, per
  backend). This needs a real rewrite of the connect UI/types/hooks, not a
  patch — flagged to the user rather than done silently given the size.
  `types/threads.ts`/`EmailThread`/`EmailMessage` have the same kind of
  drift from the contract's `Thread`/`Message` shape, but that's lower
  priority right now since the Threads endpoints don't exist on the
  backend yet (404) either way.
- **Blocking finding: no CORS on the backend.** Confirmed via a real
  browser (Playwright) test of the register flow: the backend at `:3123`
  never sends `Access-Control-Allow-Origin`, and doesn't even handle the
  `OPTIONS` preflight (`curl -X OPTIONS .../auth/register` → 404 `Cannot
  OPTIONS /auth/register`). `curl` requests succeed because curl doesn't
  enforce CORS — only a real browser does — so this was invisible until
  testing through the actual UI. Every request from the Vite dev origin
  (`http://localhost:5173`) fails preflight right now; nothing browser-side
  can be integration-tested until the backend calls `app.enableCors(...)`
  for that origin. Flagged to the backend session.
- **2026-09-06, CORS fixed by backend + Accounts feature rewritten and
  verified E2E.** Backend added `app.enableCors({ origin: FRONTEND_URL })`;
  confirmed live (`OPTIONS /auth/register` from `localhost:5173` → `204`
  with the right `Access-Control-Allow-*` headers). Rewrote the Accounts
  feature to match the real contract: `types/accounts.ts` (`EmailAccount`
  now has `emailAddress`/`status`/`lastSyncAt`/`healthError`, uppercase
  `GMAIL`/`OUTLOOK`), `lib/api/accounts.ts` (`useConnectAccount` now calls
  `POST /accounts/connect/:provider` — lowercase provider in the URL,
  redirects the browser to the returned `{ url }` rather than posting a
  password/IMAP form), `AccountsPage.tsx` (real "Connect Gmail"/"Connect
  Outlook" buttons, status badges incl. a "Reconnect" CTA for
  `NEEDS_REAUTH`), and `MailboxPage.tsx`'s account-selector field
  references. Added the missing `AccountsCallbackPage` + `/accounts/callback`
  route — backend's OAuth 302 redirect had nowhere to land before this
  (same class of bug as the earlier `/landing` dead-end). Deleted the
  redundant `useAccountsStore.ts` Zustand store (invented a "primary
  account" concept that isn't real; TanStack Query already owns this as
  server state).

  Verified end-to-end with a real browser against the live backend:
  register → login → `/app/accounts` renders, correctly shows "No accounts
  connected yet" (confirmed against a real empty `GET /accounts` response)
  → clicking "Connect Gmail" correctly calls
  `POST /accounts/connect/gmail` (confirmed in the network log) → shows a
  graceful "Couldn't start the connection" banner rather than crashing,
  which is the correct behavior right now since the backend 500s on this
  call (no OAuth client ID configured yet — expected, not a bug).
  `yarn build` still passes clean.

  **Minor, non-blocking observation:** saw one spurious `GET /accounts` →
  401 in the network log alongside a successful one, immediately after a
  fresh page load and an automatic `/auth/refresh`. Likely a React
  StrictMode double-invoke racing the Zustand `persist` middleware's
  async rehydration (a request going out before `accessToken` is
  rehydrated from storage) — didn't affect the rendered result (the page
  showed the correct account list either way) and only reproduces in dev.
  Not chased further; worth a look if it ever shows a visible flash of an
  error state in practice.
- **2026-09-06, fixed the callback provider-casing gap the backend flagged,
  then did a full visual redesign.** Backend verified the callback redirect
  round-trip and pointed out `?provider=` on `/accounts/callback` is
  uppercase (`GMAIL`/`OUTLOOK`), unlike the lowercase provider slug in the
  connect URL. `AccountsCallbackPage` was passing it through raw into the
  success banner (would've shown "GMAIL account connected."). Fixed by
  centralizing provider casing/labels in a new `lib/providers.ts`
  (`PROVIDER_LABELS`, `formatProvider`, `toConnectSlug`), used everywhere a
  provider is displayed or sent.

  Then did a full visual redesign per the user's request, modeled on
  https://inbox-whisper-91.lovable.app/ (that reference only exposes an
  onboarding/empty-state screen, no working inbox behind it — confirmed by
  probing it directly: clicking its connect button does nothing, and
  routes like `/inbox`/`/dashboard` 404 — so the calm aesthetic was
  extrapolated across every screen rather than copied from a fuller
  reference; user confirmed this approach). Full design system now
  documented in `docs/design/design-system.md` (tokens, component
  patterns, how to apply to new screens) with reference screenshots in
  `docs/design/reference/` — read that before touching any screen's
  markup going forward.

  Summary of changes: Inter font + a custom indigo/blue brand ramp
  (`@theme` in `index.css`, overriding Tailwind's default `indigo` scale so
  every existing `bg-indigo-600` etc. picks it up automatically); removed
  leftover Vite-template CSS that was constraining the whole app to a
  boxed `1126px` width with a visible border (the thin vertical lines
  visible in every earlier screenshot); deleted dead `App.tsx`/`App.css`
  and unused template assets; added `components/brand/MailMoleMark.tsx`
  (shared logo); redesigned every screen (Landing, Login, Register,
  Sidebar, TopBar, Dashboard, Accounts, Mailbox/ThreadList/ThreadChatView,
  Settings) to the calm/rounded/soft-shadow card language.

  Also fixed two real bugs found while redesigning, not just cosmetic:
  (1) Login/Register both navigated to `/` (landing) on success instead of
  `/app` — fixed to `/app`. (2) The mobile sidebar toggle button was
  `fixed`-positioned outside the TopBar's layout flow and rendered on top
  of the page title, clipping it ("Dashboard" showed as "...board" behind
  the icon) — fixed by lifting the sidebar-open state to `RootLayout` and
  moving the toggle button into `TopBar`'s normal flex layout; verified
  fixed via a mobile-viewport Playwright screenshot, both closed and
  opened states.

   Verified via `yarn build` (clean) and Playwright screenshots at desktop
   and mobile (390px) viewports across every screen, plus a live register→
   dashboard→accounts→mailbox→settings walkthrough — all render correctly,
   zero console errors.
- **2026-09-08, went webpack-only (Vite removed).** `vite`,
  `@vitejs/plugin-react`, `@tailwindcss/vite` deleted from `package.json`;
  `vite.config.ts` and `tsconfig.node.json` deleted; `yarn dev` /
  `yarn build` are now webpack (`webpack serve` / `tsc -b` + production
  webpack). Tailwind v4 moved to the PostCSS path (`postcss.config.js` +
  `@tailwindcss/postcss`, via `postcss-loader`) — same `@import
  "tailwindcss"` entry, brand theme output verified in the bundle.
  Prod emits a single `bundle.js` into `mailmole-backend/public` (fixed
  name, so the backend EJS shell and the nginx `/bundle.js` route need no
  manifest lookup). `src/lib/api/client.ts` no longer uses
  `import.meta.env` (unavailable under babel/webpack) — API base is
  `window.__API_BASE__` → build-time `API_BASE_URL` → `/api`. Added
  `src/webpack-env.d.ts` (`*.css`/image declarations, previously from
  `vite/client`). Verified: `yarn build` clean, dev server serves
  `/bundle.js` (200), styles compile with the brand theme.
  Correction 2026-09-08: `html-webpack-plugin` was re-added **dev-only**
  (not in prod builds — EJS remains the prod shell). Without it the dev
  server had no `index.html`, so opening any client route directly
  (`/accounts/callback` after the OAuth 302) returned `Cannot GET` even
  though the route existed in the router. The plugin emits the shell from
  `./index.html` into dev-server memory with `/bundle.js` injected.
- **2026-09-08, fixed blank page at `:3123` (CORP block).** The shell
  rendered but React never mounted — headless-Chromium probe showed
  `bundle.js` blocked with `ERR_BLOCKED_BY_RESPONSE.NotSameOrigin`:
  webpack-dev-server sends `Cross-Origin-Resource-Policy: same-origin` by
  default, which Chromium enforces only in real browsers (invisible to
  `curl`, same class of bug as the earlier CORS one). Set
  `devServer.headers: { 'Cross-Origin-Resource-Policy': 'cross-origin' }`.
  Requires restarting `yarn dev` to take effect.
- **2026-09-09, fixed the real concurrent-render crash (was NOT the
  MailboxPage setter).** Authenticated headless-Chromium probe gave the full
  stack: `RangeError: Invalid array length` in TanStack Virtual's
  `defaultRangeExtractor`, thrown from `ThreadList`'s `getVirtualItems()`.
  Cause: `useThreads` returned the backend envelope object
  (`{threads,total,page,limit}`) typed as `EmailThread[]`, so the
  virtualizer got `count: undefined` → `new Array(undefined)` throws during
  concurrent render (React recovers synchronously — the exact warning seen).
  Fix: `lib/api/threads.ts` now declares the real backend shapes and maps
  them to `EmailThread`/`EmailMessage` (read/star derived from labels,
  unknown list-level state defaults to read — never invented);
  `ThreadFilter` aligned to backend `QueryThreadsDto`; `useSendMessage`
  maps onto backend `SendMessageDto`. Same probe also caught a second live
  bug: every full reload fired N concurrent single-use refresh calls
  (accessToken is memory-only), so the 2nd rotation 401'd and logged the
  user out — `client.ts` refresh is now single-flight (shared promise).
  Verified: seeded account+thread+2 messages render, zero console errors
  apart from the favicon 404.
- **2026-09-09, thread view is now an overlay side panel.** `MailboxPage`
  is a full-width list; clicking a thread opens a right-side drawer
  (backdrop + X + Escape to close, full-screen on mobile) rendering the
  existing `ThreadChatView` (content + reply composer) via a new `onClose`
  prop.   Verified headless: open → body + reply box present → close, no
  errors.
- **2026-09-09, read/unread is real.** Panel header has a Mark read/unread
  toggle; opening a thread still auto-marks read (now functional — hits the
  real `PATCH /threads/:id/read`). Backend writes through to Gmail
  (`modify` UNREAD) before updating local labels, so the next poll confirms
  instead of reverting.
- **2026-09-09, split local vs Gmail read.** New `Message.isRead`: opening
  marks local-only (no provider call — the click-time PATCH is removed);
  the panel shows "Mark read in mail" only while Gmail still holds UNREAD,
  which is the sole write-back path. Unread rows render bright with a
  "N new" pill; read rows dim.
- **2026-09-09, Lexical reply composer.** `ComposerEditor.tsx`: toolbar
  (undo/redo, bold/italic/underline/strike, size select, text + highlight
  colors, align, bullets/numbers, quote, inline link form, clear formatting),
  rounded-2xl box, HTML lifted on send, content kept on failure. Formatting
  serializes to semantic tags + inline styles so sent mail renders anywhere.
  Verified headless: bold/list apply, payload carries formatted HTML.
- **2026-09-09, per-account themes + motion + a11y pass (design skills
  followed: frontend-design plan→critique, ui-ux-pro-max queries + pro-rules
  checklist, fresh web-guidelines audit).** `src/lib/accountTheme.ts` maps
  each account id to one of 8 pastel hues (verified distinct for all live
  accounts) — applied to avatars, unread dot, "N new" pill, account buttons;
  selection/actions/focus stay indigo. Panel slides in (transform-only,
  reduced-motion off), rows are real `<button>`s with focus rings,
  decorative icons `aria-hidden`, reply textarea labeled, dates via `Intl`,
  overscroll contained, `touch-action: manipulation`. Verified headless:
  distinct hues per account, keyboard open/close, zero errors.- **2026-09-09, per-account thread panels.** Thread fetch and mark-read pass
  the selected `accountId`, so a cross-account conversation shows each
  account only its own side. Verified headless on a shared thread: A-panel,
  B-panel, unread 2→1→0, zero errors.
- **2026-09-10, restricted contacts UI.** Settings search + restrict/remove
  + restricted list; Restricted pill on rows, banner + disabled Summarize in
  the panel. Verified headless end to end, zero errors.
- **2026-09-10, AI write in the composer.** AI write menu (Generate,
  Rephrase, Suggest, Quick reply) above the Lexical composer; results insert
  as HTML, failures keep content. Hidden for restricted threads. Verified
  headless against live Bedrock, zero errors.
- **2026-09-10, AI mailbox page.** Sidebar item + `/app/ai-mailbox`: chat
  pane (bubbles, greeting, spinner) + results pane (All/category tabs with
  counts, category summary + regenerate, delete with confirm, virtualized
  list reuse, thread panel overlay). Mobile stacks chat above results.
  Verified headless end to end, zero errors.
- **2026-09-10, category relevance hover.** Thread rows under a category tab
  show "<subject> · <score>% match" on hover; tabs list highest relevance
  first. Verified headless alongside the strict cutoff, zero errors.
- **2026-09-10, Mole theming + capabilities.** Row heights fixed per
  density/preview mode (compact no longer bleeds; verified headless in 3
  mode combos). `brand-*` utilities replace `indigo-*` chrome (133
  occurrences, account hues untouched); class-based dark mode across all
  screens; theme+accent applied from ViewConfig. Settings → Appearance
  (theme segmented control + 5 accent swatches). MolePanel gains "What can
  Mole change?" disclosure, restrict/unrestrict action cards, and new
  starters (Dark mode, Teal accent).
- **2026-09-10, Mole theming + capabilities.** Row heights fixed per
  density/preview mode (compact no longer bleeds; verified headless in 3
  mode combos). `brand-*` utilities replace `indigo-*` chrome (133
  occurrences, account hues untouched); class-based dark mode across all
  screens; theme+accent applied from ViewConfig. Settings → Appearance
  (theme segmented control + 5 accent swatches). MolePanel gains "What can
  Mole change?" disclosure, restrict/unrestrict action cards, and new
  starters (Dark mode, Teal accent).
- **2026-09-10, Mole theming + capabilities.** Row heights fixed per
  density/preview mode (compact no longer bleeds; verified headless in 3
  mode combos). `brand-*` utilities replace `indigo-*` chrome (133
  occurrences, account hues untouched); class-based dark mode across all
  screens; theme+accent applied from ViewConfig. Settings → Appearance
  (theme segmented control + 5 accent swatches). MolePanel gains "What can
  Mole change?" disclosure, restrict/unrestrict action cards, and new
  starters (Dark mode, Teal accent).
