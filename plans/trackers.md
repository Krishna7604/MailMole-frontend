# Trackers: ask once, keep the list

Status: Built (2026-12-05), checked in the browser with seeded local data. Not run against a live Gmail sync.

Done: Ask with a reusable filter and Show more into a URL-filtered Mailbox; Track dialog (from chat and from the Mailbox search); tracker tabs with new-mail badges; expense and deadline extraction with a summary line; exclusions with Undo; pause, delete; end dates; due-date, reply-by and unsubscribe chips on Today.
Not yet: migrating the old prompt-made category tabs (their page is still at `/app/ai-mailbox/ask`), editing a tracker's filter in the UI (API supports it), email/push alerts, switching the chat to the Vortex conversations API.

## The problem
Today I ask the AI mailbox for "all mails about Canara Bank" or "what I spent". Tomorrow I want that same list, including mail that arrived since, without asking again.

## The idea in one line
A **tracker is a saved filter plus an expectation**. It matches old and new mail by itself, and it only exists if the user presses **Track**.

## What the user sees

**1. Chat (left side, as today)**
- Ask: "show mails about Canara Bank". The answer shows 3 to 5 mails as cards, with a one-line answer on top.
- **Show more** opens the Mailbox with the same filters applied (shown as chips on top, so they can be edited).
- **Track** button under the answer. It shows only when the answer has a reusable filter and at least one match: topic ("expenses"), sender ("everything from Sam"), "my recent mail from X". It does not show for one-off facts ("when is my flight?") or "nothing found".

**2. Track dialog (small, 4 questions)**
- *What* — the filter, prefilled from the answer and editable: sender, words, accounts, date range.
- *Until when* — Forever / 1 month / 3 months / pick a date.
- *What do you want from these mails* — Just list them / Expenses (amount, who, date) / Deadlines (due dates) / Something else (a sentence).
- *Name* — prefilled, e.g. "Canara Bank".

**3. Trackers (right side, replaces the old prompt-made tabs)**
- Tabs: **Today** (the board built last) then one tab per tracker, each with a "3 new" badge.
- A tracker tab shows: a summary line ("INR 3,420 across 7 mails this month"), the extracted rows (date, who, amount), then the mails.
- Each mail has a checkbox to **exclude** it from this tracker (wrong match). Exclusions are remembered.
- Pause, edit, delete; ends on its date (history stays, new mail stops matching).
- The same Track button also appears on the Mailbox filter bar, so any search can become a tracker.

## How it works
- **Model:** `Tracker` (user, name, filter json, extractKind, endsAt, status, lastViewedAt), `TrackerExclusion` (tracker, thread), `TrackerItem` (tracker, message, extracted data json).
- **Matching:** at read time, with the same SQL filter builder the Mailbox uses (`buildThreadWhere`), minus exclusions, inside the tracker's dates. New mail shows up on its own, with no model call per read.
- **Extraction:** when a message is synced, check active trackers and extract the data once, then store it. Expenses and deadlines use the rules already built (amounts, due dates). "Something else" uses a model, only for matched mail, never restricted contacts. On creation, backfill the latest 200 matches.
- **Ask API:** `POST /ai-mailbox/ask` returns `{ answer, sources, filter, total }`. `filter` is what Show more and Track both use.
- **Trackers API:** `GET/POST /trackers`, `GET/PATCH/DELETE /trackers/:id`, `POST/DELETE /trackers/:id/exclusions`.
- **Mailbox:** filters move into the URL (`?q=&from=&after=&before=&label=`), so Show more is just a link and filters survive refresh.
- **Privacy:** restricted contacts are skipped by chat and extraction. Nothing is tracked unless the user presses Track.

## Phases
1. **Ask with a real filter.** Ask endpoint, answer cards, Show more into a URL-filtered Mailbox.
2. **Track + list.** Dialog, tracker CRUD, tabs with "new" badges, matching by filter.
3. **Extraction.** Expenses and deadlines, summary line, exclusions.
4. **Lifecycle.** Expiry, pause, edit, "Track this search" in the Mailbox, retire the old category tabs.

## Already done that this uses
Triage board (Today), due-date, amount and reply-by extraction, unsubscribe-link finder in the triage code (written, not yet tested), thread panel, snooze and archive.

## Decisions I'm assuming (tell me if wrong)
- The Today board stays as the first tab on the right.
- New-mail alerts are an in-app badge for now (no email or push).
- The old prompt-made category tabs are migrated into trackers, then removed.
