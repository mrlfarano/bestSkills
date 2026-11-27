# Karpathy Loop for Claude Code

A drop-in set of Claude Code skills and an agent that build your app's features with
Karpathy's loop: write the checks first, lock them, then let an agent change, score, keep
or undo, round after round, until every check passes. Plus an **auto loop** that watches
how each run went and rewrites the loop's own instructions, so the next feature doesn't
repeat the same mistakes.

Works on any project with git and Node. Checks can be written for Vitest, Jest or pytest
out of the box, and any test runner that writes JUnit XML can be added.

---

## The idea

Andrej Karpathy's **autoresearch** let an agent improve a model on its own for two days
(about 700 experiments, 20 real improvements). It worked because of three files:

| autoresearch | This kit | Who can change it |
|---|---|---|
| `train.py`: the one file the agent edits | your app's code | the agent |
| `prepare.py`: scores each attempt | `score.mjs` + the locked checks in `checks/` | nobody but you |
| `program.md`: how to run each round, in plain English | `program.md` | you (fixed rules) and the auto loop ("How to work") |

Every round is one experiment: make one change, run the score, keep it if the score went
up, undo it if not. The agent can't touch the scorer, because then it could make the score
easier instead of making the app better.

## Do you need a loop at all?

A loop is worth setting up only when the task has all four of these:

1. **You repeat it.** Setup takes time; you only get it back by building feature after
   feature. For a one-off job, one good prompt is enough.
2. **You have the usage for it.** Every round re-reads the project and tries a fix, even
   the rounds that fail. A long loop on a small plan hits the limit before it's done.
3. **It can be checked without a human**, by checks that give a clear score.
4. **The agent can run what it built** and see what breaks, so it knows what to fix next.

Use it for one feature at a time, or for a simple version of the app the checks can
verify. Don't build a whole app in one loop and call it done.

---

## What's in here

```
.claude/
├── settings.json                  # blocks the agent from editing the scorer and the checks
├── agents/
│   └── feature-builder.md         # the inner loop: builds one feature, fresh context each time
├── skills/
│   ├── project-context/SKILL.md   # memory bank for your app (fills itself in on first run)
│   ├── build/SKILL.md             # /build    → one pass of the loop per feature
│   ├── autoloop/SKILL.md          # /autoloop → the loop within a loop
│   └── write-checks/SKILL.md      # turns a feature's rules into checks, before any code
└── loop-kit/                      # copied into your project root on first run
    ├── SETUP.md                   # what the first run sets up
    ├── program.md                 # the loop's instructions (Karpathy's format)
    ├── score.mjs                  # the scorer: prints score: X/Y
    ├── approve-checks.mjs         # moves approved checks into the locked folder
    ├── stats.sh                   # rounds / undos per feature from results.tsv
    └── FEATURES.md                # feature list template
```

**project-context.** A skill instead of a big notes file, because only its short
description sits in the context window all the time. The agent knows it's there and loads
the full details only when it's about to change code. It describes what the app does, its
pages, data, conventions and things to avoid, and it grows as the app grows: after every
feature, `/build` and `/autoloop` add what the next feature should reuse.

**write-checks.** Writes the checks *before* the feature exists, so the agent verifies
against something instead of judging its own code. One check per rule, plus the usual
ways that kind of feature breaks, each named as a plain sentence ("shares add up to the
exact total when it doesn't split evenly").

**build.** The main skill. It writes the checks (using write-checks), lists what each one
tests in plain words, and waits for your yes. Then `approve-checks.mjs` moves them into
`checks/`, it commits them, and hands each feature to a fresh **feature-builder**, one at a
time. Every round is logged to `results.tsv`. At the end you get a report.

**autoloop.** Same loop, same feature-builder, same write-checks, run inside a second
loop. After each feature it reads `results.tsv`, looks for problems that keep coming back
(the same fix undone again and again, the same gap in two features, rules that pass their
checks but aren't connected to the app), writes each habit down in `coach-notes.md` with
the rounds that show it, and rewrites the "How to work" part of `program.md`. The next
feature starts from the method that actually worked. If a feature missed something, it
loops on that feature again with a fresh builder.

**feature-builder.** Runs the rounds. Starts fresh for each feature so contexts don't
bleed into each other. It also makes sure the feature is actually usable (the form, the
endpoint, the saved data), not just that the checks pass. The checks only test the rules.

## Three layers that keep the checks honest

1. `approve-checks.mjs` only ever adds checks to `checks/`; it refuses to replace one.
2. `.claude/settings.json` denies edits to `checks/`, `score.mjs`, `approve-checks.mjs`,
   `.scores/`, test runner configs and the settings file itself.
3. The checks are committed before the loop starts, so an undo can't remove them and any
   change to them shows up in git.

The auto loop can't edit the checks either. If it could make them easier, rounds would
stop failing without the habits ever getting fixed.

---

## Install

1. Copy this folder's `.claude/` into your project's root. (It's a hidden folder: in
   Finder press `Cmd + Shift + .` to see it, or run `cp -R .claude /path/to/your-project/`.)
   If your project already has a `.claude/settings.json`, merge the `permissions.deny`
   list into it instead of overwriting it.
2. Open Claude Code in your project.

That's it. The first `/build` or `/autoloop` sets up the rest: git, `program.md`,
`score.mjs`, `approve-checks.mjs`, `stats.sh`, `FEATURES.md`, `checks/`, `drafts/`, the
`.gitignore` lines, a test runner if you have none, a short block in `CLAUDE.md`, and it
fills in project-context from your real code.

## Use

```
/build guest-ordering
/build let guests order food for pickup from the website
/autoloop shared projects, mentions and team focus sessions
/autoloop first            # a group from the table in FEATURES.md
/write-checks next         # only write and lock checks, build later
```

What happens:

1. New features get a name and their rules written into `FEATURES.md`.
2. You see every check in plain words. Go back and forth here: ask for the edge cases you
   know break things (a real email address, the leftover cent, an order that can't be
   filled). This is the only time it stops to ask you anything.
3. You say yes. The checks get locked and committed.
4. Each feature gets its own feature-builder that loops until the score is full (max 10
   rounds). You can walk away.
5. You get a report: scores, rounds, undos, what was added beyond the checks, and with
   `/autoloop`, where the builder went wrong and which habits were added to `program.md`.

Files you'll see appear: `results.tsv` (every round: kept or undone, what was tried, which
checks still fail), `coach-notes.md` (the auto loop's reasoning), `.scores/` (scorer
baselines). `results.tsv` and `.scores/` are git-ignored so undos never delete them.

## Customize

- **Round cap, rules of a round:** edit "Fixed rules" in `program.md`. That section is
  yours; the auto loop never touches it.
- **Habits:** "How to work" in `program.md` starts with three lines and the auto loop
  grows it. You can edit it too.
- **Another test runner:** add it to `runner()` in `score.mjs` (any runner that writes
  JUnit XML). The agent can't edit `score.mjs`; you edit it yourself.
- **Test data:** while scoring, `NODE_ENV=test` and `DB_PATH=:memory:` are set, so your app
  can point itself at throwaway data instead of the real database.

## Notes

- The loop undoes rounds with `git reset --hard && git clean -fd`. Commit or stash your
  own work before you start, or the first undo wipes it.
- Feature names are kebab-case (`guest-ordering`). Check files are named after them:
  `checks/guest-ordering.test.ts` or `checks/test_guest_ordering.py`.
- Breaking an earlier feature's checks scores 0, so later features can't quietly undo
  earlier ones.
