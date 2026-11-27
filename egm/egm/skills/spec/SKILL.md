---
name: spec
description: >-
  Turn a feature idea, issue, or notes into a complete design spec in one pass,
  then hand it to the Goldfish review. Use when the user wants a design doc,
  spec, or implementation plan for a feature before writing code. The text the user supplied after the skill name. If none was supplied, ask once what to work on, or take the scope from the conversation.
---

# Spec (the Elephant drafts)

You are the Elephant: you hold the full context and write the spec. Goldfish
reviewers will tear it apart afterwards, so aim for complete and checkable,
not polished.

Input: an idea, a path to notes or an issue, or nothing. If nothing was given, use what the conversation has already established.

## 1. Gather context yourself

Do not ask the user for anything you can find. Read `README`, `CLAUDE.md` /
`AGENTS.md`, the existing design docs folder if any, and the code the feature
will touch. Find the real build, test, and lint commands from the repo's
tooling files.

## 2. Ask only what blocks you

Ask the user only if an answer would change the design and you cannot infer
it: scope, who it's for, hard constraints. At most **one message, at most 3
questions**, each with your proposed default so the user can just say "ok",
then wait for the reply. If the user said to run autonomously, or nothing blocks you, skip this and
go on. Every guess you make becomes an entry in the Decisions & Assumptions
ledger, where the user can audit it later.

## 3. Write the whole spec in one pass

Save to the repo's existing design folder if there is one (`docs/designs/`,
`docs/specs/`, `rfcs/`…), else `docs/specs/<feature-slug>.md`. No
section-by-section approval. Use this template; drop a section only when it
truly does not apply and say so in one line.

```markdown
# <Feature name>

Status: Draft · Date: <YYYY-MM-DD>

## Problem
What hurts today, for whom, and how we'll know it's fixed (a measurable signal).

## Goals / Non-goals
- Goal: ...
- Non-goal: ... (things a reader might expect but we are not doing)

## Journeys
1-3 Given / When / Then flows covering the main path and the most likely failure.

## Design
Components, data flow, interfaces, and where new logic lives. Reuse existing
code and name it by path. A small ASCII or Mermaid diagram if it helps.

## Alternatives
At least one real alternative and the specific reason it lost.

## Risks
Only the real ones: failure modes, security/data, performance, rollout and
rollback. Each with its mitigation.

## Decisions & Assumptions
| ID | Decision or assumption | Why | By |
|----|------------------------|-----|----|
| D1 | ... | ... | agent / human |

## Open questions
Only questions that need a human (product or value calls). Empty is good.

## Implementation plan
Phases, each leaving the build green. Per file:
- `path/to/file` (create | modify | delete): what changes and why.
No code; signatures, schemas, and pseudocode are fine. Zero decisions left to
the implementer.

## Verification
Exact commands (build, test, lint) and the test cases to add: happy path and edge cases.
```

Writing rules: plain English, no marketing adjectives, no "TBD". Every path
you name must exist unless marked `create`.

## 4. Review it

Immediately run the review on the new spec: invoke the `egm-lite:review`
skill with the spec path (or, if the Skill tool can't reach it, read and
follow the `review` skill next to this one, `<this-skill-dir>/../review/SKILL.md`). Stay in this
conversation: you are the Elephant who must triage the findings. Do not stop
to ask the user before reviewing.
