# `lib/ws` — realtime client

Singleton socket.io connection to the backend `EventsGateway`
(`handshake.auth.token` = access token, one room per user).

- `socket.ts` — `connectRealtime` / `disconnectRealtime`, the
  `auth:expired → silent refresh + reconnect` contract from `docs/api.md`,
  and the `useRealtimeStatus` store (`connecting | connected | disconnected`)
  that powers the Live/Reconnecting badge.
- `useRealtime.ts` — mounted once in `RootLayout`; bridges
  `thread:upsert` / `message:upsert` / `account:health` into TanStack Query
  invalidations. Never mount per-page (each mount reconnects).
