# WORKED EXAMPLE — Decision Matrix

**Northgate Property · Maintenance Request Triage**

*Filled-in version of `templates/ai-vs-human-decision-matrix.md`. Teaching notes marked 📝 — delete from your own.*

---

## The matrix

| # | Step | Time | F1: Fixed rule? | F2: Messy judgement? | F3: Cost if wrong | **Decision** | Justification |
|---|---|---|---|---|---|---|---|
| 1 | Open the request | 0.4 | **Y** | N | Low | `SOFTWARE` | Pure mechanics — pull from inbox/portal. No decision made. |
| 2 | Read it, work out what's broken | 2.2 | N | **Y** | Med | `AI-AUTO` | Classifying free text into 9 known fault types. Wrong answer is caught by the human check at step 7. |
| 3 | Check for duplicate/recurrence | 0.6 | **Y** | N | Med | `SOFTWARE` | Deterministic search of job history. **Also fixes the Marie-vs-Dev inconsistency.** |
| 4 | Look up property and tenancy | 0.6 | **Y** | N | Low | `SOFTWARE` | Pure PropMan lookup. |
| 5 | Check landlord + approval threshold | 0.8 | **Y** | N | **High** | `SOFTWARE` **+ hard rule** | Threshold is a number in a field. **Ashworth rule runs here, in code, before anything else.** |
| 6 | Assign urgency | 1.0 | N | **Y** | **High** | `AI-APPROVE` | Highest-consequence step. Model proposes, human confirms. Legal exposure if an emergency is downgraded. |
| 7 | Decide which trade | 0.7 | N | **Y** | Med | `AI-APPROVE` | £95 wasted callout when wrong; currently the most common error. Reviewed alongside step 6 in one screen. |
| 8 | Check contractor availability | 0.9 | **Y** | N | Low | `SOFTWARE`* | *Blocked — Trades Diary API unconfirmed. See below. |
| 9 | Copy into Maintenance Tracker | 2.0 | — | — | **None** | **`DELETE`** | Provably unused since March 2022. Remove the step entirely. |
| 10 | Raise job + notify contractor | 1.1 | N | **Y** | Med | `AI-APPROVE` | Drafts the job record and contractor email; human releases it. |
| 11 | Reply to tenant with timescale | 1.1 | N | **Y** | Low | `AI-APPROVE` | Drafts; human sends. Tone matters, nothing leaves unseen. |
| 12 | Handle the ones that don't fit | — | N | Y | **High** | `HUMAN` | ~14% of cases. Disputes, complaints, tenant-responsibility. Too varied, too consequential, not worth building. |

```
SOFTWARE     : 4 steps   (1, 3, 4, 5)   — plus step 8, blocked
AI-AUTO      : 1 step    (2)
AI-APPROVE   : 5 steps   (6, 7, 10, 11)
HUMAN        : 1 step    (12)
DELETE       : 1 step    (9)
```

> **📝 TEACHING NOTE — the shape of this table is the lesson**
>
> Twelve steps. **Only one is fully automatic AI.** Four are ordinary software with no model involved at all. One gets deleted outright.
>
> If you had walked in and said "let's put an AI agent on maintenance triage," you'd have built one box that does all twelve. It would have got the arithmetic of approval thresholds wrong sometimes, ignored the Ashworth rule, and silently downgraded an emergency for a vulnerable tenant.
>
> **The three filters aren't bureaucracy. They're the difference between a system that works and one that lands you in a tribunal.**

---

## Why each decision, in more detail

### Step 2 is `AI-AUTO` but step 6 is `AI-APPROVE` — why?

Both are AI judgement calls. The difference is **filter 3**.

Getting the fault type wrong (step 2) produces a visibly odd suggestion that the human reviewing step 6/7 will catch two steps later. It's self-correcting.

Getting urgency wrong (step 6) means a tenant with no heating in January is told "five working days." Nobody catches it until they complain — or until it becomes a housing enforcement matter. **The failure is silent, slow, and legally exposed.**

> **📝 TEACHING NOTE**
> Beginners bucket by *how hard the task is*. Bucket by **what happens when it's wrong and nobody notices.** A hard task with a loud failure is safer to automate than an easy task with a silent one.

### Step 5 is `SOFTWARE`, not AI — why?

Marie described it as a decision, so it *feels* like judgement. It isn't. It's `if job_cost_estimate > landlord.approval_threshold`. That's a number compared to a number.

**Never give a model a comparison it must get right every time.** It's slower, costs money, and is occasionally wrong for no benefit.

### Step 9 is `DELETE`, not automated — why?

The reflex is "we can automate the spreadsheet update." **Don't automate a step that shouldn't exist.**

> **📝 TEACHING NOTE**
> This is one of the most common and most expensive beginner mistakes. Automating waste makes the waste permanent — now it's in code, someone maintains it, and in three years nobody remembers it was pointless. **Ask "should this step exist?" before "can this step be automated?"**

### Step 8 is blocked

Trades Diary has no confirmed API. Options, in the report:
1. Wait for the vendor's reply *(recommended — it's free)*
2. Keep it manual in phase 1 — costs 0.9 min/case, doesn't block anything else
3. Screen-scraping — **rejected**, fragile and likely against their terms

**Phase 1 proceeds with option 2.** One blocked step should never hold up the other eleven.

---

## Hard rules

*These run in code, before the model gets a vote. They cannot be overridden by it.*

| # | Rule | Where it came from | What breaks without it |
|---|---|---|---|
| **1** | **Property in Ashworth portfolio (41 properties) → always route to human, always call landlord, regardless of cost or urgency** | Discovery §6, Rule 1 | **Legal.** Tribunal in 2021. Not in any written agreement. |
| **2** | **Request text matches water terms (leak/drip/damp/wet/flood/burst) → minimum urgency = Urgent** | Discovery §6, Rule 2 | £90 fix becomes £4,000 ceiling replacement |
| **3** | **No heating + date Nov–Mar + tenant flagged vulnerable → Emergency** | Discovery §6, Rule 3 | Legal duty of care. **⚠️ Requires the vulnerable-tenant list to be written down — it currently exists only in one person's memory. This is a prerequisite, not a feature.** |
| 4 | Estimated cost > landlord threshold → approval required, **except** where urgency = Emergency | Correction log, 16 Oct | Emergencies stuck in approval queues for 1.5 days |
| 5 | Model confidence low, or >1 distinct fault detected → `NEEDS_REVIEW` | Exceptions §5 (7% multi-fault) | Three of a tenant's four problems silently dropped |
| 6 | Never auto-send anything to a tenant in phase 1 | Change-size check | Trust |

> **📝 TEACHING NOTE — Rule 3 is the important one**
>
> Notice it's written as **a prerequisite, not a feature**. You cannot code a rule about vulnerable tenants when the list of vulnerable tenants doesn't exist anywhere except in Marie's head.
>
> So the audit's recommendation isn't "build this rule." It's **"write this list down first — and by the way, you have a serious key-person risk that has nothing to do with AI."**
>
> Being willing to say *"the first thing you need to do has nothing to do with what you're paying me for"* is exactly what makes a client trust the rest of the document.
>
> Also note rule 4 exists **only because of the correction log.** The map was wrong; Marie fixed it; the fix became a hard rule.

---

## The change-size check ⭐

| Question | Answer |
|---|---|
| How many steps does Marie see today? | 12 |
| How many after phase 1? | **6** (she reviews at 6/7, releases at 10, sends at 11, handles 12) |
| **Would she still be able to tell whether it worked?** | ✅ **Yes** — she still sees the fault type, the urgency, and the trade before anything happens |
| Where did she check the work as she went? | Steps 6–7 (urgency/trade) and step 11 (reply to tenant) |
| **Are those checkpoints still visible?** | ✅ **Yes — deliberately preserved** |
| Does anyone open a different application? | ❌ **No** — review happens inside PropMan, where she already works |
| New vocabulary to learn? | ❌ No — same three urgency labels, same trade names |

> **📝 TEACHING NOTE**
> **12 steps → 6, not 12 → 1.** That's the rule applied.
>
> The one-step version is technically achievable and would have been abandoned within a month. Marie's confidence in the process comes from seeing the urgency and trade decision before it goes out. Remove that and you've removed her ability to tell whether the system is right — so she'd start double-checking everything manually, and you'd have added work rather than removed it.
>
> **We deliberately kept a review step we could technically have removed.** That's the whole rule, and it's the hardest one for an engineer to accept.

---

## Build sequence

*Ranked by* volume × time saved ÷ risk

| Priority | Step(s) | Why first | Saving/case | Risk | Phase |
|---|---|---|---|---|---|
| **1** | **9 — delete the spreadsheet** | **Free. No software. This week.** | 2.0 min | None | **Immediate** |
| 2 | 1, 3, 4, 5 — the software layer | Deterministic, no model risk, unlocks everything else | 2.2 min | Low | Phase 1 |
| 3 | 2 — fault classification | Highest single AI saving, self-correcting | 1.9 min | Low | Phase 1 |
| 4 | 6, 7 — urgency + trade, with approval | The valuable judgement, kept under review | 0.9 min | Med | Phase 1 |
| 5 | 10, 11 — draft job + tenant reply | Needs 1–4 working first | 1.3 min | Low | Phase 2 |
| 6 | 8 — contractor availability | **Blocked on vendor** | 0.8 min | — | Phase 3 |
| 7 | 12 — exceptions | **Never.** Stays human. | — | — | — |

**Phase 1 scope, in one sentence:**
> Automatically read incoming maintenance requests, classify the fault, check duplicates and landlord thresholds, apply the three hard rules, and present a proposed urgency and trade to a property manager for one-click approval inside PropMan — with the spreadsheet step removed entirely.

> **📝 TEACHING NOTE**
> **Priority 1 is not a build.** It's "stop doing this." It's the largest single saving in the whole project and it costs nothing.
>
> Lead with it in the presentation. It proves you're not just here to sell software, and it buys you credibility for everything that follows.

---

## Sign-off

The `HUMAN` and `AI-APPROVE` decisions are business calls about acceptable risk, not technical ones.

| | |
|---|---|
| Prepared by | [name] |
| Date | 20 Oct |
| Reviewed by | R. Mehta, Director |
| Agreed | 24 Oct |
| **Noted disagreement** | **Director asked whether step 6 (urgency) could be fully automatic to save the review time. Agreed to revisit after 3 months of measured data — not before. Recorded here so the decision has a date and a name against it.** |

> **📝 TEACHING NOTE**
> **Write the disagreement down.** The director may well be right in six months. But if urgency goes fully automatic and an emergency gets missed, you want a record showing the trade-off was explained, the decision was deferred pending data, and everyone agreed to that.
>
> This protects the client as much as it protects you. It's also the difference between a consultant and someone a business trusts with a second project.

---

**Next:** `03-worked-eval-set.md`
