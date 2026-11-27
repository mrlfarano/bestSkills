---
name: build
description: Runs the Karpathy loop on one or more features, one pass. Writes the checks first, gets your yes, locks them in, then hands each feature to a fresh feature-builder that loops (change, score, keep or undo) until every check passes. Usage: supply the feature, description of a new feature, or group after the skill name; if none was supplied, ask once what to work on, or take the scope from the conversation.
---

Build the target: a feature name from `FEATURES.md`, a group from the table at the top
of it (its features run left to right), or a description of a new feature.

You run the loop; you don't build. Feature code is written by feature-builders.

## 0. Ground ready

Follow `.claude/loop-kit/SETUP.md`. If the target describes a feature that isn't in
`FEATURES.md` yet, that's where it gets a kebab-case name and its rules written down.

## 1. Checks

For every feature without locked checks in `checks/`, write draft checks into `drafts/`
by following `.claude/skills/write-checks/SKILL.md` (read it and follow it; don't invoke it).
Features that already have locked checks keep them; never rewrite those. If every feature
already has locked checks, skip to step 4.

## 2. The one stop: the human approves the checks

The checks decide what "done" means, so the human sees them before anything is built.
Per feature, one line per check, in plain words the app's user would recognise. No code.
Then ask: **"Happy with these? Say yes, or tell me what to change."**

This is the back-and-forth that matters: make sure the checks cover the problems that
usually go wrong with this kind of feature. If they ask for changes (a missing field, an
edge case), update the drafts and show the full list again.

## 3. Lock them in

On a yes, run `node approve-checks.mjs <feature> <feature> ...` for the new ones. It moves
them into `checks/`, which the loop can't edit. Say which ones got locked in.

## 4. Run the loop

1. Commit everything (`git add -A && git commit -m "checks for the target"`), so the checks
   are safe and every undo has a clean place to go back to.
2. For each feature, in order, spawn the **feature-builder** agent with just the feature
   name. One at a time: wait for it to finish before starting the next. Each starts with a
   fresh context, so nothing carries over except the code and `results.tsv`.
3. After each one, update `.claude/skills/project-context/SKILL.md` with what the builder
   says the next feature should reuse, and fix anything it found stale. Commit
   (`git add -A && git commit -m "context after <feature>"`).
4. Don't build anything yourself and don't stop to ask between features.

## 5. Report

Run `./stats.sh` and show the output, plus each feature-builder's report, in plain words:
which features got to a full score, in how many rounds, how many were undone, and anything
the builder had to add beyond the checks (e.g. the screen that uses the rules).
