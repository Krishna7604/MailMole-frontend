# AI mailbox: triage board

Status: Done (first slice, 2026-12-05). Checked in the browser with seeded local data.

The prompt-made tabs needed the customer to know what to ask. The page is now "Today": mail sorted into Needs your reply, Bills and money (with amount), Waiting on others, Noise (Archive all, with Undo). Rows open the thread panel in place and have Open in Gmail, Snooze, Archive on hover.

- [x] Backend `GET /ai-mailbox/triage` (rule-based, tested)
- [x] `AiMailboxPage` rewritten; old chat + tabs moved to `AskPage` at `/app/ai-mailbox/ask` ("Ask AI" button)
- [x] Thread actions refresh the board

Next: model-assisted classification (cached), due dates, per-section "reply" shortcut, answers with sources in the Ask bar, retire the tab generator.

## Update 2026-12-05: chat sessions + tracker rows

Layout changed at the user's request:
- **Big section:** the assistant chat on Vortex, with chat sessions as tabs on top.
- **Small section:** Today plus the trackers as rows. Picking a row puts Today or that tracker's list into the big section.

Implementation:
- New: `ChatPanel.tsx` and `lib/api/conversations.ts`.
- `AskChat` stays as the fallback when chat is off (503).
- `TrackDialog` gained rule mode (keywords, senders, topics), so Track from a chat answer keeps the assistant's scored search.

Verified in the browser:
- sessions list
- history
- lazy create
- title tab
- failed turns
- Mailbox, then Track (rule mode), then the tracker row and list

Open:
- Live cards from Vortex were not verified; Groq returned `llm_unavailable` during testing.
- Track is unavailable on reloaded answers, because history carries no filter.

## Update 2026-12-05 (later): polish and live verification

Verified live in the browser against Vortex: new chat, streaming, mail cards, Show all, Track, the tracker opening in the chat area, Back to chat, delete, light and dark mode.

Changes:
- Transitions via CSS utilities in `index.css`, all disabled under reduced motion:
  - `animate-view-in` when the big section swaps view
  - `animate-msg-in` for messages and cards
  - `animate-dialog-in` for the Track dialog
  - typing dots while an answer is pending
  - push feedback on buttons
- Fixes:
  - The Track filter was lost when the last cards and `done` events arrived in one chunk.
  - A ghost "No answer" row appeared while a new chat's first answer streamed.
  - The tracker list fallback raced the refetch, so Track opened New chat instead of the tracker.
  - Overflow pushed the tracker list off screen.
- Answers render light markdown (`ChatText.tsx`, built as React elements, never HTML).
- Filters are remembered at page level, so Track survives switching chats. A full reload still loses them; persisting them per turn on the backend is the follow-up.
