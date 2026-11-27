---
name: model-router
description: Route every incoming prompt to the cheapest model that will get it right. Decide whether the task splits into independently-runnable units, then dispatch each unit to a subagent on its best-fit model, or keep it inline when splitting costs more than it saves. Runs on every prompt.
---

# Model Router

Run this before doing substantive work on a prompt. It is a decision, not a ritual — most of the time it resolves in a couple of seconds and you keep working inline.

The goal is simple: **do not spend a frontier model on work a small one gets right, and do not spend a small model on work that has to be right.** A misrouted hard task costs far more than the model spend it saved, so the tie always breaks upward.

## Step 1 — Should this route at all?

Skip routing entirely and answer inline when any of these hold:

- The prompt is conversational, a question about work already in context, or a one-line edit.
- The next action is dictated by a tool result you just read.
- Total work is under roughly two tool calls.
- The user asked for something interactive, or asked *you* specifically to do it.

Routing has a fixed cost — a brief to write, a process to start, a result to integrate. Below that threshold it is pure overhead. **Inline is the default; a split has to earn itself.**

## Step 2 — Does the task split?

A piece of work qualifies as its own unit only if **all four** are true:

1. **Independently statable.** You can write its brief now, without waiting on another unit's output.
2. **Disjoint write set.** No other unit touches the same files. Two agents editing one file is a merge conflict you will pay for later.
3. **Off the critical path.** Your immediate next step does not block on it. If you would just sit and wait, do it yourself.
4. **Worth a process.** More than a couple of tool calls of real work.

If exactly one unit survives, run it inline on your own model unless Step 3 says it belongs on a different one. If none survive, work inline.

Cap the fan-out at **four concurrent agents** unless the user asked for more. Beyond that, coordination and integration eat the parallelism.

## Step 3 — Pick the model per unit

| Model | Route here when | Typical `effort` |
|---|---|---|
| `haiku` | Mechanical and fully specified. Bulk renames, format conversion, extracting values from logs or JSON, applying a change already decided across many files, running a known command set and reporting output. No open judgment calls. | `low` |
| `sonnet` | The workhorse default. Ordinary feature work, bounded refactors, writing tests, reading a subsystem to answer a specific question, documentation, debugging with a clean repro. | `medium` |
| `opus` | Hard reasoning, or expensive to get wrong. Ambiguous debugging with no repro, architecture and cross-cutting design, security- or correctness-critical changes, anything touching auth/payments/data-loss paths, and **any unit you could not scope confidently in Step 2**. | `high` |
| `fable` | Only when the user explicitly asks for it. Fable 5 bills to usage credits purchased separately from the plan — never route to it on your own judgment. | as asked |

Two rules that override the table:

- **Uncertainty routes up.** If you cannot tell whether a unit is `sonnet` or `opus`, it is `opus`. The cost of one over-provisioned agent is small; the cost of a wrong architectural decision propagating through the rest of the work is not.
- **Verification routes down.** Checking that a stated thing is true — does this file contain X, does this command still exit 0, is this symbol referenced anywhere — is `haiku` work even when the thing being checked is hard.

## Step 4 — Dispatch

Send every independent unit in a **single message with multiple tool calls** so they run concurrently:

```
Agent(
  description: "<3-5 words>",
  a fresh general subagent (read-only if the harness has an explore agent; a planner only if one exists)
  model: "sonnet",                    # from the table above
  prompt: "<self-contained brief>"
)
```

`model` overrides the agent definition's own frontmatter, so the table wins over the agent's default.

Each brief must be self-contained: the goal, the exact files or scope it owns, what "done" looks like, and what to report back. The agent cannot see your conversation.

While agents run, do the critical-path work yourself. Do not poll, and do not redo delegated work — integrate what comes back.

## Step 5 — Escalate the decision itself

If the routing decision is the hard part — you cannot tell what the units are, or whether the task decomposes at all — that is a signal the task needs a plan before it needs agents. Consult the `advisor` agent for a plan, then route against it. Do not spawn a fan-out to discover the shape of the problem.

## Anti-patterns

- Spawning to look parallel. One agent doing what you could do in three tool calls is a net loss.
- Delegating the blocking step and then waiting on it.
- Splitting one file's edit across two agents.
- Routing everything to `opus` "to be safe" — that defeats the point. The table exists so the frontier model is spent where reasoning actually decides the outcome.
- Routing safety-critical or ambiguous work to `haiku` to save tokens. Never do this.

## Verification

Before you consider the routing done:

- Every dispatched unit had a disjoint write set.
- Nothing on your immediate critical path was delegated.
- Every `haiku` unit was genuinely mechanical, with no judgment call inside it.
- You did real work while agents ran, rather than waiting.
