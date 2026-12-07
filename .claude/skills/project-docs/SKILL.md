---
name: project-docs
description: Mandatory docs/plans workflow for mailmole-frontend. Use for EVERY task in this repo — before starting, read docs/ and plans/ for current project state; after finishing any change, update docs/, the relevant plans/ file, and the README.md of any folder/module touched or created.
---

# Project Docs & Plans Workflow

This repo keeps its own state in version-controlled markdown instead of relying on
chat history or memory. `docs/` and `plans/` are the source of truth for "what is
this project and what's happening in it" — treat them as living project memory
that must never go stale. This overrides the default instinct to avoid creating
docs unless asked: in this repo, keeping them current is the explicit job.

## Before starting any task

1. Read `docs/README.md`, then skim the files it indexes — that's the current
   state of the project (what it is, how it's built).
2. Read `plans/README.md` and open any plan relevant to the task — that's what's
   already in progress or decided, so you don't redo or contradict it.

## After finishing any change

1. **`docs/`** — update every file whose description of the project no longer
   matches reality (e.g. `architecture.md`, `overview.md`). Docs describe the
   *current* state, not history — edit in place, don't append a changelog (git
   history is the changelog). Adding a new subsystem? Create a new file under
   `docs/` for it and add it to the index in `docs/README.md`.
2. **`plans/`** — update the relevant plan file: check off finished steps, add
   steps discovered along the way, flip `Status` to `Done` when complete.
   Starting a new initiative or feature? Create a new file under `plans/` and
   add it to the index in `plans/README.md`. Never delete a finished plan — it's
   the historical record of what was decided and why.
3. **Module `README.md`s** — every folder under `src/` (and any other top-level
   module folder) must have a `README.md` explaining what it contains and
   what it's responsible for.
   - Creating a new folder/module: it needs a `README.md` before the task is
     considered done.
   - Meaningfully changing an existing folder's contents: update its
     `README.md` to match.

## File conventions

- `docs/README.md` — index of every file in `docs/`, one line each.
- `plans/README.md` — table indexing every plan file with its current status.
- Plan files use this shape:

  ```markdown
  # <Title>

  **Status:** Planned | In Progress | Done
  **Started:** YYYY-MM-DD
  **Updated:** YYYY-MM-DD

  ## Goal

  ## Steps
  - [ ] ...

  ## Notes / Decisions
  ```

- Module `README.md`s stay short: what the folder is for, and a one-line-each
  list of what's in it. Not a tutorial — a map.
