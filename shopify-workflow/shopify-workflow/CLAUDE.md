# CLAUDE.md

This file is the project instruction template. On harnesses that load `AGENTS.md` first, copy the sections below into `AGENTS.md` or add a one-line `AGENTS.md` that says "Follow `CLAUDE.md`".

This file provides guidance to the agent when working with code in this repository.

<!--
TEMPLATE. Fill in every <placeholder> and delete these comments.
The skills and agents in .claude/ read "Project config", "Architecture rules" and
"Shared helpers" below instead of hardcoding a stack, so keep those headings as they are.
Write "n/a" for anything the project doesn't have (e.g. no DB, no sign-in).
-->

## Layout

<Product name>: <one sentence on what it is and who uses it>. <Backend> in `<backend dir>`, <frontend> in `<frontend dir>`, <DB> schema in `<migrations dir>`.

Project docs live in `docs/`:

- [docs/PRD.md](docs/PRD.md): product scope, roles, business rules, out-of-scope list. Check it before adding a feature; update it when scope or rules change.
- [docs/DESIGN.md](docs/DESIGN.md): all UI work follows it. Read it before building or restyling any screen, and use its tokens rather than framework defaults. Create it with `/design-md-planner`.
- [docs/PERMISSIONS.md](docs/PERMISSIONS.md): endpoint × role access matrix, the authorization spec. Any change to who can call what must update it in the same commit.
- [docs/decisions/](docs/decisions/README.md): one file per deliberate decision. Read the relevant one before changing that area. To reverse one, add a superseding decision instead of silently undoing it.
- [docs/FILEMAP.md](docs/FILEMAP.md): file-by-file map. Update it whenever files are added, moved, or removed.
- [docs/LEARNINGS.md](docs/LEARNINGS.md): failure log and promoted Rules. Read the Rules before starting work.
- [docs/CHANGELOG.md](docs/CHANGELOG.md): see Git workflow.

New project docs go in `docs/`. Only `README.md` and `CLAUDE.md` stay at the root.

## Project config

Read by `/orchestrator`, `/test-planner`, `/prototype`, `/review-ui`, `/adversarial-loop` and the agents. Every command runs from the repo root.

### Domain

- **Domain:** <e.g. online store admin: products, orders, customers, discounts>
- **Roles:** <e.g. `owner | staff | customer`>. Most privileged first.

### Paths

| Key | Path |
|---|---|
| Backend source | `<e.g. apps/api/src>` |
| API routes | `<e.g. apps/api/src/routes/>` |
| Pure logic modules | `<e.g. apps/api/src/lib/>` |
| Migrations | `<e.g. prisma/migrations/>` |
| Pages (signed-in) | `<e.g. apps/web/app/(app)/>` |
| Pages (public) | `<e.g. apps/web/app/>` |
| Components | `<e.g. apps/web/components/>` |
| Shared types | `<e.g. apps/web/lib/types.ts>` |
| Global styles / tokens | `<e.g. apps/web/app/globals.css>` |

### Commands

| Key | Command |
|---|---|
| Dev server | `<e.g. npm run dev>` |
| Unit tests | `<one file: e.g. npx vitest run <file>>`, files at `<e.g. apps/api/test/unit/<module>.test.ts>` |
| API tests | `<one file: e.g. npx vitest run <file>>`, files at `<e.g. apps/api/test/api/<feature>.test.ts>` |
| All tests | `<e.g. npm test>` |
| Lint | `<e.g. npm run lint>` |
| Type-check | `<e.g. npx tsc --noEmit>` |
| Build | `<e.g. npm run build>` |
| E2E tests | `<e.g. cd apps/web && npx playwright test e2e/<feature>.spec.ts>`, specs at `<e.g. apps/web/e2e/>` |
| DB status | `<e.g. docker compose ps db>` or n/a |
| DB start/reset | `<e.g. docker compose up -d db && npm run db:reset>` or n/a |
| Health check | `<e.g. curl -s localhost:8000/health>` |

### URLs and sign-in

- **Web URL:** `<e.g. http://localhost:3000>`
- **API URL:** `<e.g. http://localhost:8000>`
- **Sign-in path:** `<e.g. /login>` or n/a
- **Automated sign-in:** <how a script can sign in as each role without a human, e.g. "seeded users owner@test.dev / staff@test.dev, password `test`", or "demo-login buttons on /login when DEMO_MODE=true", or "none: sign in manually">
- **Acting as a role in API tests:** <e.g. "override the `currentUser` dependency with a fixture user"; never mint real tokens>

## Architecture rules

<!-- Hard rules. The adversarial-reviewer treats any violation as a BLOCKER, so only list things that are really non-negotiable. Examples: -->

- <e.g. All authorization is checked server-side in the API; the client never talks to the DB directly.>
- <e.g. Validation lives in DB constraints; the API maps constraint errors to 409/422 instead of pre-validating.>
- <e.g. State transitions use conditional updates; no matching row → 409.>
- <e.g. Calculation logic lives in pure modules with no I/O, so it's unit-testable.>
- <e.g. Incoming webhooks are verified by signature before any processing.>

## Shared helpers

<!-- Helpers new code must reuse rather than re-implement. The reviewer flags duplicates. -->

- `<helper>` (`<path>`): <what it's for>

## Instructions live in the repo, not in memory

Do not save project preferences, workflow rules, or lessons to Claude's personal memory. Memory is per-machine and invisible to teammates. When the user gives an instruction that should persist, write it into this file, or into the relevant file in `docs/`, and commit it. If a memory entry conflicts with this file, this file wins.

## Git workflow

Commit as you work. After each feature or fix is implemented and its checks pass:

1. Add an entry under `## [Unreleased]` in [docs/CHANGELOG.md](docs/CHANGELOG.md) (`Added` / `Changed` / `Fixed` / `Removed`), written for someone reading what changed, not how.
2. Update [docs/FILEMAP.md](docs/FILEMAP.md) if files were added, moved, or removed, and [docs/PRD.md](docs/PRD.md) if scope or business rules changed.
3. Commit: stage only the files that belong to that feature, one commit per feature, with a message describing what the feature does. Don't push unless asked.

Several Claude sessions may work in this repo at once. Stage files by path, never with `git add -A`. Edit shared docs with targeted edits, never full rewrites. Before any commit, check that no secrets are staged.

`/orchestrator` runs are the exception to "one commit per feature". They commit every step on a `feat/<slug>` branch, and the result lands on the base branch as one squashed commit after the human review. See `.claude/skills/orchestrator/SKILL.md`.
