# TEMPLATE — Process Map

*Copy this file. Fill it in the same day you shadow someone. Send it back to them for correction within 48 hours.*

---

## Header

| | |
|---|---|
| **Business** | |
| **Process name** | |
| **Department / team** | |
| **Person(s) observed** | |
| **Their role** | |
| **How long they've done it** | |
| **Date observed** | |
| **Time observed** | |
| **Number of cases watched** | |
| **Observer** | |
| **Version / status** | v1 — awaiting correction |

---

## 1. The process in one paragraph

*Plain English. What comes in, what goes out, who does it, how often.*

>

---

## 2. Volume and cost baseline

**Capture these now. You cannot get them later.**

| Measure | Value | How I got it |
|---|---|---|
| Cases per day | | |
| Cases per week | | |
| Cases per year | | |
| People doing this job | | |
| Minutes per case (**timed**) | | Stopwatch, n = __ cases |
| Total hours per week across team | | |
| Loaded hourly cost (salary ÷ 1700 × 1.3) | | |
| **Weekly cost of this process** | | |
| **Annual cost of this process** | | |
| Error rate (how often one comes back wrong) | | |
| Cost to fix one error | | |
| **Annual cost of errors** | | |
| Turnaround time (request → done) | | |
| Current backlog | | |
| Is the volume growing? | | |

**Seasonality / spikes:**

>

---

## 3. Systems involved

| System | What it's used for | Can we connect to it? | Notes |
|---|---|---|---|
| | | Yes / No / Unknown | |
| | | | |
| | | | |

**Where does the data live, and is it allowed to leave the building?**

>

**Any personal data involved (names, addresses, health, payment)?**

>

---

## 4. The steps, as they actually happen

*One block per step. Copy the block as many times as needed. Include the steps that seem too small to matter — those are usually the interesting ones.*

---

### Step 1 — [short name]

| Field | |
|---|---|
| **What triggers it** | |
| **System used** | |
| **What they look at** | |
| **What they do** | |
| **What decision is made (if any)** | |
| **What comes out** | |
| **Time taken** | |
| **How often this step happens** | Every case / sometimes (__%) / rarely |
| **What happens if it goes wrong** | |

**"Why is this step here?"** — *their answer, verbatim:*
>

**Answer quality:** ⭐ Real reason / 🚩 Vague / 🚩 Historical / 🚩 "That's just how we do it" / 🚩 Nobody knows

**Notes** *(hesitation, muttering, re-checking, workarounds, personal spreadsheets):*
>

---

### Step 2 — [short name]

*(copy the block above)*

---

## 5. The exceptions

*This section is usually worth more than the step list. Everyone builds the happy path.*

| Exception | How often | What they do | Who decides | Time cost |
|---|---|---|---|---|
| | | | | |
| | | | | |
| | | | | |

**"What's the weirdest case you've ever had?"**
>

**"What do you do when you're not sure?"**
>

**"What comes back to you afterwards because it was wrong?"**
>

---

## 6. Undocumented rules ⭐

*The tribal knowledge. The company-card refund check. These are the highest-value findings in the whole document — anything the person does that isn't written down anywhere.*

| # | The rule, stated explicitly | How I found it | What breaks if it's ignored |
|---|---|---|---|
| 1 | | | |
| 2 | | | |
| 3 | | | |

**"Are there any customers or cases you treat differently?"**
>

**"What would a new person get wrong in their first week?"**
>

---

## 7. Dead steps and suspected workarounds

*Steps where nobody could give a real reason. Some of these can just be deleted — free value, no software required.*

| Step | The non-answer given | My hypothesis | Recommendation |
|---|---|---|---|
| | | | Investigate / Likely removable / Keep |
| | | | |

---

## 8. Waiting and handoffs

*How much of the elapsed time is nobody doing anything?*

| Handoff | From → To | Typical wait | Why the wait exists |
|---|---|---|---|
| | | | |

**Total active time:** ____ minutes
**Total elapsed time:** ____ hours/days
**Percentage of elapsed time that is waiting:** ____%

---

## 9. What surprised me

*Write three. These usually become the most valuable content in the audit.*

1.
2.
3.

---

## 10. Their own view

**"Which part of this do you most wish you didn't have to do?"**
>

**"If you got an extra hour a day back, what would you do with it?"**
>

**"What do you think would break if this was automated?"**
>
*(This one costs nothing and often surfaces the biggest project risk for free. They know where the bodies are.)*

---

## 11. Other people to talk to

| Name | Role | Why | Spoken to? |
|---|---|---|---|
| | | | |

---

## 12. Real examples collected

*These become your test set. Get them before you leave the building.*

| # | Description | Input available? | Known correct outcome? | Anonymised? |
|---|---|---|---|---|
| 1 | | | | |
| 2 | | | | |

**Target: 20–50.** See `../13-evals-and-testing.md`.

---

## 13. Open questions

*Things I didn't get to ask, or answers I need to verify.*

- [ ]
- [ ]
- [ ]

---

## 14. Correction log

*Send this document to the person you observed. Record what they changed. Their corrections are more valuable than your original map.*

| Date | Who | What they corrected | Why it matters |
|---|---|---|---|
| | | | |

**Confirmed accurate by:** ____________ on ____________

---

## Optional — flowchart

*Paste this into any tool that renders Mermaid, or ask an AI to generate it from your step list.*

```mermaid
flowchart TD
    A[Trigger: request arrives] --> B[Step 1: ...]
    B --> C{Decision: ...?}
    C -->|Yes| D[Step 3: ...]
    C -->|No| E[Step 4: ...]
    D --> F[Output: ...]
    E --> F
```

---

**Next:** `ai-vs-human-decision-matrix.md`
