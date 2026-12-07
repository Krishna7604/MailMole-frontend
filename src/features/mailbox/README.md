# Mailbox Feature

This feature provides the main email viewing interface with thread list and chat view.

## Components

- `MailboxPage.tsx` - Main mailbox page component (account rail + mobile
  switcher, Live/Reconnecting badge, thread side panel with focus return +
  body scroll-lock)
- `components/ThreadList.tsx` - Virtualized infinite thread list (sentinel
  paging, hover/focus prefetch, skeleton + error-retry states)
- `components/ThreadChatView.tsx` - Thread chat view with message rendering
  and reply composer (optimistic send, ⌘↵ to send, scroll-anchor so history
  never jumps, AI pending shimmer, skeleton + error-retry states)
- `components/ComposerEditor.tsx` - Lexical reply composer (capped height
  with inner scroll)

## Mail basics (2026-12-05)

- `MailboxPage.tsx` also owns the folder tabs (Inbox, Starred, Snoozed, Archive,
  Sent, Trash), search box + filters (from, dates, unread, attachments), row
  selection and the bulk toolbar. Any search/filter searches all accounts and
  opens threads unscoped.
- `hooks/useThreadActions.ts` - runs an action with a toast and Undo.
- `components/SnoozeMenu.tsx` - presets + custom time; Escape closes only the menu.
- `components/AttachmentList.tsx` - download / preview (authenticated blob fetch).
- `ThreadList` rows: checkbox, hover quick actions, star mark, snooze time.
- `ThreadChatView`: Archive, Delete, Star, Snooze, Mark unread; attach files to a reply (25 MB total).

## Reply composer (2026-12-05)

- `components/ReplyComposer.tsx` replaces the always-open composer in the thread panel. It starts as one bar (Reply to X, Reply all, Forward) and opens on click. Open: From (read-only), To/Cc/Bcc chip fields, Subject, "Draft with AI", the editor, attachments, and a bottom bar (Send, formatting toggle, attach, emoji, draft state, discard). Reply / Reply all / Forward tabs recompute recipients and subject; Forward starts a new conversation with the original text quoted.
- Drafts autosave to `localStorage` (`mailmole-draft:<threadId>`: recipients, subject, body; not files) and reopen expanded. Cleared on send or discard (two taps). Minimize keeps the draft.
- `components/RecipientInput.tsx` - chips on Enter/comma/semicolon/space/Tab/blur/paste, invalid addresses shown red and block send, suggestions from the address book.
- `components/ComposerEditor.tsx` toolbar: undo/redo, font, size, bold/italic/underline/strike, text color, highlight, align left/center/right/justify, bullets, numbers, indent/outdent, quote, link, clear formatting. Takes `showToolbar`, `initialHtml`, `onHtmlChange`; handle adds `setHtml`, `insertText`.
- `lib/replyDraft.ts` - reply/reply-all/forward math (never includes my own addresses), address parsing, draft storage.
- Not built: schedule send, signatures, inline images, confidential mode (each needs backend or storage work).


## Thread view: straight messages (2026-12-05)
`ThreadChatView` shows messages as one full-width column separated by dividers, not left/right bubbles. Each message has a header (avatar, name and address, "to / cc" line, date); click it to collapse to a one-line preview. A hover icon on each message and on each list row (always visible on touch) opens the matching thread in Gmail in a new tab; the toolbar has the same "Open in Gmail". Only Gmail accounts get links; Outlook and `seed-` ids get none.

`components/MessageBody.tsx` renders a message body in a card. HTML mail goes in a script-less sandboxed iframe (auto-height, white paper card, links open in a new tab) because it is untrusted; before this it was injected raw with `dangerouslySetInnerHTML`. Plain text gets a tinted, theme-aware card.

`components/AttachmentPreview.tsx`: the eye button on an attachment opens a full-screen overlay (portal, z-70, Escape closes only it) instead of a new tab. Images and plain text render inline; PDFs load in the browser's built-in viewer, which prompts for the password of protected files. Other types (Word, Excel, zip) have no preview and keep Download only.

## Tags (2026-12-05)

- **Tag filter**: `components/tags/TagFilterBar.tsx` sits under the search bar. It is a row of the user's tags, each with a color dot and count. Picking one shows only mail with that tag across all accounts (`GET /threads?tag=`). `?tag=` in the URL opens it, and **Track** turns it into a tag tracker.
- **Rows** show up to two colored tag chips plus "+N". While the AI is picking a thread's tags, its row shows pill skeletons: the `['classify']` mutation, read with `useMutationState`.
- **Thread header**: the **Tags** button comes first so it doesn't move, then the chips. The button opens `components/tags/TagPicker.tsx`, where you can tick tags on or off, type to find or create one, and use the pencil to rename, recolor (applies at once) or delete (asks twice). Changes are optimistic. The AI is asked once per thread, only while `tagsAt` is null. Restricted threads are never sent.
