# mailmole-frontend

React frontend for MailMole. Sibling repo to `mailmole-backend`.

## Working in this repo

- Before starting any task, read `docs/README.md` and `plans/README.md` —
  they hold the current project state and active plans.
- After finishing any change, update `docs/`, the relevant file in `plans/`,
  and the `README.md` of any folder/module you touched or created.
- Full workflow: `.claude/skills/project-docs/SKILL.md`.
- Package manager is **Yarn** — use `yarn`, not `npm`.

## Design skills (mandatory for any UI change)

Every task that changes how something looks, feels, moves, or is interacted
with must follow these skills (in `.claude/skills/`), in this order:

1. **Design** — `.claude/skills/frontend-design/SKILL.md`: plan tokens
   (color/type/layout/principles) specific to the brief, self-review the plan
   for generic-default tells, then build, then critique.
2. **Decide with data** — `.claude/skills/ui-ux-pro-max/SKILL.md`: query the
   local search tool for the applicable domain/stack before deciding, and run
   the `references/pro-rules.md` pre-delivery checklist before finishing:
   ```bash
   python3 .claude/skills/ui-ux-pro-max/scripts/search.py "<2-5 term query>" --domain <domain> --stack react
   ```
   Our stack keywords: `--stack react`, `--stack html-tailwind`.
3. **Review** — `.claude/skills/web-design-guidelines/SKILL.md`: fetch the
   fresh guidelines per the SKILL.md, then audit every touched file and fix
   findings (`file:line` format) before declaring the work done.
4. **Sleek (opt-in only)** — `.claude/skills/sleek-design-mobile-apps/SKILL.md`:
   use only when the user explicitly asks for Sleek mobile-app designs. Needs
   `SLEEK_API_KEY` (device flow in the SKILL.md); never start it unprompted.
