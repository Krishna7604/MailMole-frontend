# Mail basics (UI)

Status: Done (2026-12-05). Checked in the browser against the real API with seeded local data; not against a live Gmail account.

- [x] Folder tabs, search across accounts, filters
- [x] Archive, delete, star, snooze, mark unread: per row, bulk and in the thread panel, with Undo
- [x] Attachments: view/download on messages, attach to replies
- [x] Sync health: top banner, per-account status, Reconnect / Sync now, relative last-synced
- [x] Removed the dead `useToggleThreadStar` (called an endpoint that never existed)

Gaps: Outlook has no mail sync on the backend, so the UI says so on the Accounts page. Keyboard shortcuts and custom labels are not built. Light mode not re-audited for the new controls.

## Composer follow-up (2026-12-05)
- [x] Collapsed reply bar; expands to full Gmail-style composer (recipients, Cc/Bcc, subject, full toolbar, emoji, attachments)
- [x] Reply / Reply all / Forward, draft autosave and restore
- Gaps: schedule send, signatures, inline images. Sending was checked only up to validation and the error path (no Gmail account connected).


## Thread layout follow-up (2026-12-05)
- [x] Straight, divided messages with collapse/expand
- [x] Open-in-Gmail on list rows, each message and the toolbar (`externalUrl` from the backend)
- Gaps: links were checked only against fake seeded ids; Outlook has no link.
