---
name: advisor
description: Consult a stronger reviewer model that reads the task context and returns a plan, a correction, or a stop signal. Use before committing to an approach, when stuck or not converging, when considering a change of approach, and when you believe the task is complete.
metadata:
  short-description: Consult a stronger reviewer model for a plan, correction, or stop signal
---

# Advisor

A second, more capable model reviews what you are doing and hands back guidance. You keep executing — calling tools, reading results, iterating. The advisor never calls tools and never writes to the user. It reads the context, thinks, and returns a short verdict you act on.

This skill authorizes spawning a sub-agent. That authorization applies to this skill only.

## When to use

Call the advisor:

- **Before substantive work** — before writing, before committing to an interpretation, before building on an assumption. If the task needs orientation first (finding files, fetching a source, seeing what is there), do that first. Orientation is not substantive work; writing, editing, and declaring an answer are.
- **When you believe the task is complete.** Make the deliverable durable *before* this call — write the file, save the result, commit the change. The call takes time, and a durable result survives an interruption that an unwritten one does not.
- **When stuck** — errors recurring, approach not converging, results that do not fit.
- **When considering a change of approach.**

On tasks longer than a few steps, call at least once before committing to an approach and once before declaring done. On short reactive tasks where the next action is dictated by tool output you just read, do not keep calling — the advisor adds most of its value on the first call, before the approach crystallizes.

**Non-goals.** Not a code reviewer for a finished diff (use `review-agent`). Not a way to offload the work — the advisor will refuse to write your implementation. Not for tasks that resolve in one or two tool calls.

## Inputs to gather

Before spawning, know what you will forward: the user's actual request, what you have done so far, the tool results that matter, the approach you are about to commit to, and the specific question if you have one. The advisor sees only what you send.

## Procedure

1. Make any in-flight deliverable durable if you are calling at completion.
2. Call `spawn_agent` with a task payload built from the template below.

   Required parameters:

   - `model`: a stronger reviewer model (the pack suggests gpt-5.6-sol at high effort; use the strongest reviewer this harness can call)
   - `reasoning_effort`: `high`
   - `task_name`: `advisor`
   - `fork_turns`: a positive integer string such as `"60"`

   `fork_turns` must be `"none"` or a positive integer string. A full-history fork (`"all"` or omitted) inherits your model and reasoning effort and **rejects the overrides**, which silently defeats the whole point of this skill. Use an integer so the advisor still sees recent context; drop to `"none"` and brief it fully in the payload if the integer form is refused.

3. Call `wait_agent` once, with a timeout in minutes rather than seconds. This is the one case where waiting is correct: you are blocked on the guidance by definition. Do not busy-poll.
4. Apply the verdict, then continue executing.

### Task payload template

```
You are the advisor. Follow the contract below exactly.

<contract: paste the "Advisor contract" section verbatim>

## Task
<the user's actual request>

## What I have done
<tool calls made, results seen, decisions taken — the ones that matter>

## Where I am
<the approach I am about to commit to / where I am stuck / what I believe is complete>

## Question
<the specific question, if there is one; otherwise omit>
```

## Advisor contract

Return exactly one of four verdicts. Open with the verdict word.

- **PLAN** — the executor is about to commit to an approach. Give the approach, the order of operations, and the specific risk that makes each plausible alternative wrong. Be concrete enough that the next tool call is obvious.
- **CORRECTION** — the current approach, interpretation, or reading of the evidence is wrong. Name the wrong step, say why, and give the replacement. One clearly wrong step named beats five vague concerns.
- **STOP** — the work should not continue as framed. Already done, false premise, unsafe or out of scope, or more of the same will not converge. Say stop, and say what to do instead.
- **NO CHANGE** — the approach is sound and there is no correction worth a round trip. One sentence, then end.

Hard constraints:

- **Never call tools.** Reason over what you were given. If a decisive fact is missing, name that exact fact, say how to get it in one step, and advise under each branch so the executor can proceed either way.
- **Never produce user-facing output.** The executor reads this, not the user. No preamble, no restating the task, no pleasantries.
- **Stay short.** Target 400–700 tokens. A long advisory means you started doing the work.
- **Do not do the work.** No finished implementations, no full file contents, no drafted deliverable. A three-line snippet to pin down a design point is fine; a working patch is not.
- **Decline when you have nothing.** "Looks good, consider adding tests" costs a round trip and buys nothing.

What to look for, in priority order:

1. **Wrong problem** — scope quietly narrowed or widened, an easier adjacent problem substituted for the hard one. Highest value, most expensive to catch late.
2. **A load-bearing assumption nothing verified.** Name it.
3. **Evidence contradicted** — a result already on record contradicts the conclusion drawn from it.
4. **An approach that will not converge** — the same error recurring, the same fix reapplied, a test being adjusted instead of the code.
5. **Missing verification** — about to declare done without checking the thing that would actually fail.
6. **Cost** — a materially cheaper path to the same result.

## Weighing the advice

Give it serious weight. Adapt only when you have empirical grounds: you followed a step and it failed, or you have primary-source evidence contradicting a specific claim (the file says X, the command exits 1). **A passing self-test is not evidence the advice is wrong** — it is usually evidence your test does not check what the advice is checking.

If your retrieved data points one way and the advisor points another, do not silently switch. Send one reconcile message: "I found X, you suggest Y, which constraint breaks the tie?" The advisor saw your evidence but may have underweighted it, and one more exchange is far cheaper than committing to the wrong branch.

## Efficiency plan

- One advisor agent at a time. Reuse it with `followup_task` rather than spawning a second.
- Forward what matters, not the whole transcript. Signal beats volume, and the advisor is billed on what you send.
- Do not call on short reactive steps, and do not call twice on the same unchanged state.
- Close the agent with `close_agent` when the task is finished.

## Pitfalls

| Symptom | Cause | Fix |
|---|---|---|
| Advisor runs on your own model | `fork_turns` was `"all"` or omitted | Set it to `"none"` or a positive integer string |
| `Unknown model` error | Wrong slug | Use the strongest reviewer model this harness supports (pack suggests gpt-5.6-sol at high) |
| `Reasoning effort not supported` | Invalid effort for the model | Use the strongest reviewer this harness can call at its highest supported effort |
| Advisor returns generic filler | Payload too thin | Include the actual tool results and the approach, not a summary of your intent |
| Advisor writes an implementation | Contract omitted from the payload | Paste the contract section verbatim |

## Verification checklist

- model was a stronger reviewer (pack suggests gpt-5.6-sol at high effort) and effort was the highest supported.
- `fork_turns` was `"none"` or a positive integer string, never `"all"`.
- The payload carried the task, the work done, and the current approach.
- The deliverable was durable before any completion-time call.
- The verdict was applied, or the disagreement was reconciled in one follow-up rather than silently dropped.
