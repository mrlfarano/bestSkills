# WORKED EXAMPLE — The Audit Report

*Filled-in version of `templates/audit-report-template.md`. This is the deliverable. Teaching notes marked 📝 — delete from your own.*

---

# AI Process Audit
## Maintenance Request Triage — Northgate Property

| | |
|---|---|
| **Prepared for** | R. Mehta, Director |
| **Prepared by** | [name] |
| **Date** | 20 October |
| **Process examined** | Maintenance request triage, Property Management |
| **People observed** | Marie T. (3 hrs), Dev K. (40 min) |
| **Cases observed** | 18 live · 24 historical analysed · 540 shadow-run |
| **Status** | Final |

---

# 1. Executive summary

**What we looked at**
> How a tenant's maintenance report becomes a contractor job. Three property managers, about 180 requests a week, 8,640 a year.

**What this process costs today**
> **£55,400 a year** — £36,400 in staff time, £19,000 in errors and wasted callouts.

**What we found — three headlines**

1. **A step that costs £6,400 a year and serves no purpose.** Every request is re-typed into a spreadsheet built in 2021 for a report that no longer exists. The file was last modified in March 2022. Neither the branch manager nor the finance lead knew it existed. **This can stop this week, at no cost.**

2. **Three rules that your business depends on are written down nowhere.** Including the Ashworth arrangement (call before any job, any cost) and — most seriously — the list of vulnerable tenants for whom a winter heating failure is an emergency. **That list exists only in Marie's memory.** If Marie leaves, you have a legal duty of care you cannot discharge and no way of knowing it.

3. **Automation is viable for 9 of 12 steps, but only 1 should run without a human.** The urgency decision carries real legal exposure and should stay under review for at least the first quarter.

**What it's worth**
> An estimated **£22,700 a year** in savings against **£2,900 a year** to run, plus a **£12,000** build. Payback in about **seven months**. Critically: you were about to hire a fourth property manager to absorb 18% volume growth. **This defers that hire.**

**What to do first**
> Stop the spreadsheet step. Write down the vulnerable-tenant list. Neither requires us, software, or budget.

> **📝 TEACHING NOTE**
> **The first page contains two recommendations the client can act on without paying anyone anything.**
>
> That is deliberate. It's also the most commercially effective thing in the document — it proves the audit was about their business rather than about selling them a build. Every experienced practitioner does this.

---

# 2. How the process works today

## 2.1 Overview

> Requests arrive by email (60%), phone (25%), or tenant portal (15%). A property manager reads the tenant's own description, works out what's actually broken, checks whether it's been reported before, looks up the property and landlord, decides urgency and trade, checks whether landlord approval is needed, finds an available contractor, raises the job, and replies with a timescale.

## 2.2 Volume and cost

| Measure | Value |
|---|---|
| Requests per week | 180 (240 winter peak) |
| Requests per year | 8,640 |
| People doing this | 3 |
| **Minutes per request (measured)** | **11.4** (range 3–41) |
| Hours per week | 34.2 |
| Loaded hourly cost | £22.18 |
| **Annual staff cost** | **£36,432** |
| Error rate | 6% |
| **Annual cost of errors** | **£19,000** |
| **Total annual cost** | **£55,400** |
| Turnaround | 4 hrs, or 1.5 days where approval needed |
| Volume growth last year | **+18%** |

> **A note on the 11.4 minutes:** when asked, the team estimated 5 minutes per request. We timed 18 live requests with a stopwatch. This is not a criticism — nobody can accurately estimate the duration of work they do on autopilot. It does mean this process costs roughly twice what anyone in the business believed.

## 2.3 The steps

| # | Step | Time | Judgement? |
|---|---|---|---|
| 1 | Open the request | 0.4 | No |
| 2 | Work out what's broken | 2.2 | **Yes** |
| 3 | Check for duplicate | 0.6 | No |
| 4 | Look up property | 0.6 | No |
| 5 | Check landlord threshold | 0.8 | No |
| 6 | Assign urgency | 1.0 | **Yes** |
| 7 | Decide trade | 0.7 | **Yes** |
| 8 | Check contractor availability | 0.9 | No |
| 9 | **Copy to Maintenance Tracker** | **2.0** | **No — see §3.2** |
| 10 | Raise job, notify contractor | 1.1 | Partly |
| 11 | Reply to tenant | 1.1 | Partly |
| 12 | Handle cases that don't fit (~14%) | 15–40 | **Yes** |

*(Full detail in Appendix A.)*

## 2.4 The exceptions

| Exception | Frequency |
|---|---|
| Tenant's own responsibility | 8% |
| Four issues reported in one email | 7% |
| Contractor no-show, tenant chases | 5% |
| Actually a complaint, not maintenance | 4% |
| Property mid-sale | 2% |

---

# 3. What we found

## 3.1 Undocumented rules

**Finding 1 — The Ashworth arrangement**
> **What it is:** All 41 Ashworth properties require a call to the landlord before any job is raised, regardless of cost or urgency.
> **How we found it:** Marie hesitated when describing the approval step, then explained.
> **Why it exists:** A tribunal in 2021 over a £180 job carried out without consent.
> **Where it's written:** Nowhere. It is not in his management agreement.
> **What breaks without it:** A repeat of the 2021 dispute, within weeks of any automation going live.

**Finding 2 — The water rule**
> Anything mentioning water — leak, drip, damp, wet patch — is escalated to Urgent minimum, even when the tenant describes it as minor. A £90 fix becomes a £4,000 ceiling replacement if left five days. Learned from experience in 2019. Not written down.

**Finding 3 — Vulnerable tenants ⚠️**
> Between November and March, a heating failure for an elderly tenant or a household with children under five is treated as an Emergency, not Urgent.
> **The list of which tenants these are exists only in Marie's memory.**
>
> **This is a business risk independent of any AI project.** You have a duty of care you are currently discharging through the recall of one employee of six years. We recommend recording this list — with appropriate GDPR basis — as a priority, whatever you decide about the rest of this report.

> **📝 TEACHING NOTE**
> Finding 3 is written as a **business risk, not a technical requirement**, and the recommendation is explicitly detached from the project *("whatever you decide about the rest of this report")*.
>
> That framing is what makes a director trust the document. You have just told them the most important thing you found has nothing to do with what they're paying you for.

## 3.2 Steps with no current justification

| Step | What we were told | Verified | Recommendation |
|---|---|---|---|
| **9 — Maintenance Tracker** | *"Sarah set it up. For the monthly report I think."* Sarah left in 2022. | **File last modified 11 March 2022. Branch manager and finance lead both unaware it existed.** PropMan produces the same data natively. | **Delete the step.** |

```
2.0 minutes × 8,640 requests = 288 hours a year
288 × £22.18                 = £6,388
```

**Immediate saving: ~£6,400 a year. No software, no budget, no project.**

## 3.3 Waiting

| Where | Wait |
|---|---|
| Landlord approval | **1.5 days average, up to 5** |
| Job raised → contractor confirms | 3 hours |

> 11 minutes of work spread across up to 5 days. **The tenant experiences the 5 days, not the 11 minutes.** Marie's own observation is relevant here: *"if we replied faster we'd get half the emails we get."* A significant share of your inbound volume is chasing.

## 3.4 What surprised us

1. The dead spreadsheet is the second-largest time cost in the process — larger than any decision step.
2. The most legally sensitive rule in the business exists only in one person's memory.
3. The process costs about twice what the business believed.

## 3.5 What the team told us

> *"The spreadsheet. Obviously the spreadsheet."*
> — Property Manager, asked which part she'd most like to stop doing

> *"It'd send a plumber to a roof job. And it wouldn't know about Mrs Bhatt."*
> — Property Manager, asked what would break if this were automated

> **📝 TEACHING NOTE**
> That second quote — eleven words — identified the single largest risk in the project, unprompted, from the person who does the job.
>
> **Put it in the report verbatim.** It is more persuasive than three paragraphs of your own analysis, and it makes the person you observed a co-author rather than a subject. That matters enormously for whether they adopt what you build.

---

# 4. What should become AI — and what shouldn't

## 4.1 How we decided

> **Filter 1 — Fixed rules.** If a step follows a defined rule and must be right every time, it stays as ordinary software. AI gives a slightly different answer each time it runs; using it for a threshold comparison means choosing unreliability for no benefit.
>
> **Filter 2 — Messy judgement.** If someone reads unstructured text and forms an opinion, that's what AI is genuinely for.
>
> **Filter 3 — Cost of being wrong.** If a mistake is expensive, legally dangerous, or slow to surface, the step stays with a person. **This is your decision, not ours.** We've set out the trade-off.

## 4.2 The recommended split

| # | Step | Decision | Why |
|---|---|---|---|
| 1 | Open request | `SOFTWARE` | Mechanical |
| 2 | Work out what's broken | `AI-AUTO` | Classification; errors caught two steps later |
| 3 | Duplicate check | `SOFTWARE` | Deterministic — also removes the inconsistency between staff |
| 4 | Property lookup | `SOFTWARE` | Lookup |
| 5 | Landlord threshold | `SOFTWARE` + hard rule | A number compared to a number. Ashworth rule enforced here. |
| 6 | **Urgency** | `AI-APPROVE` | **Highest legal exposure. Human confirms.** |
| 7 | Trade | `AI-APPROVE` | £95 per wrong callout |
| 8 | Contractor availability | *Deferred* | Trades Diary API unconfirmed |
| 9 | **Spreadsheet** | **`DELETE`** | Serves no purpose |
| 10 | Raise job | `AI-APPROVE` | Drafts, human releases |
| 11 | Reply to tenant | `AI-APPROVE` | Drafts, human sends |
| 12 | Exceptions | `HUMAN` | 14% of cases, too varied, too consequential |

```
Ordinary software  : 4      AI, human approves : 5
AI, fully automatic: 1      Fully human        : 1      Deleted : 1
```

**Only one of twelve steps runs without a human.** We do not recommend more than that in the first quarter.

## 4.3 Rules that always apply

*These run in code, before the AI, and cannot be overridden by it.*

| # | Rule | Source |
|---|---|---|
| 1 | Ashworth property → human + call landlord, always | Discovery |
| 2 | Water mentioned → minimum Urgent | Discovery |
| 3 | Water **and** electrical → Emergency, dual trade | **Found in testing — see §5.3** |
| 4 | Vulnerable + no heat + Nov–Mar → Emergency | Discovery — **prerequisite: the list must exist** |
| 5 | Emergency bypasses landlord approval | Correction from Marie |
| 6 | Nothing auto-sends to a tenant in phase 1 | Trust |

## 4.4 What we are deliberately not changing

| What stays | Why |
|---|---|
| The property manager still sees urgency and trade before anything happens | This is where they check the work. Remove it and they lose the ability to tell whether the system is right — and will start re-checking everything manually. |
| Review happens inside PropMan | Nobody opens a new application |
| Same three urgency labels, same trade names | No new vocabulary |

> The process goes from 12 visible steps to 6, not to 1. **A process that changes too much stops being used**, and we would rather keep a review step we could technically remove.

---

# 5. What it's worth

## 5.1 Saving

| Source | Minutes/case | Annual |
|---|---|---|
| Delete spreadsheet step | 2.00 | £6,388 |
| Software layer (steps 1,3,4,5) | 2.16 | £6,900 |
| AI fault classification (step 2) | 1.87 | £5,974 |
| AI urgency + trade under review (6,7) | 0.94 | £3,003 |
| Draft job + reply (10,11) | 1.27 | £4,057 |
| **Gross total** | **8.24** *(72%)* | **£26,322** |
| **Conservative estimate (÷2)** | | **£13,200** |
| Errors avoided (6% → 3%) | | **£9,500** |
| **Presented total** | | **£22,700** |

> **We have halved the raw staff-time figure deliberately.** We would rather beat this number than defend it.

## 5.2 Cost

| Item | One-off | Annual |
|---|---|---|
| Build (phase 1) | £12,000 | |
| AI usage *(measured over 540 shadow requests, +30% headroom)* | | £220 |
| Hosting | | £180 |
| Maintenance (2 hrs/month) | | £1,440 |
| Internal owner time (1 hr/week) | | £1,064 |
| PropMan API access | | £0 *(included in licence)* |
| **Total** | **£12,000** | **£2,904** |

> **📝 TEACHING NOTE**
> **"Measured over 540 shadow requests"** — not estimated. The shadow run produced a real cost-per-request figure. Never quote an AI running cost from a guess; clients remember the number you gave them.
>
> Note also **internal owner time is costed.** Someone at Northgate has to own this. Leaving it out makes the business case look better and makes you look like you've never done this before.

## 5.3 Net

```
Year 1   : £22,700 value − £14,904 cost  =  +£7,800
Year 2+  : £22,700 value −  £2,904 cost  = +£19,800
Payback  : ~7 months
3-year net: ~£47,400
```

## 5.4 Where the saved hours actually go ⭐

> Saved hours are not money until they convert into something. In this case the conversion is specific and confirmed with the director:
>
> **Volume grew 18% last year and Northgate was preparing to recruit a fourth property manager (~£37,700 fully loaded) to absorb it. This project defers that hire.**
>
> The team also identified what they would do with recovered time: proactively chasing contractors. Roughly half of current complaints arise because nobody chased and the tenant discovered the delay first.

> **📝 TEACHING NOTE**
> **This section is the difference between a soft business case and a hard one.**
>
> A finance director's first objection is always: *"if we save Marie eight hours a week and she still works 37.5 hours and nobody leaves, where is the money?"* If you can't answer that, the whole document is decoration.
>
> Here the answer is a specific, already-budgeted hire that no longer needs to happen. **Ask for it explicitly in discovery** — "were you planning to add headcount here?" It's usually a yes, and it's usually why they called you.

## 5.5 Benefits we haven't priced

- Faster tenant replies, likely reducing chase volume — real but not reliably quantifiable before launch
- Consistency between staff (the duplicate check currently differs by person)
- An audit trail of every triage decision, which does not exist today
- Reduced key-person dependency **once the vulnerable-tenant list is recorded**

---

# 6. What to build first

## Immediate — no cost, no project
1. **Stop the Maintenance Tracker step.** ~£6,400/year, available this week.
2. **Record the vulnerable-tenant list**, with GDPR basis agreed.

## Phase 1 — 6 weeks build · £12,000
**Scope:** Automatically read incoming requests, classify the fault, check duplicates and landlord thresholds, apply the hard rules, and present a proposed urgency and trade for one-click approval inside PropMan.
**Not in scope:** contractor availability, tenant replies, anything auto-sending.
**Success criteria:** **≥95% accuracy and zero critical misses** across the historical test set, and ≥5 minutes saved per request.

## Phase 2 — after 3 months of measured operation
Drafted job records and tenant replies.

## Phase 3 — blocked
Contractor availability, pending Trades Diary vendor response.

## Timeline

| | |
|---|---|
| Build | 6 weeks |
| Testing against historical cases | 2 weeks |
| **Shadow mode — runs alongside the team, changes nothing** | **4 weeks** |
| **Pilot — one property manager, live** | **6 weeks** |
| Full rollout | 2 weeks |
| **Total to full adoption** | **~5 months** |

> **The trust phase is not padding.** The technical work finishes at week 8. The remaining time is the team watching the system be right, repeatedly, before being asked to rely on it. Comparable enterprise deployments report six to eight weeks of building followed by around four months before users genuinely relied on the result. A plan without this phase is a plan that misses its date.

> **📝 TEACHING NOTE**
> Note that **shadow mode is on the timeline as a named phase with a duration.** Most proposals hide it or skip it. Putting it in writing does three things: it sets an honest expectation, it produces a free test set of hundreds of real cases, and it lets the team build trust in parallel with the build rather than after it.

---

# 7. Risks

| Risk | Impact | Mitigation |
|---|---|---|
| **A critical urgency miss** | **Legal / safety** | Human approval on step 6 throughout phase 1; zero-critical acceptance bar; kill switch |
| **Vulnerable-tenant list never gets written** | High | **Hard blocker on rule 4.** Cannot be built until it exists. |
| Team doesn't adopt | High | Checkpoints preserved; shadow mode first; Marie involved from week 1 |
| Another undocumented rule we didn't find | Medium | 4 weeks of shadow-mode comparison against human decisions before go-live |
| Trades Diary can't be integrated | Low | Step 8 stays manual. Does not block phase 1. |
| Running cost above projection | Low | Measured over 540 real requests, 30% headroom |
| Key-person dependency on Marie | **High — exists today** | Independent of this project; recording the rules reduces it |

## 7.1 Data and compliance

| Question | Answer |
|---|---|
| Personal data involved? | **Yes** — names, addresses, phone numbers, occasionally health information |
| Permitted to process via a third-party AI provider? | Verbally yes; **written confirmation and a DPA required before build** |
| Data residency | UK required |
| Vulnerable-tenant list — lawful basis? | **⚠️ Open. Requires advice before recording.** Likely legitimate interests or vital interests, but must be documented. |
| Who approves | Director |

> **These must be resolved before build starts, not during.**

> **📝 TEACHING NOTE**
> **"Verbally yes; written confirmation required."** Never build on a verbal data approval. And note the honest ⚠️ on the lawful basis — flagging that you don't know, and that it needs proper advice, is more professional than guessing. It is also the one item on this page that could stop the project entirely, so it belongs at the front of the queue.

---

# 8. What we'd need from you

| Need | Why | By |
|---|---|---|
| Written confirmation on AI data processing + DPA | Legal prerequisite | Before build |
| The vulnerable-tenant list, recorded | Hard blocker for rule 4 | Before build |
| PropMan API credentials (read-only first) | Integration | Week 1 |
| ~4 hrs of Marie's time across the build | Validation | Weeks 2–8 |
| A named internal owner | So this survives handover | Week 1 |
| Decision on step 6 (approve vs. automatic) | Business risk call | Reviewed at month 3 |

---

# Appendix A — Full process map
*(See `01-worked-process-map.md`)*

# Appendix B — Decision matrix
*(See `02-worked-decision-matrix.md`)*

# Appendix C — Test cases and results
*(See `03-worked-eval-set.md`)*

# Appendix D — Glossary

| Term | Meaning |
|---|---|
| AI agent | A program that uses AI to do things, not just answer questions |
| Hard rule | A fixed check in code, running before the AI, which the AI cannot override |
| Shadow mode | The system runs alongside your team, producing answers that take no effect, so its accuracy can be compared against theirs |
| Human in the loop | A person approves before anything happens |
| Eval | A set of real past cases with known outcomes, used to score accuracy |
| Critical failure | Here: a genuine emergency classified as anything less |
| Kill switch | A single control that stops the system and reverts to the manual process |

---

## Presentation notes *(delete before sending)*

**45 minutes with the director, Marie present.**

| Min | Section |
|---|---|
| 5 | The spreadsheet. £6,400. Stop it this week. |
| 10 | The three undocumented rules — especially the vulnerable-tenant list |
| 10 | What I saw: 11.4 minutes, not 5 |
| 15 | The split, the numbers, the deferred hire |
| 5 | What I need from you |

- **Open with the free win.** It changes the entire tone of the meeting.
- **Have Marie in the room.** She validates the map, and the "Mrs Bhatt" line lands better from her.
- **Do not oversell step 6.** The director already asked about full automation. Hold the line on measured data first — and note it in the sign-off.
- **End with the two no-cost actions**, so they leave with something to do regardless of the decision.
