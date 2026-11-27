# TEMPLATE — Eval Test Set

*Copy this into a spreadsheet. A spreadsheet is a completely valid eval suite — don't over-engineer it.*

---

## Setup — fill this in before running anything

| | |
|---|---|
| **System being tested** | |
| **Process step it handles** | |
| **Version** | v1 |
| **Date** | |
| **Where the cases came from** | |
| **Anonymised?** | |

### What "correct" means — **write this before you test**

*If you decide after seeing the results, you'll unconsciously grade to pass.*

- [ ] **Exact match** — output must equal expected *(classification, approve/reject, routing)*
- [ ] **Contains key facts** — must include the right amount / date / name *(extraction)*
- [ ] **Same decision, different wording** — outcome matches *(judgement tasks)*
- [ ] **A human would accept this** — needs a rubric *(drafting, summarising)*

**My definition, in one sentence:**
>

### Failure severity — score these separately

| Severity | Definition for this system | Acceptable rate |
|---|---|---|
| **Critical** | *(e.g. wrongly approved a refund that should have been rejected)* | 0% |
| **Serious** | *(e.g. wrong category, sent to wrong team)* | < 5% |
| **Minor** | *(e.g. flagged for review when it didn't need to be)* | < 15% |

*Wrongly rejecting a valid claim and wrongly flagging one for review are both "wrong," and one costs far more. Never score them together.*

---

## Case mix — aim for this distribution

| Bucket | What it is | Target | Have |
|---|---|---|---|
| **Normal** | The everyday case | 50% | |
| **Edge** | Rare but legitimate — two accounts, exactly at the threshold, foreign address | 25% | |
| **Nasty** | Deliberately awful — empty, contradictory, hostile, wrong language, scan of a fax | 15% | |
| **Replay** | Cases it has already failed on | 10%, growing | |
| | | **Total: 20–50 to start** | |

**The nasty bucket is the one people skip and the one that finds the real problems.**

---

## The test set

| # | Bucket | Input (or reference) | Expected output | Actual output | Pass? | Severity | Failure type | Notes |
|---|---|---|---|---|---|---|---|---|
| 1 | Normal | | | | | | | |
| 2 | Normal | | | | | | | |
| 3 | Normal | | | | | | | |
| 4 | Edge | | | | | | | |
| 5 | Edge | | | | | | | |
| 6 | Nasty | | | | | | | |
| 7 | Nasty | | | | | | | |
| 8 | Replay | | | | | | | |
| … | | | | | | | | |
| 30 | | | | | | | | |

**Run each case at least three times.** If the same input produces three different answers, **that instability is itself a finding** — report it.

| # | Run 1 | Run 2 | Run 3 | Consistent? |
|---|---|---|---|---|
| 1 | | | | |
| 2 | | | | |

---

## Score card

```
Total cases                : ____
Passed                     : ____   ( ____% )
Failed                     : ____   ( ____% )

By bucket
  Normal                   : ____ / ____   ( ____% )
  Edge                     : ____ / ____   ( ____% )
  Nasty                    : ____ / ____   ( ____% )
  Replay                   : ____ / ____   ( ____% )

By severity
  Critical failures        : ____   ← must be 0
  Serious failures         : ____
  Minor failures           : ____

Inconsistent across runs   : ____
```

---

## Failure analysis ⭐ — the part that matters

**Read every single failure individually. The score tells you *whether* there's a problem. The failures tell you *what* it is.**

| Failure type | Count | What it means | Fix |
|---|---|---|---|
| Missing information the model needed | | It couldn't have known | Fix the retrieval / the inputs |
| Instructions were ambiguous | | It guessed | Rewrite instructions, add examples |
| Confidently wrong | | It invented something | Add a cross-check or guardrail |
| Should have escalated | | No "unsure" path exists | Build the escalation |
| Input format broke it | | | Handle in code before the model |
| **The expected answer was wrong** | | **The human got it wrong originally** | **Fix your test set — and tell the client** |

*That last row happens more than you'd think. When you find it, you've discovered an error rate in the client's current process. That's a finding worth money on its own.*

### The failures, individually

**Case #___ — what happened and why:**
>

**Case #___ — what happened and why:**
>

**Case #___ — what happened and why:**
>

---

## Version history ⭐

*This four-line progression is one of the most persuasive artefacts you can produce. Put it in the audit. Put it in the interview.*

| Version | Score | Critical failures | What changed | Date |
|---|---|---|---|---|
| v1 | ____% | | Baseline | |
| v2 | ____% | | | |
| v3 | ____% | | | |
| v4 | ____% | | | |

**Always re-run the whole set, not just the failures. Fixes break things that were working.**

---

## Guardrails — for the failures you can't fix

*An eval measures. A guardrail acts on live traffic.*

| # | Guardrail | Trigger | Action | Built? |
|---|---|---|---|---|
| 1 | Required field missing | | Reject before calling the model | |
| 2 | Referenced record doesn't exist | | Escalate | |
| 3 | Value outside plausible range | | Escalate | |
| 4 | Hard rule breached | | Block | |
| 5 | Model expressed uncertainty | | Route to human | |
| 6 | Suspicious instruction-like text in input | | Flag *(prompt injection)* | |
| 7 | **Kill switch** | Manual | Stop everything | |

**The client must know where the kill switch is.**

---

## Rollout ladder

*Move a step down this ladder only when the numbers justify it, and let the client see the numbers.*

| Stage | Description | Entry criteria | Current? |
|---|---|---|---|
| **1. Shadow** | Runs alongside the human, nothing takes effect. Compare answers. | Anything above 0% | |
| **2. Human approves** | Model drafts, person signs off before anything happens | Score > 85%, 0 critical | |
| **3. Auto + sampling** | Runs alone, human spot-checks a % | Score > 95%, 0 critical over 2 weeks | |
| **4. Fully automatic** | No human in the path | Sustained, and failure cost is low | |

**Start at shadow mode whenever you can.** It costs nothing, breaks nothing, and generates a huge test set for free.

---

## Production monitoring

*Once live, track these. Every production failure becomes a permanent new test case.*

| Metric | Baseline | Week 1 | Week 4 | Week 12 |
|---|---|---|---|---|
| Cases processed | | | | |
| Escalation rate | | | | |
| **Human override rate** | | | | |
| Time per case | | | | |
| Cost per case | | | | |
| Cases a human had to fix afterwards | | | | |

**A rising escalation rate is an early warning.**
**A rising override rate means either it's getting worse or trust is falling — find out which.**

- [ ] Every production failure has been added to the test set
