# Product

**Status:** Scope defined (relayed from `mailmole-backend`, 2026-09-06). Phase 1 build starting.

## One-liner

An AI-native unified mailbox — connect every email account you own (Gmail,
Outlook first), see everything as one chat-like timeline, AI triages/
summarizes/drafts/suggests actions/automates, and the UI itself is reshaped
by chatting.

## Vision

"Email should feel like a smart chat with your life's commitments, not a
filing cabinet." Chat-first (not a traditional mail client), entirely
AI-driven (every action has an AI assist), actionable (every message resolves
to a suggested action/workflow).

## Non-goals (v1)

- Not replacing SMTP deliverability — sends via provider APIs (Gmail/Outlook),
  not raw SMTP.
- Not a team shared inbox — single-player first.
- Not building an LLM foundation model.
- Not a calendar/tasks replacement.

## Principles (shape frontend decisions too)

1. **Reversible AI** — every AI action previewable/editable/undoable, no
   silent sends.
2. **Grounded AI** — summaries/drafts cite source spans.
3. **Chat over chrome** — prefer conversation to settings pages.
4. **User-owned data.**
5. **Composable automations.**

## Platform

Web first (desktop-optimized, ≥1280px), mobile PWA next, native later.

## Build phases (mirrors backend)

- **Phase 1 (current):** OAuth connect (Gmail + Outlook), unified chat inbox
  with 30-day history, cross-account thread merge, search/filter, send via
  provider APIs, WS incremental updates (<15s), Accounts/health page. No AI,
  no workflows, no Mole Chat, no IMAP.
- **Phase 2:** AI summarizer/draft, AI Morning Brief (S3), priority badges.
- **Phase 3:** Automations (S5) — trigger/condition/action builder.
- **Phase 4:** Mole Chat (S4) — natural-language UI reshaping via ViewConfig
  patches.

See [ia.md](./ia.md) for screens/information architecture and
[api.md](./api.md) for the backend contract this build is against.
