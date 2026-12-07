# Initial Frontend Setup

**Status:** Done
**Started:** 2026-09-05
**Updated:** 2026-09-05

## Goal

Stand up the React frontend scaffold as a sibling to `mailmole-backend`, with
the same docs/plans discipline already in place on the backend.

## Steps

- [x] Scaffold via `npm create vite@latest mailmole-frontend -- --template react-ts`
- [x] Switch package management to Yarn (removed `package-lock.json`, ran
      `yarn install` to generate `yarn.lock`)
- [x] Verified `yarn build` works
- [x] `git init` (no commit yet — left for the user to make explicitly)
- [x] Set up `docs/`, `plans/`, and the `project-docs` skill (mirrors
      `mailmole-backend`'s setup)

## Notes / Decisions

- No official Vite/React equivalent of the auto-installed
  `nestjs-best-practices` skill (the one `mailmole-backend` got for free from
  the Nest CLI scaffold) — nothing to mirror there. Flagged to the user;
  a curated React best-practices skill would need to be authored from
  scratch if wanted, not fetched from an official source.
- Product scope (what the frontend actually shows/does) is not yet defined —
  no routing, state management, or API client added yet. Next step is to
  plan that once it's shared, as a new file in `plans/`.
