# ExProf settings UI + nav button

**Status:** Planned
**Started:** 2026-09-16
**Updated:** 2026-09-16
**Parent:** `../mailmole-backend/plans/exprof-integration.md` (steps 4, 6)

## Goal

MailMole-side ExProf UI: the Expense-tracking settings section (rules
editor, test-thread preview, link-code generator, extractor status) and
the ExProf sidebar button (same-tab → `EXPROF_URL`).

## Steps

- [ ] **Settings → Expense tracking** — enable toggle, sender allowlist
  chip input, keyword editor, confidence slider, dry-run toggle, "Link
  ExProf account" one-time code display, status (Kafka reachable / last
  published), test-thread picker with parsed-JSON preview.
- [ ] **ExProf sidebar button** — receipt icon, `navigation.ts` entry,
  `EXPROF_URL` build-time default `http://localhost:5174`, same tab.
- [ ] **Verify headless** — edit rules → preview shows parsed JSON → save;
  button lands on ExProf overview, zero console errors.

## Notes / Decisions

- Design system + motion rules from the 2026-09-15 smoothness pass apply
  (skeletons, `role=alert` errors with retry, reduced-motion).
- Viewing expenses needs no extraction — the button navigates even when
  the extractor is disabled.
