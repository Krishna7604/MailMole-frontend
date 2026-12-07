# Backend API Contract

Source of truth: `mailmole-backend`'s frozen Phase 1 contract, relayed
2026-09-06 and amended the same day (auth/refresh rotation, OAuth callback
shape, WS reconnection contract — see `plans/phase-1-mvp-unified-inbox.md`
§6.1, §6.2, §6.6, §7, §16 in the backend repo). Backend has not built any of
this yet either (Phase 1 Prisma models/migration are backend's next step) —
both repos are building Phase 1 concurrently against this frozen shape. Any
breaking change to `GET /threads` requires `?v=2` with 2 weeks of dual
support per the backend's plan — don't assume silent breaking changes.

## Envelope

Every success response: `{ success: true, statusCode, data, timestamp }`
(backend's global `TransformInterceptor`). Auth via `Authorization: Bearer
<jwt>`.

## Endpoints

```
# Auth
POST /auth/register  { email, name?, password } → 201 { user:{id,email,name}, accessToken, refreshToken }  # auto-login on register
POST /auth/login     { email, password } → 200 { user, accessToken, refreshToken }
POST /auth/refresh    { refreshToken } → 200 { accessToken, refreshToken }  # rotated: old token is single-use, invalidated immediately
GET  /auth/me        → 200 { user }

# Accounts
GET  /accounts → 200 { accounts: [{ id, provider, emailAddress, status, lastSyncAt, healthError }] }
POST /accounts/connect/:provider   (provider=gmail|outlook) → 200 { url }  # frontend redirects browser here
GET  /accounts/callback/:provider?code=&state=  → always 302 to `{FRONTEND_URL}/accounts/callback` (never JSON — no API client mid-redirect)
  success: ?connected=true&provider=gmail&accountId=<id>
  failure: ?connected=false&provider=gmail&error=<code>   # code: invalid_state | provider_denied | exchange_failed | internal_error
DELETE /accounts/:id → 200 { ok:true }
GET  /accounts/:id/health → 200 { id, status:"CONNECTED"|"NEEDS_REAUTH", lastSyncAt, error? }

# Threads
GET /threads?view=inbox|starred|snoozed|archive|sent|trash&q=&from=&tag=&unread=&hasAttachments=&after=&before=&accountId=&page=1&limit=20   # tag = one exact tag
PUT /threads/:id/tags { tags: string[] } → { labels }   # by hand, up to 5; sets tagsAt (the AI is asked only while tagsAt is null)

# Tags
GET /tags → { tags: {id,name,color,count}[] }   POST /tags { name, color? }   PATCH /tags/:id { name?, color? }   DELETE /tags/:id (409 while a tracker uses it)
# name: letters, digits, spaces, & ' _ - (≤40); color: slate|red|orange|amber|lime|green|teal|sky|blue|violet|pink
POST /ai-mailbox/ask { question } → 200 { answer, sources: {threadId,subject,from,date}[], filter: {q?,from?,after?,before?}|null, total, mode: 'ai'|'search' }
GET /trackers → { trackers: Tracker[] }   POST /trackers { name, filter, extractKind: NONE|EXPENSE|DEADLINE|CUSTOM, extractPrompt?, endsAt? }
GET /trackers/:id → { tracker, summary: {line,...}, threads: [{threadId,subject,from,snippet,lastActivityAt,unread,data}] }   PATCH/DELETE /trackers/:id
POST /trackers/:id/viewed   POST /trackers/:id/exclusions { threadId }   DELETE /trackers/:id/exclusions/:threadId   # socket event `tracker:updated { trackerId }`
GET /ai-mailbox/conversations → { conversations: {id,title,lastActivityAt,createdAt}[] } · 503 CHAT_UNAVAILABLE when chat is off
POST /ai-mailbox/conversations → conversation · DELETE /ai-mailbox/conversations/:id → 204
GET /ai-mailbox/conversations/:id/messages → { messages: {turn,role,content|null,failed?,cards?,at}[], hasMore }
POST /ai-mailbox/conversations/:id/messages { content } → SSE: text | reset | cards {kind,threads,filter?} | done {ok,turn,text} | error {code: BUSY|UNAVAILABLE}
GET /ai-mailbox/triage → 200 { sections: { needsReply|bills|waiting|noise: { total, items: TriageItem[] } }, noiseIds[], generatedAt }  # rule-based, see mailmole-backend ai-mailbox README
POST /threads/actions { threadIds[], action: archive|unarchive|trash|restore|star|unstar|read|unread|snooze|unsnooze, until?, accountId? } → { updated[], failed[] }
  filter examples: accountId=..., label=UNREAD, hasAttachments=true, from=cto@...
  → 200 { threads: Thread[] (each with isStarred, snoozedUntil, externalUrl), total, page, limit }
GET /threads/:id → 200 { thread, messages: Message[] (sorted sentAt asc, each with externalUrl), participants: Contact[] }  # 404 if not owned
POST /threads/:id/summarize?force= → SSE `data: {json}`: { type:'text', text } (append) | { type:'reset' } (clear text shown so far: the server is regenerating, or the stream failed midway) | { type:'cached', summary, model } | { type:'error', message }  # streamThreadSummary in src/lib/api/threads.ts
GET /search?q=hello&filter=from:cto&limit=20 → 200 { results: Array<Thread|Message>, total }
POST /messages/send { accountId, to:[], cc?, bcc?, subject, bodyHtml, inReplyTo?, threadId?, attachments?: [{filename,mimeType,contentBase64}] } → 202 { message }  # status SENDING, then WS pushes SENT
GET /messages/:id/attachments/:attachmentId[?inline=1] → 200 stream (Gmail, fetched on demand; needs the bearer token, so the UI fetches a blob)

# Preferences
GET  /preferences → 200 { viewConfig, viewConfigVersion, timezone, retention }
PATCH /preferences { viewConfig: {...} } → 200 { viewConfig }
```

## Realtime

Socket.io, JWT via `handshake.auth.token`, one room per user:

```
thread:upsert   { thread }
message:upsert  { message, threadId }
account:health  { accountId, status, error }
auth:expired    (no payload — connection is about to be dropped)
```

SSE fallback: `GET /stream` for browsers without WS.

### Reconnection contract

The server distinguishes *why* the JWT failed on `handleConnection`:

- **Expired specifically** → emits `auth:expired`, then disconnects.
  Frontend: call `POST /auth/refresh`, reconnect with the new access token,
  silently — no logout, no visible interruption.
- **Invalid/tampered** (bad signature, malformed) → disconnects with no
  `auth:expired` event. Frontend: treat as a real auth failure → force
  logout, don't attempt silent refresh.
- **Any other disconnect** (network blip, server restart) → normal
  reconnect with the existing still-valid token, exponential backoff, no
  refresh call involved.
- If the post-refresh reconnect *also* fails → force logout (the refresh
  token itself is dead).

## Data model

`User`, `Account` (provider: GMAIL|OUTLOOK, status: CONNECTED|NEEDS_REAUTH|
REVOKED|ERROR), `Contact`, `Thread` (subject, participantEmails[],
messageCount, lastActivityAt, snippet, hasAttachments, providerThreadIds[]),
`Message` (threadId, accountId, fromEmail/Name, toEmails/ccEmails/
bccEmails[], subject, snippet, bodyHtml, bodyText, sentAt, labels[],
hasAttachments, status: SYNCED|SENDING|SENT|FAILED), `Attachment` (filename,
mimeType, sizeBytes, storageRef), `UserPreference` (viewConfig JSON — this
is what Mole Chat mutates in Phase 4, so read/write it as one JSON blob from
Phase 1 on, never hardcoded fields).

All PKs are incrementing integers (`BigInt` in Postgres, plain JSON
numbers on the wire — e.g. `threadId: 1147`). Only provider-assigned ids
(`providerMessageId`, `internetMessageId`) stay strings. Every user-owned
record is scoped by `userId` —
a 404 (not a 403) means "not yours or doesn't exist" (IDOR-safe by design).
Frontend should treat 404 on thread/account fetches as generic "not found",
never try to distinguish it from a real not-found.

## Backend environment (for local dev against it)

NestJS 12 on `:3123`, also reachable at `http://mailmole.test` via the
backend's Docker Compose nginx proxy, only if testing against a
locally-running backend. Postgres via Prisma ORM 7.

## Resolved (previously open questions)

All three questions the frontend flagged on 2026-09-06 were answered the
same day and are folded into the sections above: the OAuth callback
redirect shape, refresh-token rotation, and the WS reconnection contract.
Nothing currently open.
