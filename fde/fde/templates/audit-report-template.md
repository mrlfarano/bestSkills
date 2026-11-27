# TEMPLATE — AI Process Audit Report

*The deliverable. This is what you hand to a client, put in your portfolio, and bring to an interview.*

**Target length: 8–15 pages. Longer isn't better — specific is better.**

**Writing rules:**
- No jargon without explanation. If you write "RAG pipeline" without defining it, you've written it for yourself.
- Every claim gets a number or a source. "This takes a long time" is worthless; "14 minutes per case, 220 times a week" is an argument.
- Quote the people you watched. One real quote beats three of your paragraphs.
- Be honest about what you don't know. "I observed one person; a second session would confirm step 6" builds more trust than false certainty.

---

# AI Process Audit
## [Process name] — [Business name]

| | |
|---|---|
| **Prepared for** | |
| **Prepared by** | |
| **Date** | |
| **Process examined** | |
| **People observed** | |
| **Time on site** | |
| **Cases observed** | |
| **Status** | Draft / Final |

---

# 1. Executive summary

*One page. Assume this is the only page some people read.*

**What we looked at**
>

**What this process costs today**
> £______ per year (£______ labour, £______ errors)

**What we found — three headlines**
1.
2.
3.

**What we recommend**
>

**What it's worth**
> Estimated annual saving of £______ against £______ of running cost. Payback in ______ months.

**What to do first**
>

**Free wins available immediately, with no software**
>

---

# 2. How the process works today

*Written down accurately, probably for the first time. This section has standalone value to the client — for training, for handover, and for when someone leaves.*

## 2.1 Overview

>

## 2.2 Volume and cost

| Measure | Value |
|---|---|
| Cases per week | |
| Cases per year | |
| People doing this | |
| Minutes per case (measured) | |
| Hours per week | |
| Loaded hourly cost | |
| **Annual labour cost** | |
| Error rate | |
| **Annual cost of errors** | |
| **Total annual cost** | |
| Turnaround time | |
| Current backlog | |

## 2.3 Systems involved

| System | Used for | Connectable? |
|---|---|---|
| | | |

## 2.4 The steps

| # | Step | System | Time | Decision made? | Every case? |
|---|---|---|---|---|---|
| 1 | | | | | |
| 2 | | | | | |
| 3 | | | | | |

*(Full detail in Appendix A. Include a flowchart here.)*

## 2.5 The exceptions

*What happens when things go wrong — which is more often than the procedure suggests.*

| Exception | Frequency | Current handling | Cost |
|---|---|---|---|
| | | | |

---

# 3. What we found

## 3.1 Undocumented rules ⭐

*Things your team does that aren't written down anywhere, and that the process depends on. **This is a business risk as much as a finding** — if the person holding this knowledge leaves, it leaves with them.*

**Finding 1: [name]**
> **What it is:**
> **How we found it:**
> **What breaks without it:**
> **Recommendation:** make this an explicit written rule, and encode it as a fixed check in any automated version.

**Finding 2: [name]**
>

## 3.2 Steps with no current justification

*Steps where nobody could explain why they exist. **Some of these can be removed this week, at no cost.***

| Step | What we were told | Assessment | Recommendation |
|---|---|---|---|
| | "That's just how we've always done it" | | Investigate / Remove / Keep |

**Estimated immediate saving from removing these: £______ per year, with no software.**

## 3.3 Bottlenecks and waiting

| Where | Wait | Why | Fixable? |
|---|---|---|---|
| | | | |

**Active work: ____ min. Elapsed time: ____ . Waiting: ____%.**

## 3.4 What surprised us

1.
2.
3.

## 3.5 What the team told us

> *"[direct quote]"* — [role]

> *"[direct quote]"* — [role]

---

# 4. What should become AI — and what shouldn't

## 4.1 How we decided

*Explain the three filters in plain English so the client can follow — and challenge — the reasoning.*

> **Filter 1 — Fixed rules.** If a step follows a defined rule and has to come out right every single time, it stays as ordinary software. AI gives a slightly different answer each time it runs, so putting a model in charge of arithmetic or policy compliance means choosing unreliability for no benefit.
>
> **Filter 2 — Messy judgement.** If someone has to read something unstructured — an email, a document, a photo — and form an opinion about it, that's what AI is genuinely for.
>
> **Filter 3 — Cost of being wrong.** If a mistake is expensive, legally dangerous or irreversible, the step stays with a person even where a model could technically do it. **This is your decision, not ours** — we've set out the trade-off so you can make it.

## 4.2 The recommended split

| # | Step | Decision | Why |
|---|---|---|---|
| 1 | | `SOFTWARE` | |
| 2 | | `AI-AUTO` | |
| 3 | | `AI-APPROVE` | |
| 4 | | `HUMAN` | |

```
Ordinary software      : ____ steps
AI, fully automatic    : ____ steps
AI, human approves     : ____ steps
Fully human            : ____ steps
```

## 4.3 Rules that must always apply

*These sit in front of anything the AI decides, and cannot be overridden by it.*

| # | Rule | Source |
|---|---|---|
| 1 | | Discovery / policy / legal |

## 4.4 What we are deliberately not changing

*Because a process that changes too much stops being used. If your team used to check the work as they went, removing those checkpoints removes their ability to tell whether the answer is right — and they'll go back to the old way.*

| What stays the same | Why |
|---|---|
| | |

---

# 5. What it's worth

## 5.1 Saving

| Step | Min saved | Basis |
|---|---|---|
| | | |

```
Minutes saved per case      : ____   ( ____% )
Cases per year              : ____
Hours saved per year        : ____
Gross annual saving         : £____
CONSERVATIVE ESTIMATE (÷2)  : £____
Errors avoided              : £____
```

*We've halved the raw figure deliberately. We would rather beat this number than defend it.*

## 5.2 Cost to run

| Item | One-off | Annual |
|---|---|---|
| Build | | |
| AI usage | | |
| Software / hosting | | |
| Maintenance | | |
| Internal owner's time | | |

## 5.3 Net

```
Year 1 net       : £____
Year 2 onwards   : £____
Payback          : ____ months
```

## 5.4 Where the saved hours actually go

*Hours saved only become money when they convert into something. Based on our conversations, the realistic conversion here is:*

>

## 5.5 Benefits we haven't put a number on

*Real, but we won't invent precision for them.*

-
-

---

# 6. What to build first

## Phase 1 — [name] · [timeframe] · £[cost]

**Scope:** steps ____
**Why first:** highest volume, lowest risk if wrong
**Deliverable:**
**Success criteria:** ____% accuracy across ____ real historical cases, and ____ minutes saved per case
**We will not** touch steps ____ in this phase

## Phase 2 — [name] · [timeframe] · £[cost]

**Entry condition:** phase 1 has run for ____ weeks at ____% accuracy with ____ adoption

## Phase 3 — later

>

## Timeline — and an important note on it

| | |
|---|---|
| Build | ____ weeks |
| Testing against real cases | ____ weeks |
| **Pilot and trust-building** | **____ weeks** |
| Full rollout | ____ weeks |

> **The trust phase is not padding.** At a major bank, an equivalent build took six to eight weeks technically and a further four months of pilots before the team would actually rely on it. Anything that behaves slightly differently each time has to earn its way in. A plan without this phase is a plan that misses its date.

---

# 7. Risks

| Risk | Likelihood | Impact | How we'd handle it |
|---|---|---|---|
| **People don't adopt it** | | High | Keep checkpoints visible; involve [name] from week one; shadow mode first |
| The model is confidently wrong | | | Explicit "unsure" path; human approval on high-cost steps |
| An undocumented rule we didn't find | | | Shadow mode comparison against human decisions before go-live |
| Volume is lower than estimated | | | Verified against system records where possible |
| Key system can't be connected | | | Confirm access in week one, before build |
| Data / compliance constraints | | | See 7.1 |
| Running cost higher than projected | | | Measured from real cases; 30% headroom included |

## 7.1 Data and compliance

| Question | Answer |
|---|---|
| Does this process involve personal data? | |
| Is it permitted to be processed by a third-party AI provider? | |
| Does it need to stay in a particular country? | |
| Is a Data Processing Agreement required? | |
| Who internally needs to approve this? | |

*If any of these are unresolved, they must be resolved before build starts, not during.*

---

# 8. What we'd need from you

| Need | Why | By when |
|---|---|---|
| Access to [system] | | |
| ~___ historical cases with known outcomes | To build the test set | |
| A named internal owner | So this survives after handover | |
| ___ hours of [person]'s time | For validation | |
| Decision on steps ___ (human vs. automated) | Business risk call | |

---

# Appendix A — Full process map

*(The completed `process-map-template.md`)*

# Appendix B — Decision matrix

*(The completed `ai-vs-human-decision-matrix.md`)*

# Appendix C — Test cases collected

| # | Description | Known outcome |
|---|---|---|

# Appendix D — Questions asked during discovery

*(From `shadowing-interview-script.md`)*

# Appendix E — Glossary

*Every technical term used in this report, in plain English.*

| Term | Meaning |
|---|---|
| AI agent | A program that uses AI to do things, not just answer questions |
| Guardrail | A live check that can block or redirect what the AI does |
| Eval | A set of real past cases with known answers, used to score accuracy |
| Human in the loop | A person approves before anything takes effect |
| MCP | A standard way to connect AI to software you already use |
| Hard rule | A fixed check that runs before the AI and can't be overridden by it |

---

## Presentation notes *(delete before sending)*

**45 minutes, in person or on a call. Don't email it and hope.**

| Minutes | Section |
|---|---|
| 10 | What I saw |
| 10 | What surprised me |
| 15 | What I'd do |
| 10 | Questions |

- **Lead with the free wins** (§3.2). It proves you're not just here to sell software, and it earns you the right to the rest.
- **Bring the person you shadowed into the room** if you can. Their validation of your map beats your presentation of it.
- **End with one ask:** either "can I use this as a case study / be a reference?" or "shall I quote phase one?"
