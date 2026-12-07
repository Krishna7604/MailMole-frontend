# Components

Shared UI components used across the application.

## Layout Components

- `layout/RootLayout.tsx` - Main application layout with sidebar and top bar
- `layout/Sidebar.tsx` - Collapsible sidebar navigation
- `layout/TopBar.tsx` - Top navigation bar with user menu

## Auth Components

- `auth/ProtectedRoute.tsx` - Route protection component for authenticated routes

## UI Primitives

Added 2026-10-06 with the redesign. See `docs/design/design-system.md`
§ Pass 1 and § Pass 2.

- `ui/Bezel.tsx` - Flat raised surface with a hairline edge (rounded-2xl). The
  `inset` prop is kept for call-site compatibility and ignored. App chrome
  uses the `.card` CSS class instead.
- `ui/MagneticLink.tsx` - Link styled as a button (no magnetic physics
  anymore; the name is historical). Variants primary/secondary/ghost, `withArrow`
  is opt-in.
- `motion/Reveal.tsx` - IntersectionObserver scroll-entry: one 400ms fade and
  8px rise. `delay` staggers; `card` is kept for compatibility and ignored.
  Gated behind `js-reveal` on `<html>` so content can't be stranded invisible.
- `ui/SidePanel.tsx` - Modal right-hand panel (scrim, hairline edge, focus and
  scroll handling via `a11y/usePanelFocus.ts`). Slides in and out; it handles
  Escape and scrim clicks itself. `children` may be `(close) => node`: call
  `close` for in-panel close buttons so the exit plays, then `onClose` fires
  to unmount. Used by thread panels (Mailbox, AI mailbox, Dashboard) and Mole.
- `a11y/usePanelFocus.ts` - Moves focus into a panel on open, locks page scroll,
  restores focus on close. Used by `SidePanel`.
- `a11y/SkipLink.tsx` - Skip-to-content link, first tab stop. Public pages
  only; app chrome has its own persistent sidebar nav.

## CSS-only patterns

Defined in `src/index.css`, not as Tailwind compositions — use the class
rather than rebuilding the recipe:

- `.card` - flat panel (hairline inset edge, 12px radius)
- `.lift` - clickable card: hairline darkens on hover, nothing moves
- `.keycap` - mono keyboard-shortcut hint
- `.chip` - small 6px-radius control; override sizing with `!px-*` / `!text-*`
- `.field` - inset form input (matte tray, hairline edge, focus lifts the plate)
- `.btn-primary` / `.btn-secondary` - `btn-primary` is `width: 100%` by
  default, override with `w-auto px-7 py-3` when inline
- `.link-action` - text-only control with a real focus ring
- `.row-hover` - background-only hover for list rows
- `.font-tabular` - `tabular-nums` for counts, dates, amounts

## Brand

- `brand/MailMoleMark.tsx` - Shared logo (flat envelope glyph + wordmark), used on
  Landing, Login, Register, and the Sidebar header. See
  `docs/design/design-system.md` for the design language it's part of.
- `layout/SyncHealthBanner.tsx` - top-of-app line when an account can't sync (Reconnect / Sync now / Details); hidden on the Accounts page.
- `ui/ToastHost.tsx` + `store/useToastStore.ts` - one-at-a-time toasts with an optional action (Undo).

## Tags

- `tags/TagChip.tsx`: one tag as a tinted pill with a color dot. `TagSkeleton` shows pill-shaped shimmer placeholders while the AI tags a thread.
- `tags/TagPicker.tsx`: the "Tags" popover on a thread. It ticks tags, creates them, and renames, recolors or deletes them inline. Escape closes the editor first, then the menu, never the side panel.
- `tags/TagFilterBar.tsx`: the Mailbox's one-tag filter row.
- Colors come from `lib/api/tags.ts` (`TAG_STYLES`: full class strings per palette key, light and dark).

