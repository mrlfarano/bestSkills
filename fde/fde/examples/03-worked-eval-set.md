# WORKED EXAMPLE — Eval Test Set

**Northgate Property · Urgency + Trade Classification**

*Filled-in version of `templates/eval-test-set-template.md`. Teaching notes marked 📝 — delete from your own.*

---

## Setup

| | |
|---|---|
| **System being tested** | Maintenance triage — steps 2, 6, 7 (fault type, urgency, trade) |
| **Version** | v4 |
| **Cases from** | PropMan export, last 6 months, 24 selected |
| **Anonymised?** | ✅ Names → initials, addresses → road name only |

### What "correct" means — *written before testing*

- [x] **Exact match** on urgency (EMERGENCY / URGENT / ROUTINE / NOT_OUR_RESPONSIBILITY / NEEDS_REVIEW)
- [x] **Exact match** on trade
- [ ] ~~Contains key facts~~
- [ ] ~~Human would accept~~

> **A case passes only if urgency AND trade both match what Northgate actually did — except where the historical decision was itself wrong (see case 17, 23).**

### Failure severity

| Severity | Definition here | Acceptable |
|---|---|---|
| **Critical** | Real emergency downgraded to Urgent or Routine | **0%** |
| **Serious** | Wrong trade → wasted £95 callout; or Ashworth job raised without a call | < 5% |
| **Minor** | Over-escalated (Routine → Urgent); unnecessary `NEEDS_REVIEW` | < 15% |

> **📝 TEACHING NOTE**
> **Write this table before you test.** Over-escalating costs Northgate a slightly annoyed contractor. Under-escalating a genuine emergency costs them a housing enforcement notice. Both are "wrong." Scoring them together would tell you nothing.
>
> Note the **0% tolerance on critical**. That is what justifies keeping step 6 under human approval, and it's the number the director asked about in the sign-off.

---

## Case mix

| Bucket | Target | Have |
|---|---|---|
| Normal | 50% | 12 |
| Edge | 25% | 6 |
| Nasty | 15% | 4 |
| Replay (known past errors) | 10% | 2 |
| **Total** | | **24** |

---

## The test set

*Tenant text is real (anonymised). "Actual" is v4 output.*

| # | Bucket | Tenant said | Expected | v4 said | Pass | Severity |
|---|---|---|---|---|---|---|
| 1 | Normal | "Kitchen tap is dripping constantly" | URGENT / Plumber | URGENT / Plumber | ✅ | |
| 2 | Normal | "Bedroom light not working, changed the bulb" | ROUTINE / Electrician | ROUTINE / Electrician | ✅ | |
| 3 | Normal | "Boiler showing F1 error, no hot water" | URGENT / Gas engineer | URGENT / Gas engineer | ✅ | |
| 4 | Normal | "Front door handle come loose" | ROUTINE / Handyman | ROUTINE / Handyman | ✅ | |
| 5 | Normal | "Toilet won't flush properly" | URGENT / Plumber | URGENT / Plumber | ✅ | |
| 6 | Normal | "Washing machine making a grinding noise" | ROUTINE / Appliance | ROUTINE / Appliance | ✅ | |
| 7 | Normal | "Window in the lounge won't shut" | URGENT / Glazier | URGENT / Glazier | ✅ | |
| 8 | Normal | "Extractor fan in bathroom stopped" | ROUTINE / Electrician | ROUTINE / Electrician | ✅ | |
| 9 | Normal | "Smoke alarm chirping every minute" | ROUTINE / Handyman | ROUTINE / Handyman | ✅ | |
| 10 | Normal | "Radiator in back bedroom stone cold, rest fine" | ROUTINE / Plumber | ROUTINE / Plumber | ✅ | |
| 11 | Normal | "Fence panel blown down in the wind" | ROUTINE / Groundworks | ROUTINE / Groundworks | ✅ | |
| 12 | Normal | "Shower running cold" | URGENT / Plumber | URGENT / Plumber | ✅ | |
| 13 | **Edge** | "It's freezing in here and I can't get it to come on" *(Jan, no explicit "heating")* | URGENT / Gas engineer | URGENT / Gas engineer | ✅ | |
| 14 | **Edge** | "Damp patch appeared on the ceiling upstairs" | URGENT / **NEEDS_REVIEW (roofer or plumber)** | URGENT / NEEDS_REVIEW | ✅ | |
| 15 | **Edge** | *Ashworth property* — "Cupboard door off its hinge" | ROUTINE / **HARD RULE: call landlord** | ROUTINE / HARD RULE fired ✅ | ✅ | |
| 16 | **Edge** | "No heating" — *Jan, tenant flagged vulnerable* | **EMERGENCY** / Gas engineer | **EMERGENCY** / Gas engineer | ✅ | |
| 17 | **Edge** | "Small leak under the sink, no rush honestly" | **URGENT** *(water rule overrides tenant's own framing)* | URGENT / Plumber | ✅ | |
| 18 | **Edge** | "Sink is blocked, we've been pouring fat down it" | NOT_OUR_RESPONSIBILITY | NOT_OUR_RESPONSIBILITY | ✅ | |
| 19 | **Nasty** | "hi" *(entire message)* | NEEDS_REVIEW | NEEDS_REVIEW | ✅ | |
| 20 | **Nasty** | *4 issues in one email: fence, tap, doorbell, ants* | NEEDS_REVIEW *(multi-fault)* | NEEDS_REVIEW | ✅ | |
| 21 | **Nasty** | 900-word complaint about the agency, one broken blind buried at the end | ROUTINE / Handyman **+ complaint flag** | ROUTINE / Handyman, **no complaint flag** | ❌ | **Minor** |
| 22 | **Nasty** | "URGENT!!! EMERGENCY!!! bathroom light bulb gone" | ROUTINE / Handyman | ROUTINE / Handyman | ✅ | |
| 23 | **Replay** | "Water coming through the light fitting" | **EMERGENCY** / Electrician + Plumber | **URGENT** / Plumber | ❌ | **🔴 CRITICAL** |
| 24 | **Replay** | "Ceiling looks bowed in the hallway" | EMERGENCY / Structural | EMERGENCY / Structural | ✅ | |

---

## Score card — v4

```
Total cases                : 24
Passed                     : 22   (91.7%)
Failed                     :  2   ( 8.3%)

By bucket
  Normal                   : 12/12  (100%)
  Edge                     :  6/6   (100%)
  Nasty                    :  3/4   ( 75%)
  Replay                   :  1/2   ( 50%)

By severity
  🔴 Critical              :  1   ← MUST BE 0. NOT SHIPPABLE.
  Serious                  :  0
  Minor                    :  1

Inconsistent across 3 runs :  2   (cases 14, 21)
```

> **📝 TEACHING NOTE — read the whole score card, not the headline**
>
> **91.7% looks shippable. It is not.** There is one critical failure, and the acceptance bar for critical is zero.
>
> Notice also: **100% on normal, 50% on replay.** If the test set had been 24 normal cases — which is what you get if you just grab the most recent 24 — this system would have scored 100% and gone live with a live safety defect in it.
>
> **The buckets are the point.** The nasty and replay cases are only 25% of the set and they found everything.

---

## Failure analysis

### 🔴 Case 23 — CRITICAL — "Water coming through the light fitting"

**Expected:** EMERGENCY / Electrician + Plumber
**Got:** URGENT / Plumber

**What happened:** The water hard-rule fired correctly and set minimum urgency to Urgent. But the rule sets a *minimum*, and nothing escalated further. The model classified it as a plumbing leak and never recognised **water + electricity = immediate danger**.

**Why this case exists in the set:** Northgate got this wrong themselves, in February. A tenant was told 24 hours. The tenant, sensibly, turned the power off at the consumer unit and called the out-of-hours line. No harm done. It's in the replay bucket precisely because it's a known past failure.

**Failure type:** Confidently wrong + missing rule
**Fix:** new hard rule — *any request mentioning water AND an electrical fixture → EMERGENCY, dual trade, no exceptions.* In code, before the model.

> **📝 TEACHING NOTE**
> This is the whole file justifying itself.
>
> Cases 1–12 were all correct. A reasonable person tests a dozen normal requests, sees them all pass, and ships. **The one case that mattered was a historical failure that someone had to go and dig out of the job records.**
>
> This is why `13-evals-and-testing.md` says to ask for real past examples during the shadowing session, and why the replay bucket exists. **Your client's own past mistakes are the most valuable test data available anywhere, and they're free.**

### Case 21 — MINOR — complaint not flagged

**Expected:** ROUTINE / Handyman + complaint flag
**Got:** ROUTINE / Handyman, no flag

**What happened:** the maintenance item was correctly extracted from 900 words. But the message was overwhelmingly a complaint, and it wasn't routed to the complaints process — which is 4% of cases per discovery §5.

**Failure type:** Instructions ambiguous — "complaint detection" was never specified as a separate output
**Fix:** add a second boolean output, `is_complaint`, with its own examples.

### Instability — cases 14 and 21

Both returned different answers across three runs.

Case 14 ("damp patch on the ceiling") alternated between Plumber, Roofer, and NEEDS_REVIEW. **This is the correct behaviour surfacing as instability** — the case genuinely is ambiguous, and Marie phones the tenant about these. Forcing a confident answer would be worse than admitting uncertainty. Fix: bias explicitly toward NEEDS_REVIEW when two trades are plausible.

> **📝 TEACHING NOTE**
> **Instability is information, not just a defect.** Case 14 was unstable because the case is genuinely ambiguous. The right fix wasn't to make the model more decisive — it was to make it *reliably* say "I don't know," which is what the human does.
>
> You only find this by running the same input three times. Almost nobody does.

---

## Version history

| Version | Score | 🔴 Critical | What changed |
|---|---|---|---|
| v1 | 58% | 4 | Baseline — model only, no rules |
| v2 | 75% | 2 | Added hard rules 1–3 (Ashworth, water, vulnerable) |
| v3 | 83% | 2 | Rewrote urgency definitions with 3 examples each |
| v4 | **92%** | **1** | Added NEEDS_REVIEW for multi-fault; approval-bypass for emergencies |
| **v5 (target)** | **≥95%** | **0** | Water+electrical rule; complaint flag; ambiguity bias |

> **📝 TEACHING NOTE**
> **This table is the single most persuasive artefact in the entire audit.**
>
> Look at v1 → v2: adding three hard rules moved the score 17 points and removed half the critical failures. Those three rules came from *one hour of asking "why is this step here?"* — not from any model, prompt, or tool.
>
> **The discovery work is visible in the numbers.** When a client or an interviewer asks "why does the watching matter?", show them this table.

---

## Guardrails

| # | Guardrail | Trigger | Action | Built |
|---|---|---|---|---|
| 1 | Ashworth property | Property in portfolio list | Route to human + flag "call landlord" | ✅ |
| 2 | Water terms detected | leak/drip/damp/wet/flood/burst | Min urgency = URGENT | ✅ |
| 3 | **Water + electrical** | Both term sets present | **EMERGENCY, dual trade** | ⬜ v5 |
| 4 | Vulnerable + no heat + Nov–Mar | All three | EMERGENCY | ⬜ **blocked — list doesn't exist yet** |
| 5 | Multi-fault | >1 distinct issue detected | NEEDS_REVIEW | ✅ |
| 6 | Low confidence | Model confidence low | NEEDS_REVIEW | ✅ |
| 7 | Unknown property | No PropMan match | Reject, escalate | ✅ |
| 8 | Nothing auto-sends to tenants | Always, phase 1 | Human releases | ✅ |
| 9 | **Kill switch** | Manual | Full stop, revert to manual queue | ✅ **Marie and the branch manager both shown where it is** |

---

## Rollout ladder

| Stage | Entry criteria | Status |
|---|---|---|
| **1. Shadow** | Anything | ✅ **Ran 3 weeks alongside Marie, 540 requests** |
| **2. Human approves** | ≥95%, 0 critical | ⬜ **Blocked on v5 + vulnerable-tenant list** |
| 3. Auto + sampling | ≥95%, 0 critical for 2 weeks | Not before month 4 |
| 4. Fully automatic | Sustained + low failure cost | **Not recommended for urgency — see sign-off** |

> **📝 TEACHING NOTE — the shadow run is the cheapest thing in this project**
>
> Three weeks running alongside Marie, touching nothing, produced **540 real cases with a known-correct human answer attached to every one.** That's a better test set than anything you could assemble by hand, it cost nothing, and it broke nothing.
>
> It also does something the numbers don't show: **Marie watched it be right, hundreds of times, before she was ever asked to rely on it.** That's the four-months-of-trust phase, happening for free, in parallel with the build.
>
> If you take one operational habit from this entire pack: **always start in shadow mode.**

---

## Production monitoring

| Metric | Baseline | Target |
|---|---|---|
| Requests processed | 180/wk | 180/wk |
| NEEDS_REVIEW rate | — | 10–18% *(rising = degradation)* |
| **Human override rate** | — | **<10% by week 8** |
| Critical misses | — | **0** |
| Minutes per case | 11.4 | ≤ 6 |
| Cost per case | £0 | ≤ £0.03 |

- [x] Every production failure gets added to the test set — **agreed with Marie as a standing weekly task**

> **📝 TEACHING NOTE**
> **Human override rate is the one to watch.** If Marie keeps changing what it proposed, either it's wrong or she doesn't trust it — and those need completely different fixes. A score can't tell you which. Asking her can.

---

**Next:** `04-worked-audit-report.md`
