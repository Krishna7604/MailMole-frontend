# Information Architecture

Source: product/UX handoff from `mailmole-backend`, 2026-09-06 (source PRD
lives in the backend repo's gitignored `prd/` folder). This is the frontend
UX spec — screens, layout, and design principles.

## Design principles

1. **Chat is the inbox** — thread list = conversation list (WhatsApp/
   Slack-like); traditional list view exists but is deprioritized.
2. **Progressive disclosure** — summary first, full thread on demand, raw
   MIME hidden but reachable.
3. **Actions at proximity** — suggestion chips float near the relevant
   message, not in a global toolbar.
4. **AI chat is ambient** — thread-scoped AI (summarize/draft) plus a
   separate global "Mole Chat" command bar — never blocking the inbox.

## Layout (Web v1)

```
Sidebar (collapsible)
├─ Mole Chat (Phase 4 — leave the slot, don't build)
├─ Inbox (chat)  ← default
│  ├─ Needs Reply / Waiting / FYI (Phase 2 AI ranking — leave slots)
│  └─ All Chats
├─ Custom Tabs (user + AI-created, Phase 4+)
├─ Accounts (Gmail • Outlook • iCloud) with sync health dot
├─ Automations (Phase 3 — leave the slot)
└─ Settings

Main pane
├─ Conversation list — virtualized, 50k+ rows, avatar/name/snippet/time/
│  unread/provider badge/summary tag
└─ Chat view (thread) — bubbles, attachments, suggestion chips, AI draft
   composer (AI parts are Phase 2)

Right rail (contextual)
├─ Thread Summary + Key facts + Citations (Phase 2)
├─ Suggested Actions (Phase 2)
└─ Workflow trigger log (Phase 3)
```

Sidebar nav must be data-driven (not a hardcoded tab list) so Phase 3/4
additions (Automations, Custom Tabs) don't require restructuring.

## Screens

### S1 — Unified Chat List (Phase 1)

Rows = threads, not messages. Shows participant(s), subject preview, last-
bubble snippet (sanitized), time, unread count, provider badge(s). AI
priority badge (🔥 Needs reply / ⏳ Waiting / 🗞️ Newsletter) is Phase 2 —
reserve the row slot now, don't fill it. Default sort `lastActivityAt desc`.
Virtualized (50k+ rows @ 60fps), skeleton loading states, optimistic sync
indicators. Filter pill bar: Unread, From:, Has:attachment, Account:, Label:
— maps directly to the `GET /threads?filter=` DSL in [api.md](./api.md).

### S2 — Thread Chat View (Phase 1)

Bubbles: `fromMe ? right+accent : left+neutral`. Sender avatar + timestamp +
provider badge. Attachments as cards inside the bubble (pdf/image preview;
downloads proxy through the backend — never a direct provider link).
Nested-forward quotes collapse behind "Show quoted". Composer at the bottom,
chat-input style, with a Reply/Reply All/Forward mode switch. AI draft
button, tone selector, and "cite sources" toggle are Phase 2 — build the
composer shell now so those slot in later without restructuring.

### S3 — AI Morning Brief (Phase 2 — do not build yet)

Daily digest: Needs Reply / FYI / Newsletters / Waiting sections, each item
links into its thread.

### S4 — Mole Chat (Phase 4 — do not build yet)

Persistent ⌘K / bottom-left "Ask Mole". Natural-language commands produce a
preview diff of UI changes (Confirm/Tweak/Undo), fully reversible, history
logged. Architectural implication: `viewConfig` must already be read from a
single JSON blob (see [api.md](./api.md#preferences)), not hardcoded fields,
starting in Phase 1.

### S5 — Automations (Phase 3 — do not build yet)

List + node-graph builder (Trigger → Condition → Actions).

### S6 — Accounts & Sync Health (Phase 1)

Connected accounts, scopes granted, last sync time, error states (token
expired → "Reconnect" CTA), per-account retention toggle.

## Responsive / a11y

Tablet collapses the sidebar to a drawer. Mobile PWA uses a bottom tab bar +
chat-list→chat-view stack navigation (not side-by-side). Keyboard nav is
mandatory, WCAG AA contrast, empty states need an illustration + CTA.

## Edge cases to design for

- Duplicate threads across accounts (same message via CC) — backend
  dedupes; UI must never show the same thread twice.
- Huge threads (100+ messages) — windowed pagination + pinned summary.
- Offline/rate-limited sync — stale badge + retry, offline send queue.

## Phase 1 demo script (acceptance bar)

Register/login → connect Gmail → connect Outlook → chat inbox appears with
30d history, no dupes, provider badges → new Gmail mail appears <15s via WS
without refresh → search `from:cto has:attachment` returns correct
cross-account results <400ms → open thread → bubbles render correctly,
attachments inline, quotes collapsed → reply from MailMole delivers via
Gmail and shows in both MailMole and Gmail Sent.
