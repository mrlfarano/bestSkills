---
name: review
description: >-
  Run zero-context Goldfish reviewer agents in parallel against a design spec,
  triage and apply their findings automatically, and loop until no Blocker or
  Major findings remain. Escalates only product/value decisions to the human.
  Use when the user wants a spec, design doc, or implementation plan reviewed. The text the user supplied after the skill name. If none was supplied, ask once what to work on, or take the scope from the conversation.
---

# Review (Goldfish swarm, Elephant triage)

Input: a path to the spec, optionally `rounds=N` (default 3). If no path is given, use the spec written or discussed most recently in this conversation; if there is none, find the newest file in the design folder. Ask the user only if there is truly nothing to review.
Ask the user only if there is truly nothing to review.

## 1. Dispatch the Goldfish

Spawn these four reviewers **in parallel, in one message**. If this harness has plugin agents named `egm-lite:<name>`, use those. Otherwise use a general subagent and tell it to read `<this-skill-dir>/../../agents/<name>.md` first and follow it. This skill lives at `egm/skills/review/`, and the briefs live at `egm/agents/`. Two directories up, not one. The path is the same whether you opened this file directly or through a `.agents/skills/review` symlink.

| Agent | Looks for |
|-------|-----------|
| `zoom-out` | root problem, YAGNI, missed reuse |
| `critic` | assumptions, risks, alternatives, contradictions |
| `fresh-reader` | undefined terms, vague or ambiguous wording |
| `implementer` | open decisions, false codebase claims, test plan |

Each prompt is exactly:

> Review the spec at `<absolute spec path>`. Repo root: `<absolute repo root>`.
> Follow your instructions and return findings in your output format.

**Goldfish isolation:** never add your reasoning, the conversation history,
the user's preferences, or hints about what you think is wrong. A reviewer
that knows the backstory can't catch what the backstory hides.

## 2. Triage every finding (you decide, not the user)

Read the spec and check each finding against the code yourself. Reviewers are
often right and sometimes wrong; agree only with evidence, reject only with
evidence. Merge duplicates across reviewers. Then give each finding one action:

- **FIX**: the finding is valid and the fix is a technical matter (correctness,
  completeness, clarity, reuse, a missing test). Edit the spec. If the fix
  involved a choice, add a row to the Decisions & Assumptions ledger with
  `By: agent`.
- **REJECT**: the finding is wrong or out of scope. Record the evidence (a
  repo `path:line`, or the spec text that already covers it).
- **ESCALATE**: only for calls an agent should not make alone: product scope,
  user-facing behavior with no clear winner, cost or budget, security or
  privacy posture, anything irreversible, or a Blocker you rejected that a
  reviewer raised again in the next round. Add it to Open questions with your
  recommended answer and keep going; don't block on it.

Nits: log them, but edit the spec only if a nit is a factual error. Never
spend a round on nits. Keep the spec in proportion to the change: a fix
should answer the finding in the fewest words, not add a new subsection. If a
finding asks for detail an implementer would not reasonably get wrong,
REJECT it as over-specification.

## 3. Loop

Re-run only the reviewers that returned `VERDICT: fail`, on the updated spec,
with the same isolated prompt. Also re-run `zoom-out` whenever you edited the
spec, even if it passed: it is the check against fixes bloating the spec. Re-run reviewers don't know what you rejected,
so they may raise it again. That is the check on your own bias:

- A finding you **fixed** comes back: your fix didn't work. Fix it properly.
- A **Major** you rejected comes back: keep it rejected, note it in the log.
- A **Blocker** you rejected comes back: ESCALATE it.

Stop when every reviewer passes, when a round's only Blocker/Major findings
are ones you rejected earlier, or after `rounds` rounds. If rounds run out
with a Blocker still open, ESCALATE it.

## 4. Log and report

Write the log next to the spec as `<spec-name>.review.md`:

```markdown
# Review log: <spec name>
Rounds: N · Result: Reviewed | Needs decision

## Round 1
| # | Reviewer | Sev | Finding | Action | Evidence / change |
|---|----------|-----|---------|--------|-------------------|

## Escalations
1. <question> · Recommended: <answer> · Why: <one line>
```

Set the spec's `Status:` line to `Reviewed` if nothing is escalated, else
`Needs decision`.

Then tell the user, briefly: rounds run, how many findings were fixed,
rejected, and escalated, and the paths to the spec and log. If there are
escalations, list them as numbered questions with your recommendation, and
ask the user to reply with answers (or "accept all" to take your
recommendations). That is the only human checkpoint. When they reply, apply
the answers, record them in the ledger with `By: human`, set `Status:
Reviewed`, and finish. Do not re-run the review unless an answer changed the
design materially.
