# Unslop redesign

Status: Done (2026-12-05)

Goal: make the whole app stop looking AI-generated, without changing features,
copy meaning or section order. Method: the `unslop` skill (heydamir), audit
first, then spacing, color, icons, copy, type, layout, details, visuals, motion.

## Done

- [x] Tokens: neutral `slate` ramp, petrol accent, Geist only, one easing curve,
      neutral shadows (`src/index.css`)
- [x] Shared: `Bezel`, `MagneticLink`, `MailMoleMark`, `Reveal`, `Sidebar`,
      `TopBar`, `RootLayout` (Ask Mole button with a `.keycap` hint)
- [x] Landing (split hero with in-code inbox preview, definition-list
      capabilities, left-aligned closing band), auth shell + 4 auth pages, 404
- [x] Dashboard (no greeting headline, number-only stat cards), accounts,
      settings (removed the empty "More on the way" card)
- [x] Mailbox, thread list, thread chat view, composer, AI mailbox, Mole panel
- [x] Removed SparkleIcon-for-AI, emoji-style glyphs, uppercase tracked labels,
      pill chips, hover scale, `transition-all`, glow shadows
- [x] Fixes found in browser: component classes moved into `@layer components`
      (utilities like `w-auto` now win), pages fill the viewport (`PageTransition`
      is `h-full`), AI mailbox nav icon is no longer a sparkle
- [x] Side panels: new `ui/SidePanel` (thread panels) and `a11y/usePanelFocus`
      (Mole + thread): focus moves in, page scroll locks, focus returns on close;
      scrims are `bg-black/50` (`/70` dark), panels have a hairline left border;
      mobile sidebar drawer is above the scrim and the Ask Mole button, has a
      close button, and closes on navigation
- [x] Side panels animate out as well as in (`SidePanel` owns Escape/scrim/exit); Mole uses `SidePanel`; mobile drawer scrim fades. Dashboard brief items open the thread panel in place instead of navigating to the mailbox.
- [x] Dark mode: composer toolbar and account avatars had no dark variants;
      Gmail "M" on the connect button was 2.8:1. A programmatic WCAG audit of
      dashboard, settings, accounts, AI mailbox, mailbox list, thread panel and
      Mole panel now reports no failures below 4.5:1 (light mode not re-audited)
- [x] Contrast: `text-slate-400` -> 500, `dark:text-slate-500` -> 400

## Follow-ups

- Thread list, thread view and composer were checked only against mocked API
  responses (no real Gmail/Outlook account connected). Landing, auth, 404, dashboard, mailbox shell,
  AI mailbox, accounts, settings and the Mole panel were checked in light and
  dark in a browser on 2026-12-05
- `lib/accountTheme.ts` per-account hues are unchanged (they carry identity)
- Settings accent list still offers indigo-key (now Petrol), violet, teal, rose, sky
