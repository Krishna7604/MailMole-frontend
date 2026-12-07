# Design System

> **2026-12-05 unslop pass supersedes the visual language below where they
> conflict.** Direction: a mailroom sorting desk (paper, ink, filing labels);
> character exact, plain-spoken, a little dry. What changed: `slate-*` now maps
> to a faint-warm neutral graphite ramp (one ramp for surfaces, borders, text);
> the default accent ("indigo" key, labelled Petrol) is a deep ink teal; Geist +
> Geist Mono only (no Instrument Serif, no italic); weights 400/500; sentence-case
> labels; 8px controls, 12-16px cards; single flat hairline surfaces instead of
> the double-bezel; no gradients, washes, glows, grain, backdrop blur, spotlight
> or pointer-glow; one easing curve (`cubic-bezier(0.22,1,0.36,1)`) with 150ms
> hovers and a single 400ms fade+rise reveal. Removed: `.spotlight`,
> `.texture-*`, `.reveal-card`, `usePointerGlow`. Added: `.keycap`.
> Plan: `plans/unslop-redesign.md`.


**Status:** established 2026-09-06. Revised 2026-10-06 in two passes under the
`redesign-existing-projects` and `high-end-visual-design` skills in
`.agents/skills/`:

1. **Public surfaces** (landing + the four auth screens) — tokens, layout
   archetypes, double-bezel.
2. **Whole app** — every remaining screen: dashboard, mailbox, AI mailbox,
   accounts, settings, sidebar, top bar, thread panel, composer, Mole panel,
   plus the 404 route. See § Pass 2 below.

Both passes are complete; nothing is left half-migrated.

## Pass 1 — public surfaces (landing + auth)

- **Font: Inter → Geist** (plus Geist Mono for figures, Instrument Serif for
  landing display only). Inter is on the skill's banned-font list as the
  default AI choice. The original note here called Inter a deliberate pick;
  that call is now reversed, project-wide.
- **Icons: Heroicons → Phosphor** (`@phosphor-icons/react`). Heroicons is on
  the banned list ("standard thick-stroked" sets); Phosphor Light is the named
  alternative. Every icon in the app now renders at `weight="light"` for one
  consistent stroke weight. Tree-shakes cleanly — verified in the built bundle
  that an imported-but-unused icon name is absent.
- **Double-bezel (nested enclosure)** on public cards: matte outer tray →
  inner plate with an inset top highlight. `components/ui/Bezel.tsx`.
- **Ambient texture:** `texture-wash` (three offset radial gradients, never a
  linear 45° fade) + `texture-grain` (SVG `feTurbulence` noise at 2.8%).
  Both fixed and `pointer-events-none`.
- **Layout archetypes:** landing hero is an editorial split (oversized type
  left, staggered card cascade right; tilt and negative margins dropped below
  `md` where they become touch-target conflicts). Capabilities are an
  asymmetric 12-col bento (7/5, 5/7) — deliberately *not* three equal cards
  in a row, which the audit calls the most recognisable AI-generated layout.

## Pass 2 — whole app

Same tokens, applied to every remaining screen. The vocabulary differs by
density: public surfaces get the full double-bezel, app chrome gets flat
plates on the same elevation scale, because a nested tray+plate per row in a
virtualized list would triple the node count for no gain.

New app-chrome classes (`src/index.css`):

- **`.card`** — flat panel. `shadow-plate` + a hairline inset edge.
- **`.lift`** — adds a 2px hover lift, deepening shadow, brightening edge.
- **`.spotlight`** — a radial border highlight that tracks the cursor.
- **`.chip`** — small pill controls (filters, inline toggles) with spring
  easing and `scale(0.97)` press.
- **`.btn-secondary`**, **`.link-action`**, **`.row-hover`**, **`.field`**.

New motion:

- **`.reveal-card`** — heavier scroll entrance than plain `.reveal`: adds a
  `scale(0.975)` start so cards *settle* into place instead of just fading.
  `<Reveal card>` applies it.
- **`usePointerGlow()`** — publishes `--pointer-x/y` on `<html>` from a
  single passive `pointermove` listener, coalesced to one write per frame.
  `.spotlight` consumes it via CSS, so there is no per-card listener and no
  React re-render. Mounted once in `RootLayout` and once in `LandingPage`.
  Bails out on `(hover: none)` devices.

Per-screen notes worth keeping:

- **Sidebar / account rail** — active nav item gets a 2px accent bar on its
  leading edge plus a `translateX(2px)` on hover. Active state is
  `aria-current`, not colour alone.
- **Thread rows** — deliberately flat, *not* `<Bezel>`. `ThreadList` is
  virtualized and can hold hundreds of rows. Hover is a background shift plus
  a 1px lift; the unread dot scales 1.25×.
- **Send button / ⌘K button** — `scale(1.05)` on hover, `scale(0.95)` on
  press, brand-tinted glow rather than `shadow-md`.
- **Top bar** — `backdrop-blur-xl` over a translucent surface. Blur is only
  ever on fixed/sticky elements, per the GPU guardrail.
- **RootLayout** — `h-[100dvh]`, not `100vh` (iOS Safari viewport jump). The
  `texture-wash` layer sits on an absolute `-z-10` div so it never scrolls.
- **Grey → slate everywhere.** The old code mixed warm `gray-*` with cool
  `slate-*` in the same component; now there is one grey family.

### What did *not* change, and why

- **The left sidebar in app chrome.** The skill suggests dashboards "always"
  have one and recommends top nav instead. MailMole's nav is a sidebar by
  design and `RootLayout` owns its state; switching it is a layout rewrite
  with real regression risk, not a design fix.
- **The `brand-*` accent ramps.** The skill bans multi-accent and purple/blue
  "AI gradients". The ramps are user-selectable chrome, not decoration, and
  nothing about them is gradient-y — they stay.
- **Account identity hues** (`src/lib/accountTheme.ts`) — data, not chrome.
- **Email body HTML** keeps its own colors — it is untrusted provider HTML.

## Origin

Visual direction is modeled on
[inbox-whisper-91.lovable.app](https://inbox-whisper-91.lovable.app/) — see
[reference/inbox-whisper-landing.png](./reference/inbox-whisper-landing.png).
That reference only exposes an onboarding/empty-state screen (no working
inbox/thread view behind it), so the calm, light aesthetic was extrapolated
consistently across every MailMole screen rather than copied from a fuller
reference. [reference/mailmole-*.png](./reference/) are MailMole's own
screens for side-by-side comparison — refresh these whenever a screen's
visual language changes meaningfully.

## Principles

- **Calm over busy.** Generous whitespace, soft shadows instead of hard
  borders, muted secondary text. Nothing shouts.
- **Rounded, not sharp.** Cards are `rounded-2xl`, buttons/badges/pills lean
  toward fully rounded (`rounded-full`) for primary actions, `rounded-xl`
  for nav items and secondary buttons.
- **One accent color.** A single user-pickable brand ramp (`brand-*`
  utilities, default indigo/blue) is the only saturated color in the UI —
  used for primary actions, active nav state, links, and unread indicators.
  Status colors (green/amber/red) are reserved for actual state (connected/
  needs-reauth/error), never decoration.
- **Account identity hues (amendment 2026-09-09, per client request).** Each
  connected account owns one stable hue from a fixed set of 8 pastel pairs
  (see `src/lib/accountTheme.ts` — `accountTheme(accountId)`, hashed, so it
  survives reloads). Used ONLY for account identity: list avatars, unread
  dot, "N new" pill, account-switcher avatars, panel message avatars.
  Selection, actions, and focus rings stay on the brand ramp. Unread rows render as
  bright cards; read rows stay quiet — hue never replaces those states.

## Tokens

Defined in `src/index.css` via Tailwind v4's `@theme`. Don't hardcode hex
values in components — use the Tailwind utility classes below, which pick
these up automatically.

- **Font:** **Geist** (`--font-sans`, swapped from Inter on 2026-10-06), with
  **Geist Mono** (`--font-mono`) for timestamps, counts, and amounts —
  apply `.font-tabular` for `tabular-nums` so columns don't jitter.
  **Instrument Serif** (`--font-display`) is landing-hero only and must not
  appear in app chrome. All three load from Google Fonts via `index.html`.
- **Motion curve:** `--ease-spring` / `--ease-spring-soft`, both variants of
  `cubic-bezier(0.32, 0.72, 0, 1)`. `linear` and `ease-in-out` are banned —
  they read as unconsidered. Pair with `duration-500` on hovers.
- **Elevation:** `shadow-plate` / `shadow-lift` (and `-dark` variants) are
  hue-tinted toward slate, not pure black. `shadow-md` is banned.
- **Brand color:** `brand-*` utilities resolve to CSS vars switched by
  `[data-accent]` on `<html>` (`src/index.css`, `@theme inline`), so the
  whole UI recolors without rebuilding. Five ramps: indigo (default, the
  original MailMole blue), violet, teal, rose, sky. Use `bg-brand-600`/
  `hover:bg-brand-700` for primary actions, `text-brand-600`/`bg-brand-50`
  for links and active states — don't reach for `blue-*` or introduce a
  second accent. Never use `indigo-*` for chrome (account identity hues in
  `src/lib/accountTheme.ts` are the only exception — data, not chrome).
- **Dark mode:** class-based (`@custom-variant dark`, `.dark` on `<html>`
  from the ViewConfig theme). Surfaces: `bg-white`→`dark:bg-slate-900`,
  page chrome `bg-slate-50`→`dark:bg-slate-950`, gray text/borders step to
  the matching slate rung, brand accents gain `dark:` counterparts
  (`dark:text-brand-200`, `dark:bg-brand-950/60`). Email bodies keep their
  own colors (untrusted HTML).
- **Background:** `bg-slate-50` for page chrome (`RootLayout`, auth pages).
  Cards and panels sit on `bg-white` above that.
- **Card elevation:** `shadow-sm ring-1 ring-gray-900/5` — not heavier
  shadows. This is the standard card treatment; see any `rounded-2xl bg-white
  ...` block in `features/*`.

## Component patterns

New primitives (added 2026-10-06), used everywhere:

- **Bezel** — `components/ui/Bezel.tsx`. The double-bezel container. Outer
  tray + inner plate + inset highlight. `inset="sm|md|lg"` controls the gap.
  This is the default card treatment on **public** surfaces. Inside the app
  shell use `.card` instead — see § Pass 2.
- **MagneticLink** — `components/ui/MagneticLink.tsx`. Pill CTA with the
  trailing arrow nested in its own circular chip; chip translates diagonally
  and scales on hover, whole button compresses to `scale(0.98)` on press.
  Variants `primary | secondary | ghost`, sizes `sm | md | lg`.
- **Reveal** — `components/motion/Reveal.tsx`. IntersectionObserver scroll
  entry with a `delay` prop for staggering; pass `card` for the heavier
  scale-in entrance. Use it on every section and card — the skill's
  checklist treats "no element appears statically" as a failure condition.
- **usePointerGlow** — `components/motion/usePointerGlow.ts`. Feeds the
  `.spotlight` border effect. Already mounted in `RootLayout` and
  `LandingPage`; nothing to do at call sites.
- **SkipLink** — `components/a11y/SkipLink.tsx`. First tab stop. Render on
  public pages; app chrome has its own persistent nav.
- **AuthShell** — `features/auth/AuthShell.tsx`. Shared two-column chrome for
  all four auth screens (brand panel left, card right, single column below
  `lg`). Don't re-lay-out an individual auth page.

App-chrome CSS classes — use these instead of rebuilding the recipe as
Tailwind. All in `src/index.css`:

- `.card` — flat panel, `shadow-plate` + hairline inset edge
- `.lift` — 2px hover lift, deepening shadow, `scale(0.995)` press
- `.spotlight` — cursor-tracked border highlight (needs `relative` on the
  element)
- `.chip` — small pill control; `!px-*` / `!text-*` to override sizing
- `.btn-primary` / `.btn-secondary` / `.link-action` / `.row-hover` / `.field`
- `.font-tabular` — `tabular-nums` for counts, dates, amounts
- `.texture-grain` / `.texture-wash` — fixed noise + offset radial background

Older patterns still referenced in a few places:

- **Brand mark:** `components/brand/MailMoleMark.tsx` — the icon badge +
  wordmark combo used on Landing, Login, Register, and the Sidebar header.
  Use this instead of re-implementing the logo inline.
- **Status badges:** `.chip` tinted per state (`bg-green-50 text-green-700` /
  `bg-amber-50 text-amber-700` / `bg-red-50 text-red-700`) — see
  `AccountsPage`'s `STATUS_STYLES`.
- **Provider badges:** small `rounded-lg`/`rounded-xl` pastel squares with a
  single bold letter (M for Gmail, O for Outlook) — see `LandingPage` and
  `AccountsPage`.
- **Nav active state:** `bg-brand-50 text-brand-700` plus a 2px accent bar on
  the leading edge and `aria-current="page"` — see `Sidebar` and the mailbox
  account rail.
- **Empty states:** Phosphor icon at `weight="light"` (`h-12 w-12
  text-slate-300`) + `text-sm font-medium` heading + muted subtext capped at
  `max-w-xs`, centered. See `ThreadList`'s "No threads", `MailboxPage`'s
  "No account selected".
- **Chat/thread view:** messages as left-aligned cards
  (`rounded-2xl rounded-tl-sm` on `.card`) rather than two-sided bubbles,
  since every message here is inbound mail, not a live conversation — see
  `ThreadChatView`. Composer is a pill toolbar + circular send button.

## Layout chrome

- `components/layout/RootLayout.tsx` owns the mobile sidebar open/close
  state and passes it down — `Sidebar` and `TopBar` are controlled, not
  self-contained, so the mobile toggle button lives in `TopBar`'s normal
  flex flow (not fixed-positioned) and never overlaps the page title.
- `lib/navigation.ts` is the single source of truth for the nav item list
  (name/href/icon) — both `Sidebar` and `TopBar` (for the page title) read
  from it. Add a new top-level screen here, not by hardcoding it twice.
- `components/layout/PageTransition.tsx` wraps the outlet in a 150ms
  opacity-only fade per route change (no slide — sliding every page reads
  as generic AI slop).

## Motion (smoothness pass, 2026-09-15; revised 2026-10-06)

Standing rule: motion answers an action, nothing loops on its own. App chrome
keeps the original restraint — the panel slide (200ms, transform/opacity) is
the single orchestrated moment, route changes fade (150ms opacity), rows hover
in 120ms on background-color only, loading shows layout-stable skeletons
(`.animate-skeleton`) shaped like the content rather than spinners where a
shape is known.

Public surfaces are more generous: scroll reveals (850ms, transform + opacity
+ blur, staggered 80ms), hover/press physics on buttons (300–500ms on
`--ease-spring`). Everything animates `transform`/`opacity` only — never
`top`/`left`/`width`/`height` — and everything is dead under
`prefers-reduced-motion` (including Tailwind's `animate-spin`/`animate-pulse`;
see `src/index.css`). `backdrop-blur` is only ever on fixed or sticky
elements, and noise overlays only on fixed `pointer-events-none`
pseudo-elements — both cause continuous GPU repaints on scrolling containers.

## Accessibility floor

Not optional — every screen, new or old:

- A visible `:focus-visible` ring on every interactive element. `outline-none`
  without a replacement ring is a bug.
- A skip-to-content link as the first tab stop on public pages.
- `aria-invalid` + `aria-describedby` wired to inline validation text, and
  errors moved to with `role="alert"` + programmatic focus on submit failure
  (the auth forms do this — keep that pattern).
- `alt` text that describes content, never `alt=""` on a meaningful image.
- Decorative icons `aria-hidden="true"`; icon-only controls get `aria-label`.
- `min-h-[100dvh]`, not `100vh`, for full-height sections — iOS Safari's
  dynamic toolbar makes `100vh` jump.

## Applying this to a new screen

Public surface (landing, marketing, anything auth-like):

0. Check `.agents/skills/redesign-existing-projects/SKILL.md` and
   `high-end-visual-design/SKILL.md` first. They are the checklist this
   section summarises.

Inside `RootLayout` (any `/app/*` screen):

1. Panels are `<div className="card">`. Add `.lift` when the card is a link
   or click target, `.spotlight` (plus `relative`) for feature cards the user
   is invited to explore. Do **not** use `<Bezel>` here — see § Pass 2 for
   why density rules it out in app chrome.
2. Wrap each top-level block in `<Reveal card>`; stagger with `delay`
   (80–160ms steps). The page header gets a plain `<Reveal>`.
3. Buttons: `.btn-primary` (one per screen), `.btn-secondary`,
   `.link-action`. Inline pills and filters: `.chip`.
4. Every icon is Phosphor at `weight="light"`. No Heroicons, no Lucide.
5. Full-height layout containers use `h-[100dvh]`, never `100vh`.
6. Grid choice matters: three equal cards in a row is banned. Use an
   asymmetric bento, a zig-zag, or a horizontal scroll. Below `md`,
   asymmetric spans and tilt/negative-margin overlaps must reset to
   full-width single column.
7. `backdrop-blur` only on fixed/sticky elements (top bar, panel
   backdrops). Never on a scrolling list.
8. Virtualized lists (`ThreadList`) stay flat plates — no per-row bezel, no
   per-row hover transform that costs paint time. `.row-hover`-style
   background shifts only.
9. Reuse `lib/providers.ts` (`PROVIDER_LABELS`, `formatProvider`,
   `toConnectSlug`) for anything provider-related — don't re-invent a
   provider→label map per component.
10. Copy: no "Elevate", "Seamless", "Unleash", "Next-Gen", "game-changer",
    or "In the world of…". No exclamation marks in success states. No
    "Oops!". No placeholder latin text — write real draft copy. Use
    believable names and messy data, not `$100.00` or `99.99%`.
11. Update this file and re-screenshot into `reference/` if the pattern set
    changes.

Public surface (landing, marketing, anything auth-like): same rules, with
`<Bezel>` for cards, `MagneticLink` for CTAs, and `texture-grain
texture-wash` on the page root.
