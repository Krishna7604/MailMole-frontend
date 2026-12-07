# Lib

Library utilities and API clients used across the application.

## API

- `api/client.ts` - Base API client with token handling and refresh logic
- `api/auth.ts` - Authentication API hooks
- `api/accounts.ts` - Account management API hooks
- `api/threads.ts` - Thread and message API hooks

## WebSocket

- `ws/socket.ts` - socket.io singleton (`connectRealtime` /
  `disconnectRealtime`, `auth:expired → silent refresh + reconnect`,
  `useRealtimeStatus` for the Live/Reconnecting badge)
- `ws/useRealtime.ts` - mounted once in `RootLayout`; bridges
  `thread:upsert` / `message:upsert` / `account:health` into query
  invalidations

## Other

- `navigation.ts` - Single source of truth for the top-level nav item list
  (name/href/icon); both `Sidebar` and `TopBar` (for the page title) read
  from it.
- `providers.ts` - `PROVIDER_LABELS`/`formatProvider`/`toConnectSlug` — the
  backend's gmail (lowercase, connect URL only) vs GMAIL (uppercase,
  everywhere else) casing asymmetry is handled here once instead of in
  every component that displays a provider.

- `accountHealth.ts` - maps an account (status, healthError, lastSyncAt) to a level, label, plain-language detail and whether only a reconnect fixes it; `timeAgo`.
- `format.ts` - `formatBytes`.

