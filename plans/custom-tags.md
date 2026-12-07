# Custom colored tags

Status: Done (manifest applied by vortex-59, verified live) · Updated 2026-12-05

## Ask
- Each tag has a color.
- Tags are customisable: per thread, and as a list the user can rename, recolor, create and delete.
- A clear skeleton shows while the AI tags a thread.
- The Mailbox has a tag filter.
- The assistant can filter by tag, and trackers can be tag-based.
- Also fixed: the "ResizeObserver loop" overlay error when closing the thread panel.

## Done
- Backend:
  - `Tag` table (name and color per user, ten defaults created on first use).
  - `Thread.tagsAt`, plus a GIN index on `aiLabels`. Migration `20261205170000_add_tags`.
  - The `tags` module: CRUD; a rename carries through to threads, categories and trackers; delete is refused while a tracker uses the tag.
  - `PUT /threads/:id/tags` and `GET /threads?tag=`.
  - The AI labeler picks from the user's tags.
  - `threads.search labels` takes free-text names, resolved case-insensitively.
  - Chat turns carry `userLabels` when the user has custom tags.
  - Trackers support `filter.tag`, and `topics` keep their case.
  - Both Vortex inputs fall back if the manifest refuses them (`400 INPUT_*`).
- Frontend:
  - `TagChip`/`TagSkeleton`, `TagPicker` and `TagFilterBar`.
  - Colored chips in rows, the thread header, TrackerView and the TrackDialog tag toggles.
  - The webpack overlay ignores the harmless ResizeObserver notice.

## Verified after the apply
- The labeler accepts the user's tags and refuses unsafe names (400 INPUT_INVALID).
- The assistant, asked "show my Acme client mails", searched with labels only (`topics=Acme client`) and found the tagged invoice.
