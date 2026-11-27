---
name: fix-a-bug
description: Take a bug report ("X isn't working"), check whether it's actually true by using that feature in a real browser against a production build, find the root cause and the change that introduced it with git, offer a fast rollback when it's serious, then fix it on a `fix/` branch with a test that would have caught it. Ends with a verdict (Confirmed, Not reproduced, Works as specified, Known limit) backed by evidence, not opinion. Use when the user says something is broken, not working, wrong, failing or buggy, pastes an error or a complaint from a customer, or types "/fix-a-bug <what's wrong>".
---

# Fix a bug

A report is a claim, not a fact. First prove it in the running app, then find why and which change caused it, then fix the cause and leave a check behind so it can't come back. Never edit code for a bug you haven't watched happen.

```
intake ─▶ expected (spec) ─▶ reproduce (prod build, browser) ─▶ verdict
                                                                   │ Confirmed
                                                                   ▼
                      root cause ─▶ which change caused it (git) ─▶ rollback? ─▶ failing test ─▶ fix
                                                                                                 │
                                         report ◀─ merge ◀─ gates ◀─ blind re-check ◀────────────┘
```

Everything for one bug lives in `BUG=<evidenceDir>/bugs/<YYYY-MM-DD>-<slug>/` (gitignored; `evidenceDir` is in `.claude/evals.config.json`): `notes.md` (the running ledger), screenshots, `server.log`, query output. After a context summary, re-read `notes.md` before doing anything.

This skill relies on the Git workflow in `CLAUDE.md`: one branch per feature, merged to the main branch only when it works. That's what makes every commit on the main branch a working version you can go back to.

## 0. Intake

1. The report is whatever the user pointed at (a message, a file, a failing command), in the user's words. Copy it verbatim to the top of `$BUG/notes.md`. Don't rewrite it; your reading of it is a hypothesis.
2. Pull out what it gives you: who (logged out, which kind of user), where (URL or screen), what they did, what they saw, what they expected, when, screen size, browser. Note what's missing.
3. Ask (one message, at most 3 questions) **only** if you can't even pick a page or flow to try. Otherwise start reproducing; missing details are things you vary in §2.

## 1. Find what *should* happen

1. Find the feature it belongs to and read its `<featuresDir>/<feature>/rd.md`. Find the requirement (`REQ-n`), acceptance criterion or quoted copy that covers the report. Write it in `notes.md` verbatim.
2. Also check the priorities in `CLAUDE.md` and the failure list in `REVIEW.md` §3: a 500, lost input, a generic error, horizontal scroll at 360 px or a data leak is a bug even if no RD row names it.
3. Check `REVIEW.md` §5 now, before spending time: a known limit that names a planned feature, a feature that isn't built yet, an open product question, or dev-server-only behaviour is not a bug to fix here.

## 2. Reproduce it

### 2.1 Setup

A production build on throwaway data, the way `REVIEW.md` §2 does it. The developer's data must come back exactly as it was, whatever happens.

```bash
lsof -iTCP -sTCP:LISTEN | grep -E 'node|python|ruby|java'   # another server from this repo? ask before stopping it
mkdir -p $BUG
BACKUP=<evidenceDir>/.backups/bug-$(date +%s)
<app.testData.setup with {backup} = $BACKUP>
<app.build>                                                   # if the build itself fails, that's the bug: go to §3
```

Start `<app.start with {port} = 3250> > $BUG/server.log 2>&1` with `app.env`, using `run_in_background` (any free port in 3250–3299), and poll with `curl` until it answers 200. Accounts are in `REVIEW.md` §2; sign up fresh users as `bug-<unix-ts>@example.com`.

Browser: `agent-browser` as in `REVIEW.md` §6 if `command -v agent-browser` finds it. Otherwise don't install anything global without asking; write a one-off `playwright` script in the scratchpad (not the repo) using role and label locators.

### 2.2 Try it

1. **Follow the report literally first**: same role, page, inputs, screen width. Screenshot before and after the failing step to `$BUG/`. Check the browser console and errors, and grep `$BUG/server.log` for errors.
2. **Not seen? Vary what the report left open**, one thing at a time, and log each attempt in `notes.md`: logged in vs out, each kind of user, 360 vs 1280 px, keyboard vs mouse, empty vs long vs odd input (unicode, spaces, max length), back/refresh/double click, two sessions at once (races need two separate sessions), times near a boundary, a third-party service misconfigured or down.
3. **Still not seen and it smells data dependent** (one specific account or record): ask the user before running against a **copy** of their real data (restore `$BACKUP` into place as a copy), never the original. If it reproduces only on their data, the bug is either in how the code handles that data or in the data itself; find out which.
4. If it reproduces only on the dev server, say so; it's usually not a product bug (`REVIEW.md` §5), but tell the user what you saw.

### 2.3 Verdict

Write one of these at the top of `notes.md`:

| Verdict | Means | Next |
|---|---|---|
| **Confirmed** | You saw it, and it breaks an RD requirement, a `CLAUDE.md` priority or a `REVIEW.md` §3 rule | §3 |
| **Not reproduced** | You tried the literal steps and the variations and it works | Clean up (§6), report every attempt with evidence, ask for the missing detail (exact URL, account, width, time, screenshot). Change no code |
| **Works as specified** | It happens, but the RD says it should | Clean up, quote the RD. Changing it is a behaviour change: offer `write-evals`, don't fix |
| **Known limit / not a bug** | `REVIEW.md` §5 covers it | Clean up, name what will address it |
| **Spec is silent** | It happens and nothing says what should happen | Ask the user what should happen. Their answer is a behaviour change, so it goes through `write-evals` unless it plainly breaks a `CLAUDE.md` priority |

Give it a severity per `REVIEW.md` §4. Tell the user a Confirmed P0 (data leak, lost or duplicated data, auth bypass, money) in one line now, before you start the fix.

## 3. Root cause

Leave the server running; you'll want it.

1. **Locate.** Start from the feature's code (its RD's **Code** row) and follow the request: page → component → endpoint or action → data access. Read the code you're blaming, all of it, not a grep line.
2. **Hypothesise, then prove.** Write the hypothesis in `notes.md` as "X happens because `file:line` does Y when Z". Prove it with something that flips the outcome: a read-only query, a log line in the server output, a minimal input that triggers it and one that doesn't. A hypothesis you didn't test goes in the report as a hypothesis.
3. **Which change caused it.**
   - `git log -L <start>,<end>:<file>` or `git log -p -- <file>` on the culprit lines: when they came in, in which branch or feature merge, and what that change was trying to do, so the fix doesn't undo it.
   - If the culprit isn't obvious but the flow used to work, bisect: pick a known good commit (a merge on the main branch from before the bug, or a tag) and run `git bisect start HEAD <good>` then `git bisect run <a script that exits 1 when the bug reproduces>` (keep the script in `$BUG/`; restart the server per step only if the script needs one). `git bisect reset` when done. Write the first bad commit and the feature merge it belongs to in `notes.md`.
4. **Same cause elsewhere.** Search for the same pattern (the same helper, query shape, missing check). One root cause is one fix covering every site.
5. **Check the fix doesn't need a spec change.** If the only fix changes an RD requirement, quoted copy, an approved eval, a non-goal or an open question, stop and ask the user (§2.3 "Works as specified" / "Spec is silent").

## 3.5 Roll back first? (P0 and P1 only)

If the bug is P0 or P1, the culprit is a single feature merge, and a proper fix will take a while, offer the user the fast undo before fixing:

> The bug came in with `<merge sha>` (`feat/<feature>`, merged <date>). I can revert that merge now on `fix/revert-<feature>` so it stops happening within minutes, then fix it properly and bring the feature back. Revert first, or go straight to the fix?

On a yes: `git switch <mainBranch> && git switch -c fix/revert-<feature> && git revert -m 1 <merge sha>`, run the gate commands, confirm the bug is gone with the §2 repro, and merge per `CLAUDE.md`. Set that feature's RD **Status** back to `Planned` with a line in its known limits saying why, and its eval's **Eval status** to `Parked`. Then continue with §4 on a new branch to fix and re-land it. Never revert without the user's yes, and never rewrite published history (no reset or force push on the main branch).

## 4. Fix

1. **Gate check.** `node .claude/hooks/eval-gate.mjs status`: any eval in `Draft` / `In review` blocks every code edit. Ask the user whether to finish or park it first.
2. **Branch.** Per `CLAUDE.md`'s Git workflow: `git switch <mainBranch> && git pull --ff-only 2>/dev/null; git switch -c fix/<slug>`. If the working tree has someone's uncommitted changes, ask before switching.
3. **Failing check first.** Add a test that catches this bug, in the project's test style, to the tests that cover the feature (or a new one if nothing covers the flow). Stop the §2 server, run it, and confirm **it fails for the reason in the report**. A test that passes before the fix doesn't test the bug. If the bug can't be expressed as a test (needs a real third-party account, a timing you can't force), say why in `notes.md` and use a reproducible command check instead.
   **Then add the bug to the feature's eval.** If the feature has an `eval.md`, append a new check under `## Checks` so this bug is caught every time the eval runs: the next free id in the right category (usually `F`), the same format as the existing checks (`Covers`, `Method` pointing at the test you just added, `Steps`, `Expect`, `Result: PENDING`, `Evidence: —`), and a first line `- **Added by fix-a-bug**: "<the report verbatim>", <YYYY-MM-DD>`. Use Edit. Only add; the eval gate refuses changes to an approved eval's existing checks, and weakening one to make it pass is never the fix.
4. **Fix the cause**, not the symptom, at every site from §3.4. Follow the patterns in `CLAUDE.md` and the surrounding code. The fix may not weaken any `CLAUDE.md` priority; if the obvious fix would (an app-side check instead of a database constraint, skipping a permission check), find another or stop and ask. If behaviour visible to users changes in a way the RD should describe (a new error message, an edge case), update the RD in the same change.
5. **Commit** on the branch, test and any RD change together: `fix: <what was broken, for whom>`, with a body naming the root cause `file:line`, the commit that introduced it, and the feature.

## 5. Verify

1. **Gates.** Run the gate commands from `.claude/evals.config.json`; all must pass. If the feature has an eval, record the new check's Result and Evidence, and `node .claude/hooks/eval-gate.mjs check <feature> --run` must pass.
2. **Blind re-check.** Restart the §2 server on fresh test data, then spawn one fresh `general-purpose` agent with only this brief (no root cause, no description of the fix):

   > Someone reported this bug in the app at http://localhost:<PORT>/: "<the report verbatim>".
   > Steps that reproduced it: <your §2.2 steps>. Accounts: see `REVIEW.md` §2.
   > Use `<agent-browser or the playwright fallback>`, sessions named `recheck-*`, screenshots to `<BUG>/recheck/`. Don't read or change code, and don't stop or restart the server.
   > Try the steps, then two or three nearby variations of your own. Report: does the bug still happen (yes/no), what you saw at each step with exact copy and URL, and anything else that looked broken on the way.

   If it still reproduces, back to §3 with what it found. Anything else it found broken is a separate finding for the report, not part of this fix.
3. **Cross-cutting pass** on the screen the fix touched, per `REVIEW.md` §6: keyboard, 360 px, reduced motion, error and empty states.

## 6. Clean up (always, including after Not reproduced or a failure)

```bash
agent-browser close --all 2>/dev/null
lsof -tiTCP:<PORT> -sTCP:LISTEN | xargs kill
<app.testData.restore with {backup} = $BACKUP>
```

Confirm the developer's data is back.

## 7. Finish and report

1. If everything in §5 passed, finish per `CLAUDE.md`'s Git workflow: commit anything left, merge `fix/<slug>` into the main branch with `--no-ff`, delete the branch, `git status` clean. If anything failed, leave it on the branch and say what's left. Don't push.
2. If a review should have caught this, propose one `REVIEW.md` §9 rule to the user. Don't add it without their yes.
3. Reply in this shape:

```markdown
## Bug: <one line> — <Confirmed | Not reproduced | Works as specified | Known limit> (<P0–P3>)

**Reported:** "<verbatim>"
**Expected (spec):** "<RD requirement / rule, verbatim>" — `<featuresDir>/<feature>/rd.md` REQ-n
**Actual:** <what you saw: exact copy, URL, status, row count> — `<screenshot>`
**Repro:** <numbered steps someone with no context can follow>

**Root cause:** `<file:line>` — <one or two lines>. Proven by <the test that flipped it>.
**Introduced by:** `<commit>` in <feature merge / branch>, <date> — <what that change was trying to do>
**Rollback:** reverted `<merge>` on `fix/revert-<feature>` | offered, declined | not needed (<severity>)
**Fix:** <what changed and where>; branch `fix/<slug>`, merged | not merged because …
**Guard:** test "<name>" — failed before the fix, passes after. Eval check <id> added to `<feature>`.

**Gates:** <each gate command ✅/❌> · blind re-check: not reproduced
**Also found:** <other things noticed, with severity, not fixed>
**Not checked:** <anything you couldn't run, and why>
```

For any verdict other than Confirmed, keep the first four lines, list every attempt from `notes.md` with its evidence, and say what you need from the user to go further.

## Rules

- No code changes before a Confirmed verdict, and none for Not reproduced, Works as specified or Known limit.
- Don't make a check pass by weakening it, and never edit an approved eval's checks or quoted RD copy to match the code.
- One bug per run. Other problems you notice go under *Also found*; offer to run this skill on them next.
- Queries against any database are read only. Test emails use `example.com`. Nothing real gets sent during a reproduction.
- Report what happened, including the attempts that failed. "Fixed" means the test and the blind re-check both say so.
