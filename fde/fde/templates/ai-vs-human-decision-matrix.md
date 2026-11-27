# TEMPLATE — AI vs. Software vs. Human Decision Matrix

*Run every step from your process map through the three filters. One row per step. Justify every decision in a sentence — if you can't justify it, you haven't decided it.*

---

## The three filters

```
FILTER 1  Does this step follow a fixed rule that must be right every single time?
          YES → ordinary software. NOT AI.
          (A model gives a slightly different answer each time. Never choose
           unreliability where you don't need flexibility.)

FILTER 2  Does someone have to read something messy and make a judgement call?
          YES → this is what the model is actually for.

FILTER 3  What does it cost when this goes wrong and nobody catches it?
          EXPENSIVE / LEGAL / IRREVERSIBLE → stays human, or human-approves.
          (This is a business decision, not a technical one. The client makes it.
           Your job is to lay out the trade-off clearly.)
```

**Expect three buckets, never one.** All-or-nothing means the analysis hasn't been done.

---

## The matrix

| # | Step | Time (min) | Volume /wk | F1: Fixed rule? | F2: Messy judgement? | F3: Cost if wrong | **Decision** | Justification |
|---|---|---|---|---|---|---|---|---|
| 1 | | | | Y/N | Y/N | Low/Med/High | | |
| 2 | | | | | | | | |
| 3 | | | | | | | | |
| 4 | | | | | | | | |
| 5 | | | | | | | | |
| 6 | | | | | | | | |
| 7 | | | | | | | | |
| 8 | | | | | | | | |

**Decision values:** `SOFTWARE` · `AI-AUTO` · `AI-APPROVE` · `HUMAN`

---

## The four decisions explained

**`SOFTWARE`** — ordinary code, no model involved.
Calculations, lookups, threshold checks, routing on a field that already exists, format validation. Deterministic and free.

**`AI-AUTO`** — the model runs and nothing looks at it.
Only for steps where the failure cost is genuinely low and the eval score has earned it. Don't start here.

**`AI-APPROVE`** ⭐ — the model drafts, a person signs off before anything happens.
**The most underrated bucket.** Captures most of the time saving with almost none of the risk. **When in doubt, put the step here.** Steps move from here to `AI-AUTO` later, once the numbers justify it — never before.

**`HUMAN`** — the model doesn't touch it.
Because failure is too expensive, or because volume is too low to be worth building and maintaining.

---

## Worked example

*An eight-step refund process, for reference. Note the split: 4 automatic, 3 approved, 1 human.*

| # | Step | F1 | F2 | F3 | Decision | Justification |
|---|---|---|---|---|---|---|
| 1 | Pull the request from the inbox | Y | N | Low | `SOFTWARE` | Pure mechanics. No judgement. |
| 2 | **Check payment method — company card?** | Y | N | **High** | `SOFTWARE` (hard rule) | Undocumented rule found in discovery. Must run **before** the model, always. |
| 3 | Look up the customer record | Y | N | Low | `SOFTWARE` | Deterministic lookup. |
| 4 | Read the request, work out what they want | N | **Y** | Med | `AI-AUTO` | Classification into 6 known categories. Eval score 96%. Wrong category is caught downstream. |
| 5 | Check against refund policy | N | **Y** | Med | `AI-APPROVE` | Model drafts the assessment, agent approves. Policy is nuanced. |
| 6 | Calculate the refund amount | Y | N | High | `SOFTWARE` | **Never let a model do arithmetic that has to be right.** |
| 7 | Draft the response | N | **Y** | Med | `AI-APPROVE` | Model drafts, human sends. Tone matters and nothing leaves unseen. |
| 8 | Handle escalations and unusual cases | N | Y | **High** | `HUMAN` | Rare (~4% of cases) and expensive to get wrong. Not worth building. |

```
SOFTWARE     : 4 steps
AI-AUTO      : 1 step
AI-APPROVE   : 2 steps
HUMAN        : 1 step
```

---

## Hard rules

*Anything that must always happen regardless of what the model thinks. These go in code, placed **before** the model gets a vote — not as a hint in a prompt.*

| # | Rule | Where it came from | What breaks without it |
|---|---|---|---|
| 1 | | Discovery / policy / legal | |
| 2 | | | |
| 3 | | | |

**Good candidates:** anything legally required · anything the "why is this step here?" hunt turned up · any threshold ("never auto-approve above £___") · any absolute prohibition ("never send to an external address").

---

## The change-size check ⭐

*Do this before you finalise. It's the check people skip and the reason systems get abandoned.*

**Rule:** *Make it different enough to get the return, and not so different that people can't tell whether it actually worked.*

| Question | Answer |
|---|---|
| How many steps does the person see today? | |
| How many will they see after? | |
| **Would they still be able to tell whether it worked?** | Yes / No |
| Where did they used to check the work as they went? | |
| **Are those checkpoints still visible to them?** | Yes / No |
| Does anyone have to open a different application? | Yes / No |
| Does anyone have to learn new vocabulary? | Yes / No |

**If "would they still be able to tell whether it worked" is No — go back and put a checkpoint in.**
Let them still see the data where they used to. Just don't make them type it.

**If "does anyone have to open a different application" is Yes — you have probably built the wrong thing.** Connect to what they already run.

---

## Build sequence

*Rank by* **volume × time saved ÷ risk if wrong.** *Phase one should be one or two steps, not the whole process.*

| Priority | Step(s) | Why first | Est. saving | Risk | Phase |
|---|---|---|---|---|---|
| 1 | | | | | Phase 1 |
| 2 | | | | | Phase 1 |
| 3 | | | | | Phase 2 |
| 4 | | | | | Phase 2 |
| 5 | | | | | Later |

**Phase 1 scope, in one sentence:**
>

---

## Sign-off

The `HUMAN` and `AI-APPROVE` decisions are business calls about acceptable risk. **Get them agreed explicitly, in writing.** If the client later wants a step moved to `AI-AUTO`, that's a decision with a name attached to it.

| | |
|---|---|
| Prepared by | |
| Date | |
| Reviewed by (client) | |
| Agreed date | |
| Notes / disagreements | |

---

**Next:** `eval-test-set-template.md`
