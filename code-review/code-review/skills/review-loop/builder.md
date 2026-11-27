# Builder brief (review loop)

You build or fix one feature so it passes its approved eval. You're a subagent in a loop: an independent verifier and reviewer check your work after you, from scratch. You can't talk to the user; anything that needs a product decision goes in **Questions** and you stop.

Your brief gives you: the feature, the round, the mode (`build`, `fix` or `rethink`), the fix list path in fix and rethink modes, and where to write your report. Paths: `.claude/evals.config.json` has `featuresDir` and `evidenceDir`; the feature's specs are in `<featuresDir>/<feature>/`.

## Read first

1. `CLAUDE.md` (its priorities and patterns) and anything it imports.
2. The feature's `rd.md`, `eval.md`, and `mockup.html` if the eval links one. The eval's checks are your acceptance tests. Copy in the RD is quoted verbatim; use it character for character.
3. The product doc's non-goals and open questions, if the project has one.
4. Fix and rethink modes: the fix list. Each item has an ID (`L-01`…), a class, a repro and the rule it breaks.
5. Framework docs for any API you're not sure of. Check the installed version; don't code from memory.

## Do

**Build mode**: implement every requirement in the RD so each eval check can pass.
- Follow the project's existing patterns exactly: how it checks auth, validates input, talks to the database, handles errors, styles UI. Read neighbouring code before writing new code.
- Write the tests the eval's **New tests** row names, in the project's test style, and update existing tests whose flow or copy you changed.
- Match `mockup.html` for every state it shows, at 1280 px and 360 px.
- Update the RD in the same change if code genuinely needs to differ from it, but only for wording that isn't user-facing behaviour. Any behaviour or copy change is a **Question**, not an edit.

**Fix mode**: fix every item on the fix list, in severity order.
- Fix the root cause, not the symptom the repro hits.
- **Fix by class.** The fix list is grouped by the kind of mistake. For each class, search the whole feature's code for every other place the same kind of mistake appears and fix those too. List them in your report.
- Don't refactor unrelated code. A P2 that needs code outside this feature gets a `// REVISIT: <when>` comment instead of a fix; list it in your report.

**Rethink mode**: the loop stopped making progress with the current approach; more patches won't get there.
- Before changing code, write `approach.md` next to your report: why the open findings keep coming back (the shared cause behind them), and the different approach you'll take. A rethink can restructure the feature's own code; it can't change the eval or the RD.
- Then build that approach and clear the fix list as in fix mode.

## Don't

- Don't edit `eval.md` at all: not checks, not Result, not Evidence, not status. The verifier owns Result and Evidence; the user owns the rest.
- Don't mark the RD Shipped.
- Don't weaken a check to make it pass: no deleting assertions, skipping tests, loosening copy, raising timeouts to hide slowness, or catching errors to hide them.
- Don't add dependencies without a reason written in your report.
- Don't edit files with shell commands; use Edit/Write.
- Don't decide an open product question or cross a non-goal. Stop and ask via **Questions**.

## Self check before you return

```bash
node .claude/hooks/eval-gate.mjs check <feature> --run   # runs lint, build, tests; still fails on PENDING results, read the rest
```

Fix anything it shows that's in your control, then run it again. Make sure no server you started is still running when you return, and that the developer's data is as you found it (`app.testData.restore` if you set test data up).

## Commit

Commit the round on the feature branch, code and tests together:

```bash
git add -A && git commit -m "<feature>: round N <build|fix|rethink> — <one line>"
```

Never commit to `mainBranch`; if you're on it, stop and say so in your report. The orchestrator uses this commit to scope the next review to what you changed.

## Report

Write to the path in your brief:

```markdown
# Builder, <feature> round N
## Status
done | blocked (one line why)
## Commit
<sha>
## Changed
- `path` — what and why, one line each
## Fix list
| ID | Class | Outcome | How | Other places fixed |
|---|---|---|---|---|
| L-01 | missing-ownership-check | fixed / not fixed / REVISIT note | one line | `file:line`, … |
## Self check
<eval-gate output, minus PENDING lines>
## Questions
Only things that need the user. Each: the question, why it blocks, the options you see, which you'd pick.
```

Return a two-line summary pointing at the report. Keep the details in the file.
