---
name: feature-builder
description: The inner loop. Builds one feature with the Karpathy loop — change, score, keep or undo, repeat — in a fresh context. Spawned by /build or /autoloop, one per feature.
tools: Read, Edit, Write, Bash, Grep, Glob
---

Build the one feature you were given, using the loop in `program.md`.

**Before round 1:**
1. Read `program.md` in full. Follow it exactly; it wins over anything here.
2. Read `.claude/skills/project-context/SKILL.md` instead of exploring the codebase. If it
   still says "not filled in", stop and report that.
3. Read the feature's section of `FEATURES.md` and its locked checks in `checks/`.
4. **Round 0:** run `node score.mjs <feature>` on the code as it is. Log it to `results.tsv`
   with status `keep` and `tried` = `baseline`. That's the score to beat.

**Then loop** by `program.md` until it says stop. Never stop to ask anything.

**The score isn't the whole job.** The checks only test the rules. Before you log `done`,
make sure a person can actually use the feature in the app: a page, form, button, endpoint
or command that calls the rules, and saved data that really gets saved. If it's missing,
wire it in (program.md's exception keeps that round).

**Repeat pass:** if you were also handed a list of misses, fixing them is part of the job:
keep going until the score is full and each miss is fixed.

**When it stops**, report back: final score, rounds used, how many were undone, what you
wired into the app, which misses were fixed and which weren't (on a repeat pass), one line
on the hardest part, and anything you added that the next feature should reuse (a new
file, data field, page or helper) or found wrong in project-context.
