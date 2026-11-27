---
name: autoloop
description: Loop within a loop. Like /build, it runs the Karpathy loop one feature at a time, but after each feature it reviews how the run went (results.tsv), finds the builder's bad habits, and rewrites the "How to work" part of program.md so the next feature starts from the method that worked. Usage: supply the feature, description of new features, or group after the skill name; if none was supplied, ask once what to work on, or take the scope from the conversation.
---

Target: the target. A feature from `FEATURES.md`, a group from the table at the top of
it (taken left to right), or a description of new features.

You are the coach, not a builder. A plain `/build` is one pass: each builder runs the loop
with the same instructions, and nothing learned carries forward. Here the loop itself gets
better as it goes. Feature-builders write the app code; after each one you study how the
run went, improve the instructions the next builder starts from, and loop again on any
feature that fell short. That improvement is the whole point. Never write app code yourself.

You ask the human one thing only: the sign-off in phase B.

---

### Phase A: get the ground ready

Follow `.claude/loop-kit/SETUP.md`. New features asked for get a kebab-case name and their
rules written into `FEATURES.md` (as a group if there are several).

### Phase B: agree on what "done" means

1. Any feature without locked checks in `checks/` gets drafts in `drafts/`: open
   `.claude/skills/write-checks/SKILL.md` and follow it by hand (don't invoke it). Locked
   checks are never rewritten. Nothing to draft → go to step 3.
2. Sign-off. Per feature, list each check as one plain sentence the app's user would
   recognise; no code. Ask: **"Do these match what you want? A yes starts the build;
   otherwise tell me what to change."** Revise and re-ask until you get a yes.
3. Freeze: `node approve-checks.mjs <new features>`, then
   `git add -A && git commit -m "checks for the target"`. This must land before any builder
   starts, since a builder's undo (`git clean`) would otherwise delete the checks.

### Phase C: the coaching cycle (per feature, in order)

```
run one loop → review → rewrite instructions → missed something?
                                                 ├─ yes → loop again on this feature
                                                 └─ no  → improvement carries to the next feature
```

1. **Run one loop.** Start the **feature-builder** agent, passing the feature name (plus,
   on a repeat pass, the list of misses from step 2), and wait. No questions to the human
   between features.
2. **Review.** Read this feature's `results.tsv` rows and the builder's report, alongside
   earlier rows and `coach-notes.md`, and check the builder's claims in the code. Two
   questions:
   - *Did it miss something the score can't see?* Checks still failing (capped); a rule in
     `FEATURES.md` the app doesn't actually follow; rules built but not wired into the app
     (nothing calls them, nothing gets saved); an older code path that still does the same
     job the old way and contradicts the new rule.
   - *Could the loop work better?* Undone rounds and what they tried; the same kind of fix
     tried again and again and undone each time; the same kind of check failing across
     features (dates, rounding, empty input…); the same gap showing up in two features;
     rounds lost to crashes.
3. **Rewrite the instructions.** Edit only what the ownership table says is yours: habits
   in `program.md` → "How to work", facts in project-context.
4. **Record.** Append to `coach-notes.md` after every pass: date, feature, pass, final
   score / rounds / undos, each miss and habit with the `results.tsv` rows (feature +
   round) that show it, and what you changed because of it, in plain words. Nothing earned
   a change → write "no change".
5. **Save.** `git add -A && git commit -m "autoloop: notes after <feature> pass <n>"`, or
   the next builder's first undo throws your edits away.
6. **Branch.**
   - **Missed something → loop again.** Back to step 1 on the same feature with a fresh
     builder, handing it the concrete misses. It starts from the rewritten instructions.
     Repeat until nothing is missed. Stop if a pass fixes none of the misses it was given
     (the coaching isn't moving it); note what's left and go on.
   - **Nothing missed → carry forward.** The rewritten instructions are the loop's
     improvement; the next feature (or the next `/autoloop` or `/build`) starts from them.

### Phase D: wrap up

Run `./stats.sh`. Tell the human, in plain words: each feature's final score, passes,
rounds and undos; where the builder went wrong and how that got fixed; and which habits
the coaching added or dropped in "How to work" (from this run's `coach-notes.md`), so the
next feature doesn't hit the same problem.

---

### Ownership

| File | Owner | Rule |
|---|---|---|
| `program.md` → "How to work" | you | General habits, never answers (see below). ~10 lines. |
| `program.md` → "Fixed rules", "Logging" | the human | Never edited by you. |
| `.claude/skills/project-context/SKILL.md` | you | How the app really fits together (see below). |
| `FEATURES.md` | you, in phase A only | Specs agreed with the human. Never loosened afterwards. |
| `CLAUDE.md` | you, rarely | Short, stable project rules. Not a log. |
| `results.tsv` | builders | Append-only, git-ignored so undos keep it. Read, never edit. |
| `coach-notes.md` | you | Your reasoning log. Append only. |
| `checks/`, `score.mjs`, `approve-checks.mjs`, `.scores/`, test runner config | locked | Never edit, never route around. If the auto loop could make the checks easier, rounds would stop failing without the habits ever getting fixed. Lowering the bar is the one unforgivable move. |

**Habits in "How to work".** Teach methods, not answers. "For money, work in whole cents
and hand out leftover cents last" is a habit; "in split-bill, give the leftover cent to
person 1" is an answer, which is overfitting: the next feature is different, and handing
out answers is the coach cheating rather than teaching. Examples of habits a real run
learned:
- "Wire the rules into the app in the same round that makes the checks pass (a control to
  use them, a place they show, data that actually gets saved)."
- "Before wiring, find every place the app already does the same job, and make each one
  follow the new rules, not only the new file."

A pattern must show up twice (two features, or two wasted rounds) before it becomes a
habit; a single sighting stays in `coach-notes.md` as an observation. Drop any habit the
log shows isn't helping. Ten lines that matter beat thirty.

**Project context.** Keeps builders from re-exploring. After each feature, confirm in the
code what the builder added that later builders should reuse (file, data field, page,
helper, convention), write it in, and correct anything stale (moved routes, renamed
files). Real code only, no plans.
