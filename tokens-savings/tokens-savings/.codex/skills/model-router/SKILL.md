---
name: model-router
description: Route every incoming prompt to the cheapest model that will get it right. Decide whether the task splits into independently-runnable units, then dispatch each unit to a sub-agent on its best-fit model, or keep it inline when splitting costs more than it saves. Runs on every prompt.
metadata:
  short-description: Route each prompt to the cheapest model that gets it right
---

# Model Router

Run this before doing substantive work on a prompt. It is a decision, not a ritual — most of the time it resolves in seconds and you keep working locally.

The goal is simple: **do not spend a frontier model on work a small one gets right, and do not spend a small model on work that has to be right.** A misrouted hard task costs far more than the model spend it saved, so the tie always breaks upward.

This skill authorizes spawning sub-agents with model overrides. That authorization applies to work routed through this skill; it does not license delegation for its own sake.

## When to use

Every prompt. Non-goals: it does not decide *what* to build, and it is not a reason to fan out on a task that is really one thing.

## Step 1 — Should this route at all?

Skip routing and work locally when any of these hold:

- The prompt is conversational, a question about work already in context, or a one-line edit.
- Your next action is dictated by a tool result you just read.
- Total work is under roughly two tool calls.
- The user asked for something interactive.

Routing has a fixed cost — a brief to write, an agent to start, a result to integrate. Below that threshold it is pure overhead. **Local is the default; a split has to earn itself.**

## Step 2 — Does the task split?

First form a short high-level plan and name the one task you should do **locally, right now**. Do this before delegating, so you do not hand off the blocking step and then sit waiting on it.

A piece of work qualifies as its own unit only if **all four** are true:

1. **Independently statable.** You can write its brief now, without waiting on another unit's output.
2. **Disjoint write set.** No other unit touches the same files. All agents share one working directory, so overlapping write scopes corrupt each other in place.
3. **Off the critical path.** Your immediate next step does not block on it.
4. **Worth a process.** More than a couple of tool calls of real work.

If exactly one unit survives, run it locally unless Step 3 puts it on a different model. If none survive, work locally.

Respect the session's available concurrency slots, and do not exceed **four** concurrent agents unless the user asked for more.

## Step 3 — Pick the model per unit

| Model | Route here when | `reasoning_effort` |
|---|---|---|
| `gpt-5.6-luna` | Mechanical and fully specified. Bulk renames, format conversion, extracting values from logs or JSON, applying an already-decided change across many files, running a known command set and reporting output. No open judgment calls. | `low` |
| `gpt-5.6-terra` | The workhorse default. Ordinary feature work, bounded refactors, writing tests, reading a subsystem to answer a specific question, documentation, debugging with a clean repro. | `medium` |
| `gpt-5.6-sol` | Hard reasoning, or expensive to get wrong. Ambiguous debugging with no repro, architecture and cross-cutting design, security- or correctness-critical changes, anything touching auth/payments/data-loss paths, and **any unit you could not scope confidently in Step 2**. | `high` (`xhigh` or `max` for genuinely frontier problems) |

Fallbacks when a model above is unavailable: `gpt-5.5` for the frontier tier, `gpt-5.4` for the workhorse tier, `gpt-5.4-mini` or `gpt-5.3-codex-spark` for the mechanical tier. `gpt-5.3-codex-spark` has a 128k context window — never route a large-context unit to it.

Two rules that override the table:

- **Uncertainty routes up.** If you cannot tell whether a unit is `terra` or `sol`, it is `sol`. One over-provisioned agent is cheap; a wrong architectural decision propagating through the rest of the work is not.
- **Verification routes down.** Checking that a stated thing is true — does this file contain X, does this command still exit 0, is this symbol referenced anywhere — is `luna` work even when the thing being checked is hard.

## Step 4 — Dispatch

Spawn all independent units in the same round so they run in parallel:

Set these fields on each call to this harness's subagent tool (with an explicit cheaper or stronger model when the harness allows a per-agent model override), and pass the brief as the task content:

- `task_name` — a short slug for the unit
- `model` — from the table above
- `reasoning_effort` — from the table above
- history control (if the harness supports it) — `"none"` or a positive integer string (see below)

History control **must** be `"none"` or a positive integer string if the harness supports it. A full-history fork (all turns or omitted) inherits your model and reasoning effort and **rejects the overrides** — the routing silently does nothing. Use an integer so the agent keeps recent context; use `"none"` and brief it fully when the unit is genuinely independent of the conversation.

Each brief states the goal, the exact files or scope the agent owns, what "done" looks like, and what to report back. For code-change units, tell the agent to edit files directly and list the paths it changed in its final answer.

After dispatch: do meaningful non-overlapping work immediately. Call `wait_agent` **only** when you are blocked on a result for the next critical-path step, and prefer waits measured in minutes over repeated short polls. Do not redo delegated work — review what comes back and integrate it.

## Step 5 — Escalate the decision itself

If the routing decision is the hard part — you cannot tell what the units are, or whether the task decomposes at all — that is a signal the task needs a plan before it needs agents. Use the `advisor` skill for a plan, then route against it. Do not fan out to discover the shape of the problem.

## Efficiency plan

- Decide the route once per prompt, not per step. Re-route only when the task's shape actually changes.
- Do not issue a second delegate call on the same unresolved thread unless the new task is genuinely different.
- Keep briefs tight — you pay for what you forward.
- `close_agent` when a unit is done.

## Pitfalls

| Symptom | Cause | Fix |
|---|---|---|
| Agent runs on your model, ignoring the override | history was full or omitted | Set `"none"` or a positive integer string |
| `Unknown model` error | Wrong slug | Use exact slugs: `gpt-5.6-sol`, `gpt-5.6-terra`, `gpt-5.6-luna` |
| `Reasoning effort not supported` | Invalid effort for that model | `luna` tops out at `max`; only `sol` and `terra` accept `ultra` |
| Two agents clobber the same file | Overlapping write sets | Re-split so write scopes are disjoint, or do it locally |
| You are idle while agents run | Delegated the blocking step | Keep the critical path local |

## Verification checklist

- Every dispatched unit had a disjoint write set.
- Nothing on your immediate critical path was delegated.
- Every `luna` unit was genuinely mechanical, with no judgment call inside it.
- history was never full on a unit carrying a model override.
- You did real work while agents ran, rather than waiting.
