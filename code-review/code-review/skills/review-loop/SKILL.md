---
name: review-loop
description: Build a feature against its approved eval, then loop build → independent verify + review → fix until `node .claude/hooks/eval-gate.mjs check <feature> --run` passes and no P0/P1 findings are open. Every build, fix, verify and review runs in a fresh subagent so the checkers never see the builder's reasoning. Stops on its own when the loop stops making progress. Use when the user says "build <feature>", "implement this eval", "run the review loop", "keep fixing until the evals pass", or after write-evals gets the user's yes.
---

# Review loop

One approved eval in → one feature that passes its eval and an independent review out. You (the main session) are the **orchestrator**: you never write app code or judge it yourself. You brief fresh subagents, keep the ledger, sort what they return, and decide whether to loop, stop or ask the user.

```
preflight ─▶ ┌─ build / fix (builder, fresh) ─▶ verify (verifier, fresh) ┐
             │                                  ∥ review (reviewer, fresh) │
             └──────────── triage ◀─────────────────────────────────────────┘
                             │ gate PASS + no open P0/P1
                             ▼
                           finish ─▶ propose REVIEW.md rules
```

Role briefs live next to this file and are the subagents' instructions: [builder.md](builder.md), [verifier.md](verifier.md), [reviewer.md](reviewer.md). Project rules stay in `CLAUDE.md`, the specs and `REVIEW.md`; the briefs point at them rather than restating them. Paths below use `$EV` for `<evidenceDir>/<feature>` and `$SPEC` for `<featuresDir>/<feature>` from `.claude/evals.config.json`.

## Why fresh subagents

The agent that built a change made every decision in it, so it ends up agreeing with itself. The checks have to come from somewhere else.

- A **new subagent call per role per round**, never resume the earlier agent; start a fresh one. A reviewer that saw the last round, or the builder's summary, grades the builder's story instead of the code.
- Checkers get the feature, the eval and the code. **Never** pass them the builder's summary, your hypotheses, or "the builder says X is fixed". The verifier gets earlier findings only as IDs to re-check after its own pass; the reviewer gets them only as a list not to report again.
- The builder gets the fix list, not the checkers' full reports, so it fixes what was found rather than arguing with it.

## 0. Preflight (orchestrator)

1. **Feature.** Resolve `<feature>` from the user's words (its folder under `featuresDir`). If ambiguous, ask.
2. **Eval state.** `node .claude/hooks/eval-gate.mjs status`, then read `$SPEC/eval.md`'s header.
   - No eval, or `Draft` / `In review` → stop. The feature needs `write-evals` and the user's yes first (the hook blocks code edits anyway). Say so and offer to start it.
   - `Parked` → ask the user whether to unpark.
   - `Passing` → the loop already finished. Offer one verify + review round to re-confirm, nothing else.
   - `Approved` → continue.
   - Any **other** feature's eval in `Draft` / `In review` also blocks every code edit. Ask the user whether to finish that review first or set it to `Parked`.
3. `node .claude/hooks/eval-gate.mjs lint <feature>` must exit 0. If not, the approved eval is malformed: show the user the problems. Don't fix it yourself; an approved eval changes only with the user's yes.
4. **Risk.** Read the eval's **Risk** row. It sets the loop's shape:

   | Risk | Each round | Round cap | Before finishing |
   |---|---|---|---|
   | Low | builder → verifier. Reviewer runs once, after the gate first passes; if it finds P0/P1, later rounds run both | 3 | — |
   | Medium | builder → verifier ∥ reviewer | 5 | — |
   | High | builder → verifier ∥ reviewer | 5 | one more reviewer pass over the **whole** feature diff, plus a `first-time-user` run offered to the user |

5. **Branch.** Per `CLAUDE.md`'s Git workflow: if you're on `mainBranch`, `git switch -c feat/<feature>`. If the working tree has uncommitted changes that aren't this feature's, ask the user before switching. Record the base: `git merge-base HEAD <mainBranch>`.
6. **Resume or start.** If `$EV/loop/state.md` exists, read it and continue from its round. Otherwise create it (format in §6).
7. **Tooling.** `command -v agent-browser`. If it's missing, the verifier falls back to one-off `playwright` scripts if the project has Playwright, otherwise ask the user before installing anything global. Note which in `state.md`.
8. **Ports.** Make sure no server from this repo is already running on the ports the verifier will use. If one is, ask the user before stopping it.

## 1. Build / fix (builder subagent)

Spawn one `general-purpose` agent:

> Read `.claude/skills/review-loop/builder.md` and follow it.
> Feature: `<feature>`. Round: `N`. Mode: `build` (round 1) | `fix` | `rethink`.
> Fix list: `$EV/loop/round-<N-1>/fix-list.md` (fix and rethink modes only).
> Write your report to `$EV/loop/round-N/builder.md`.

Wait for it. Read only its report's **Status**, **Commit** and **Questions** sections. Record the commit sha in `state.md` for round N.

- **Questions** that block the build (a spec ambiguity, an open product question, a non-goal) → ask the user in one message (a structured question if the harness has one), record the answer in `state.md` under *Decisions*, and spawn a new builder with the answer added to its brief. Never answer a product question yourself.
- **Status: blocked** for a non-product reason (a missing tool, a broken environment) → tell the user what's needed.

## 2. Verify and review (fresh subagents, in parallel)

Send both Agent calls in one message so they run concurrently. They don't collide: the verifier owns the build, server, data and browser; the reviewer is read only and runs nothing.

**Verifier** (`general-purpose`): runs the eval check by check against a production build and writes each `Result`/`Evidence` into `eval.md`.

> Read `.claude/skills/review-loop/verifier.md` and follow it.
> Feature: `<feature>`. Round: `N`. Write findings to `$EV/loop/round-N/verifier.json`.
> After your own pass, re-check these earlier findings: <IDs and one-line titles from the open list, or "none">.

**Reviewer** (`general-purpose`): reviews the code against `REVIEW.md` §3 for everything the eval doesn't cover.

> Read `.claude/skills/review-loop/reviewer.md` and follow it.
> Feature: `<feature>`. Round: `N`. Write findings to `$EV/loop/round-N/reviewer.json`.
> Scope: `git diff <base>...HEAD` (round 1, and the final High-risk pass) | `git diff <sha of round N-1>..HEAD` (later rounds: only what the last fixes changed).
> Already reported, don't report again: <ID, class and one-line title of every finding from earlier rounds, open or closed, or "none">.

Don't add anything else to either brief. No summary of what was built, no "focus on X".

Why the scope narrows after round 1: a reviewer that re-reads the whole feature every round mostly rediscovers old problems one at a time, and every round costs usage. After round 1 it only checks what the last fixes changed, and doesn't repeat what's already been reported.

## 3. Triage (orchestrator)

1. Run the gate yourself: `node .claude/hooks/eval-gate.mjs check <feature>`. Its output is the ground truth for "the evals pass"; a verifier saying PASS doesn't override it.
2. Read both JSON files. For each finding:
   - **Drop** it if `REVIEW.md` §5 says to ignore it, or it has no repro or no rule (move it to *Questions* instead if it needs a product call). Record why in `state.md`.
   - **Merge** duplicates (one root cause = one finding; keep the higher severity).
   - **Match** it to an earlier finding with the same root cause or the same **class**. Keep the original ID (`L-03` style, loop scoped) and bump its *Rounds open*, so recurrence is visible. A matched class that was already closed counts as a recurrence: note it for §7.
   - **Escalate** to the user, not the builder, when the only fix would change an approved eval's Steps/Expect, an RD requirement, a non-goal or an open question, or when two of the project's priorities conflict in a way its rules don't settle. Editing an approved eval to make it pass is forbidden.
3. Fix list = every open P0 and P1, every failing eval check, and every gate problem. P2s go on it too unless the fix would touch code outside the feature; those get a `// REVISIT:` comment instead and are listed in the final report. P3s are reported, never looped on.
4. Group the fix list **by class**, so the builder fixes each kind of problem everywhere it appears, not just at the spot that was found.
5. Write `round-N/fix-list.md` (format in §6) and update `state.md`.

## 4. Loop or stop

- **Done** when the gate exits 0 **and** the fix list has no P0/P1/failing checks (and, for Low risk, the one reviewer pass has run; for High risk, the final whole-diff reviewer pass is clean). Go to §7.
- **Loop** to §1 in fix mode with round N+1 otherwise.
- **Stop and ask the user** when any of these hold. Say exactly what's stuck, with finding IDs and evidence paths:
  - The round cap for the risk level is reached without passing.
  - The same finding is still open after two consecutive fix rounds.
  - The number of open P0 + P1 + failing checks didn't go down for two consecutive rounds.
  - A fix round introduced a new P0.
  - A finding was escalated in §3.

  More of the same fixing won't get there, so offer concrete options: **rethink** (one more round where a fresh builder in `rethink` mode steps back and changes the approach, not just the failing lines), raise the cap, take it over by hand, or park the feature.

Between rounds, tell the user one line: `Round N: gate FAIL (k problems), P0 a / P1 b / P2 c open, x fixed since last round.` Nothing longer.

## 5. Rules for the orchestrator

- Don't edit app code, tests or eval checks yourself, even a one-line fix; send it to a builder. You may edit only `state.md`, fix lists, and the eval's **Eval status** and RD **Status** rows in §7.
- Never run the builder and the verifier at the same time; they share the build output, the data and the ports.
- Never tell the user the feature is done while the gate fails. The Stop hook enforces this too.
- Test data hygiene from `REVIEW.md` §2 applies to every subagent: use `app.testData.setup` before a run and `restore` after, always.
- If a subagent returns without writing its file, or its file doesn't parse, spawn a fresh one for the same role and round once; if that also fails, stop and tell the user.

## 6. Ledger

Everything lives in `$EV/loop/` (gitignored with the rest of `evidenceDir`). It's what lets the loop survive context compaction: after a summary, re-read `state.md` before doing anything.

`state.md`:

```markdown
# <feature> review loop
Started: YYYY-MM-DD · Risk: Medium · Round cap: 5 · Browser tool: agent-browser | playwright
Branch: feat/<feature> · Base: <sha>
Current round: 3 · Phase: build | verify | triage | done | waiting on user

## Rounds
| Round | Commit | Gate | Checks failing | P0 | P1 | P2 | Fixed | New |
|---|---|---|---|---|---|---|---|---|
| 1 | a1b2c3d | FAIL (9) | U-02, F-01, Q-01 | 1 | 3 | 2 | – | 6 |

## Open findings
| ID | Sev | Class | Source | Title | First seen | Rounds open |
|---|---|---|---|---|---|---|
| L-01 | P0 | missing-ownership-check | reviewer | cancel endpoint skips ownership check | 1 | 1 |

## Closed / dropped
- L-04 dropped round 2: known limit (REVIEW.md §5).

## Recurrences (for REVIEW.md rules)
- class `copy-mismatch`: L-02 round 1, came back as L-07 round 3.

## Decisions (from the user)
- YYYY-MM-DD: …
```

`round-N/fix-list.md`, for the builder:

```markdown
# <feature> fix list, round N
Gate output:
<paste of eval-gate check output>

## Class: missing-ownership-check
Fix every place this kind of mistake appears in the feature, not only the ones listed.

### L-01 P0 <title>
- Where: `<file>:<line>`, `<URL>`
- Rule: REVIEW.md §3.1 / CLAUDE.md priority #1 / REQ-4
- Repro: …
- Expected: "…" (verbatim spec copy)
- Actual: …
- Evidence: `evidence/<feature>/…png`
```

Findings JSON (what verifier and reviewer write) is an array of:

```json
{ "id": "V-1", "severity": "P0|P1|P2|P3", "class": "kebab-case kind of mistake", "check": "U-01 | null",
  "title": "...", "where": "file:line and/or URL", "rule": "...", "repro": "...", "expected": "...", "actual": "...",
  "evidence": ["evidence/<feature>/..."], "fixDirection": "...", "recheck": "L-03 | null", "recheckStatus": "fixed | still open | null" }
```

## 7. Finish (orchestrator)

1. Re-run `node .claude/hooks/eval-gate.mjs check <feature> --run` one last time; it must exit 0.
2. Set the eval's **Eval status** to `Passing` and the RD's **Status** to `Shipped` with Edit (the hook re-checks and refuses if it doesn't pass). Update any other RD's known limit that pointed at this feature.
3. **Learn.** For each recurrence in `state.md`, each finding a later round caught that an earlier round should have, and each finding you dropped as noise, propose a one-line rule for `REVIEW.md` §9 (format is in that section). Show them together and add only the ones the user says yes to. This is how the same mistake stops coming back on the next feature.
4. Mark `state.md` Phase `done`.
5. Report to the user in `REVIEW.md` §8 format, plus: rounds taken, each finding's ID and how it closed, P2/P3 left with their `// REVISIT:` notes, and anything the verifier listed as *Not checked*. For High risk, offer `first-time-user` on the feature and suggest the user runs `/code-review high` on the branch.
6. Ask whether to merge `feat/<feature>` into `mainBranch` per `CLAUDE.md`'s Git workflow. Don't merge or push without a yes.
