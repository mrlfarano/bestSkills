# Make Claude prove it's done: resource pack

The Claude Code team's review process, turned into skills, agents and hooks you can drop into any project. Agents write a lot of code and call the task done; this setup makes them prove it with checks they can't skip, has a separate agent review the work, stops the loop when it stops making progress, and gives you a way to find and undo what still gets through.

Project agnostic: any language, framework or test runner. Nothing assumes a stack; the first run reads your project and fills in its commands. You need git, and Node 20.11+ only to run the two hook scripts. The browser steps (mockups, design checks, `first-time-user`) apply to web apps; APIs, CLIs and libraries use test and command checks instead.

---

## The workflow

```
  rate-risk ──▶ write-evals ──▶ you approve ──▶ review-loop ──▶ first-time-user ──▶ merge
  (Low/Med/High)  (eval.md +                     builder ─▶ verifier ∥ reviewer      (blind agent,
                   mockup.html)                  └── fix ◀── triage ◀──┘              throwaway data)
                                                 stops at 5 rounds, or when stuck
                                                                                        │
                                      something still gets through ──▶ fix-a-bug ◀──────┘
                                      (reproduce, find the commit with git, roll back, fix, add a check)
```

## What's in here

```
README.md                 this file
PROMPTS.md                prompts to have Claude build each piece around your own project instead
REVIEW.md                 template for your review rules (copy to your project root and fill in)
CLAUDE.snippet.md         three sections to paste into your CLAUDE.md
skills/
├── rate-risk/                        /rate-risk        Low / Medium / High            (video §6)
├── write-evals/                      /write-evals      eval.md + mockup.html          (video §3)
│   ├── template.md, rd-template.md, specs-index-template.md
│   └── scripts/shoot.mjs             screenshots at 360/1280 px + measured horizontal scroll
├── review-loop/                      /review-loop      build → verify ∥ review → fix  (video §4, §5, §7)
│   ├── builder.md, verifier.md, reviewer.md
├── first-time-user/                  /first-time-user  fresh eyes on the live app     (video §8)
└── fix-a-bug/                        /fix-a-bug        reproduce, find, undo, fix     (video §8)
.claude/
├── settings.json                     the eval gate hooks (PreToolUse + Stop)
├── evals.config.json                 your project's paths and commands (filled in on first run)
├── hooks/
│   ├── eval-gate.mjs                 enforces the eval workflow; also a CLI: lint / check / status
│   └── first-time-user-guard.mjs     keeps the first-time-user agent blind to your code
└── agents/
    └── first-time-user.md            the blind visitor
```

---

## Install

1. **Copy** this folder's `.claude/` into your project's root, then copy the skills into its `.claude/skills/`:
   ```bash
   cp -R .claude /path/to/your-project/
   mkdir -p /path/to/your-project/.claude/skills && cp -R skills/* /path/to/your-project/.claude/skills/
   ```
   `.claude/` is a hidden folder: in Finder press `Cmd + Shift + .` to see it. If your project already has a `.claude/settings.json`, merge the `hooks` block into it instead of overwriting it.
   The skills refer to their own files at `.claude/skills/<name>/` inside the project, so install them there rather than in `~/.claude/skills/`.
2. **Copy** `REVIEW.md` into your project's root and fill it in. The fastest way is to ask Claude:
   > Fill in REVIEW.md for this project: read CLAUDE.md, the specs and the code, replace every {{…}}, delete what doesn't apply, and show me the result.
3. **Paste** `CLAUDE.snippet.md` into your `CLAUDE.md` (run `/init` first if you don't have one) and replace its `{{…}}`. It adds your MUST NOT TRADE OFF list (the priorities every review grades findings against), the feature workflow, links `@REVIEW.md` so every session and the `/code-review` command load your review rules, and sets up the Git workflow that `fix-a-bug` relies on.
4. **Specs.** The skills expect one folder per feature, named after it, with its requirements in `rd.md`:
   ```
   specs/features/team-invites/rd.md
   specs/features/export-invoices/rd.md
   ```
   No specs yet? `write-evals` writes the `rd.md` for a new feature, or see the first prompt in `PROMPTS.md`. On its first run it also writes `specs/CLAUDE.md`: the rules for writing specs, the invariants your code must keep, and a feature map from code to feature that reviews use to tell which feature a changed file belongs to.
5. **Browser tool.** `npm i -g agent-browser && agent-browser install`. Without it the skills fall back to Playwright scripts, and `first-time-user` uses `npx agent-browser`.
6. **Restart Claude Code** so it picks up the hooks, skills and agent.

The first time you run `/write-evals`, Claude reads your project and fills in `.claude/evals.config.json` (where your specs live, which folders are code, your lint/build/test commands, how to start the app and give it throwaway test data), shows it to you, and asks you to confirm. It also adds `evidence/` to your `.gitignore`. The config ships empty on purpose: it detects your stack instead of assuming one, and no feature can be marked done until the config is confirmed and has real commands in it.

---

## Use

### 1. Rate the risk (video §6)

```
/rate-risk team-invites
/rate-risk                      # the current uncommitted change
```

One question: **what happens to a customer if this breaks?** Only looks wrong → Low. Stops working but nobody loses anything → Medium. A customer loses money or data, gets locked out, or sees someone else's data → High. Auth, payments, permissions, deleting data and personal data are always High. The rating goes into the feature's `rd.md`, and everything after it checks harder for higher risk:

| | Low | Medium | High |
|---|---|---|---|
| Evals | use, failure, quality (+ design) | + regression, security | + at least 3 security checks, one attacking the running app |
| Review loop | reviewer once at the end, cap 3 rounds | verifier + reviewer every round, cap 5 | + a final whole-diff review, first-time-user before merge |

### 2. Write the evals (video §3)

```
/write-evals team-invites
/write-evals let admins invite teammates by email
```

Writes `specs/features/<feature>/eval.md`: every way to use the feature, every way it can fail, what must not break, quality, security and design, each with exact steps and an exact expected result. If the feature has UI it first draws `mockup.html`, a single page with every state and the mobile layout, so you see the design before any tokens go into building it, and the built app gets checked against it.

It lints the eval with the hook until it's well formed, sets it to **In review**, opens the files, and lists every decision it made on its own. Review `eval.md` and the mockup. Ask for changes, or say yes and it's marked **Approved**. Nothing gets built before your yes.

### 3. Build it with the review loop (video §4, §5, §7)

```
/review-loop team-invites
```

The main session orchestrates. Each round, in fresh context windows so nobody grades their own work:

- **builder** builds from `rd.md` (or fixes the fix list), writes the tests, commits the round on `feat/<feature>`;
- **verifier** runs every eval check against a production build in the browser and marks each PASS or FAIL with evidence;
- **reviewer** reads the code against your `REVIEW.md` for what the evals missed.

The loop is tracked in `evidence/<feature>/loop/state.md`. It finishes when `eval-gate check` passes and no P0/P1 is open. It stops and asks you when:

- it hits 5 rounds (3 for Low risk);
- the same problem is still there after two rounds of fixes;
- the number of problems hasn't gone down in two rounds;
- a fix introduced a new P0, or a decision needs you.

Then it offers to **rethink** the approach instead of patching again. Two more rules keep rounds cheap: after round 1 the reviewer only checks what the last fixes changed and never re-reports a known finding; and every finding has a **class** (the kind of mistake), so the builder fixes that kind everywhere, not just where it was spotted.

**Fix it once, at the source (video §5).** When a problem comes back in a later round, the loop matches it to the earlier one. At the end it proposes a one-line rule for the "Rules learned over time" section of `REVIEW.md` and adds it only if you approve, so the next feature doesn't repeat the mistake.

### 4. Test it as a first-time user (video §8)

```
/first-time-user
/first-time-user team-invites
/first-time-user you just joined a team and want to share a file with them
```

Builds the app, starts it on throwaway data (your real data is backed up and restored), and sends the `first-time-user` agent in with nothing but a URL. A hook blocks it from reading your code, specs and files, including through terminal commands, so it only knows what's on screen. You get every place it got stuck (Blocked / Slowed / Confused) with screenshots, its first impression of what the app is for, and a suggested fix for each stuck point. Reports land in `evidence/first-time-user/<run>/`.

### 5. Fix a bug (video §8)

```
/fix-a-bug the invite button does nothing on my phone
```

Reproduces the report in a production build before touching code, and ends with a verdict: Confirmed, Not reproduced, Works as specified, or Known limit. For a confirmed bug it proves the root cause, uses `git log` / `git bisect` to find the commit and feature merge that introduced it, and for P0/P1 offers to `git revert` that merge first so the damage stops in minutes. Then it fixes the cause on `fix/<slug>` with a test that failed before and passes after, adds the bug as a new check in the feature's eval, has a fresh agent confirm it's gone, and merges.

---

## What the hooks enforce

`eval-gate.mjs` runs before every edit and shell command, and when Claude stops:

- **No code edits while an eval waits for your review** (`Draft` / `In review`). "Code" is whatever `codePaths` lists.
- **Evals must be written properly before they reach you.** An eval can't move to `In review` or `Approved` until it lints clean: every check has steps and an observable result, every requirement is covered, and it has the categories its risk needs.
- **Only you can approve.** An eval becomes `Approved` only when your latest message is a clear yes.
- **Approved evals are fixed.** Checks can't be changed or removed and the risk can't change; new checks can be added. To change one, it goes back to `In review` and asks you.
- **No "done" until it passes.** An eval becomes `Passing` and an RD `Shipped` only when `check` passes: every check PASS with evidence, the gate commands (lint, build, tests) green, and all of it newer than the last code change. A final message claiming "done" while it fails is sent back.
- **Specs are edited with Edit/Write**, never shell commands, so the gate sees every change.

Run it yourself any time:

```bash
node .claude/hooks/eval-gate.mjs status                      # every eval, its risk and state
node .claude/hooks/eval-gate.mjs lint team-invites          # is the eval well formed?
node .claude/hooks/eval-gate.mjs check team-invites --run    # run your gate commands, then: does it pass?
```

## `.claude/evals.config.json`

| Key | What it's for |
|---|---|
| `featuresDir` | Where feature folders live (default `specs/features`) |
| `evidenceDir` | Screenshots, loop state, run logs, data backups (default `evidence`, gitignored) |
| `requirementId` | Pattern for requirement ids in `rd.md` (default `REQ-\d+`); every one must be covered by an eval check |
| `codePaths` | Folders and files that count as app code: blocked while an eval is in review, and watched for staleness |
| `gateCommands` | Commands that must all exit 0 for a feature to be done, e.g. lint, build, tests |
| `app.build`, `app.start`, `app.readyPath`, `app.env` | How to run a production build locally; `{port}` is filled in |
| `app.testData.setup` / `restore` | Give a run throwaway data, then put yours back. `{backup}` is a path under `evidenceDir` |
| `mainBranch` | Your main branch |

## Notes

- **Usage.** Every loop round runs three agents, and the verifier drives a real browser. That's why the loop stops on its own, why the reviewer narrows to the latest fixes after round 1, and why Low risk features skip most of it. Rate risk honestly.
- **The built-in `/code-review`** reads your `REVIEW.md` because `CLAUDE.md` imports it. Use it on top of the loop for High risk branches.
- **Hooks are live wherever `.claude/settings.json` is.** If you open this pack folder itself in Claude Code, the gate runs here too; that's harmless, but expected.
- `first-time-user` and the verifier only ever talk to `localhost`. Never point them at production.
- The pack never pushes. Merges happen locally, and only where the skill says so (or after you say yes).
