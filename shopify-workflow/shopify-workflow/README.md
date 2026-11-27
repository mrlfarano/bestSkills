# Claude Code workflow setup

A stack-agnostic set of hooks, skills and agents (in `.claude/`) plus templated project docs. Together they let Claude Code build a whole feature on its own: it plans the work in checkpoints, writes the tests and prototypes, builds each checkpoint, and runs every checkpoint through three gates before moving on. You get asked twice: once to approve the plan, and once to review the finished app.

## Install into your project

This folder is the kit. Copy it into a project; don't work inside it. Three things go into your project: `.claude/`, `docs/` and `CLAUDE.md`.

**1. Copy without overwriting anything you already have.** From this folder, with `TARGET` set to your project root:

```bash
TARGET=/path/to/your/project
cp -Rn .claude docs "$TARGET"/          # -n: never overwrite existing files
cp -n CLAUDE.md "$TARGET"/              # skipped if you already have one; see step 3
```

**2. If your project already had `.claude/settings.json`,** `cp -n` skipped it, so the hook **isn't registered yet**. Merge the `hooks` block from this kit's `.claude/settings.json` into yours. If you already have `PreToolUse` or `Stop` entries, add these next to them in the same arrays. Check it with `/hooks` in Claude Code: `checkpoint-gate.py` should be listed under PreToolUse and Stop.

**3. If your project already had a `CLAUDE.md`,** copy these sections from this kit's `CLAUDE.md` into yours: **Project config**, **Architecture rules**, **Shared helpers** and **Git workflow**, plus the list of `docs/` files under Layout. The skills look these sections up by name, so keep the headings exactly as they are.

**4. Add to your `.gitignore`:**

```
.playwright/
```

**5. If your project already had a `docs/CHANGELOG.md` or `docs/FILEMAP.md`,** yours were kept. The workflow only needs the changelog to have a `## [Unreleased]` heading. For the file map, add the workflow's entries (from this kit's `docs/FILEMAP.md`) to yours.

**6. Fill it in:**

1. Make sure the project is a git repo (`/orchestrator` and `/adversarial-loop` rely on branches and diffs).
2. Fill in `CLAUDE.md` → **Project config** (domain, roles, paths, commands, URLs, sign-in), **Architecture rules** and **Shared helpers**. The skills and agents don't assume any stack; they read these sections. Write `n/a` for anything the project doesn't have.
3. Fill in `docs/PRD.md` and `docs/PERMISSIONS.md`.
4. Run `/design-md-planner` to create `docs/DESIGN.md` before any UI work.
5. Check the hook works: `python3 .claude/hooks/test_checkpoint_gate.py` (every line should say `ok`).
6. Run `/orchestrator <feature>`.

**Updating later:** re-copy `.claude/skills`, `.claude/agents`, `.claude/hooks` and `docs/checkpoints/viewer.html` with overwrite (`cp -R`, no `-n`). Never re-copy `CLAUDE.md` or the other `docs/` files: by then they hold your project's content.

## What's in `.claude/`

```
.claude/
├── settings.json              # registers the checkpoint-gate hook (PreToolUse + Stop)
├── hooks/
│   ├── checkpoint-gate.py     # enforces gate order on docs/checkpoints/*.json
│   └── test_checkpoint_gate.py
├── skills/
│   ├── orchestrator/          # /orchestrator: builds a feature end-to-end
│   ├── test-planner/          # /test-planner: plans and writes tests, lowest layer first
│   ├── prototype/             # /prototype: single-file clickable HTML mockup
│   ├── review-ui/             # /review-ui: live UI vs prototype (screenshots + 2 reviewers)
│   ├── adversarial-loop/      # /adversarial-loop: critic vs fixer debate until clean
│   └── design-md-planner/     # /design-md-planner: writes a linted DESIGN.md design system
└── agents/
    ├── checkpoint-planner.md  # splits a feature into ordered checkpoints (JSON)
    ├── adversarial-reviewer.md# hostile read-only reviewer (the critic)
    ├── fixer.md               # answers the critic: fixes or disputes with evidence
    ├── ui-visual-reviewer.md  # screenshot diff: layout, spacing, type, color
    └── ui-behavior-reviewer.md# state/copy/interaction diff
```

## Skills (slash commands)

| Command | Use it for | Example |
|---|---|---|
| `/orchestrator <feature>` | Build a whole feature. Resume after a crash or `/clear` with `/orchestrator resume <slug>`. | `/orchestrator product bundles` |
| `/test-planner <feature>` | Plan and write tests. Anything code can prove gets tested without a browser; e2e tests come last. | `/test-planner discount rules` |
| `/prototype <screen, style>` | Make a clickable HTML mockup in `prototypes/`. | `/prototype order list, dense, neutral` |
| `/review-ui <name>` | Compare the live page with `prototypes/<name>.html`. Reports the gaps and offers fixes. | `/review-ui order-list` |
| `/adversarial-loop` | Critic-and-fixer review of your uncommitted changes (up to 4 rounds). | `/adversarial-loop` |
| `/design-md-planner` | Interview about look and feel, then write `docs/DESIGN.md`. | `/design-md-planner` |

You can also just describe what you want ("build X", "mock up the dashboard", "does the page match the prototype?"). Claude picks the matching skill from its description.

## How `/orchestrator` runs

1. **Preflight:** checks that the dev servers are up and a Playwright sign-in exists, records the git baseline, and switches to `feat/<slug>`.
2. **Plan:** `checkpoint-planner` writes `docs/checkpoints/<slug>.json`, the test plan goes to `docs/test-plans/<slug>.json`, and the prototypes go to `prototypes/`. **You approve, edit, or stop the plan.**
3. **Loop for each checkpoint:** tests → implement → **behavior gate** (unit → API → lint/build → e2e) → **UI gate** (`/review-ui` against the prototype) → **review gate** (`/adversarial-loop`). When a gate fails, a fresh fixer takes the findings, the lesson goes in `docs/LEARNINGS.md`, and the loop restarts from the behavior gate. After 3 failures the checkpoint is split into smaller ones. If a split checkpoint also fails 3 times, the run stops and asks you.
4. **Wrap-up:** runs the full test suites and updates the changelog, filemap and learnings.
5. **App review:** **you try the feature**, then approve (it's squash-merged into your branch, not pushed), request changes, or stop.

Every step gets its own commit on `feat/<slug>`.

## The hook

`checkpoint-gate.py` runs before every `Agent`/`Task`/`Write`/`Edit`/`Bash` call, and again when Claude stops. It makes Claude go through the gates in order:

- Subagent prompts starting with `[checkpoint <slug>#<id> <stage>]` are blocked if an earlier checkpoint hasn't passed, or if the gate before this one hasn't passed.
- Edits to `docs/checkpoints/*.json` are blocked if they would pass a gate out of order.
- Changing those JSON files from Bash is blocked, so every change goes through the check above.
- Claude can't finish a turn while a started checkpoint still has open gates. There are exceptions: the plan has a `"halted"` reason, the stop is a user interrupt or a question to you, or the hook has already blocked 3 times in a row.

The hook does nothing outside orchestrator runs. Its tests:

```
python3 .claude/hooks/test_checkpoint_gate.py
```

## Requirements

- Python 3 (for the hook)
- Node and `npx` (Playwright for `/review-ui`, `@google/design.md` for `/design-md-planner`)
- git
- A Playwright sign-in state for pages behind a login. `/orchestrator` creates it automatically if **Automated sign-in** in `CLAUDE.md` describes a way (seeded test users, demo-login buttons). Otherwise, run this once (`.playwright/` is gitignored):
  ```
  ! npx -y playwright codegen --save-storage=.playwright/auth.json <web URL><sign-in path>
  ```

## Project docs

All of these are templates with `<placeholders>`. The skills and agents read them, so fill them in as the project takes shape.

| File | Purpose |
|---|---|
| `CLAUDE.md` | **Project config** (stack, commands, URLs, sign-in), **Architecture rules** (the critic treats any violation as a blocker), **Shared helpers**, git workflow. |
| `docs/PRD.md` | What the product does. The orchestrator settles ambiguity from here. |
| `docs/PERMISSIONS.md` | Endpoint × role access matrix. The critic checks endpoints against it. |
| `docs/FILEMAP.md` | Where things live. Already lists the workflow's own files. |
| `docs/LEARNINGS.md` | A **Rules** section plus an append-only **Log** of failures. Every worker reads the Rules first. |
| `docs/decisions/` | `README.md` index plus `0000-template.md`. One file per deliberate decision. |
| `docs/CHANGELOG.md` | Gets a new entry at wrap-up. |
| `docs/DESIGN.md` | Not a template. `/design-md-planner` writes it. |
| `docs/checkpoints/viewer.html` | Live plan and progress viewer. `/orchestrator` serves the repo root on `:8765` and opens `/docs/checkpoints/viewer.html?plan=<slug>`. It uses a neutral palette; swap in your DESIGN.md tokens if you like. |

`docs/checkpoints/`, `docs/test-plans/` and `docs/reviews/` fill up with plan JSON and review threads during runs.
