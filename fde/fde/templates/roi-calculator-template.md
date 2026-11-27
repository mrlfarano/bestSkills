# TEMPLATE — ROI Calculator

*Fill the baseline in **before** you build. After you build, nobody remembers what it used to be.*

---

## Part 1 — The baseline (capture during shadowing)

### Volume

| Measure | Value |
|---|---|
| Cases per day | |
| Cases per week | |
| Working weeks per year | 48 |
| **Cases per year** | |
| Number of people doing this | |
| Is volume growing? By how much? | |

### Time — **measure with a stopwatch, do not ask**

| Measure | Value |
|---|---|
| Minutes per case (measured) | |
| Number of cases timed | |
| Range (fastest – slowest) | |
| **Hours per week across the team** | |
| **Hours per year** | |

### Cost of a person

```
Annual salary                        £ ________
÷ 1,700 working hours              = £ ________ /hour
× 1.3 (loaded: taxes, benefits,
       software, space, management) = £ ________ /hour  ← use this number
```

**Never use raw salary.** Loaded cost is 1.25–1.4× base.

### Cost of the process today

```
Hours per year          ________
× loaded hourly cost  £ ________
────────────────────────────────
ANNUAL LABOUR COST    £ ________
```

### Errors

| Measure | Value |
|---|---|
| Error rate (how often one comes back wrong) | ____% |
| Errors per year | |
| Time to fix one error | ____ min |
| Direct cost of one error (rework + consequence) | £ ____ |
| Does an error ever cost a customer? How often? | |
| **Annual cost of errors** | £ ____ |

### Other current costs

| Item | Annual |
|---|---|
| Overtime attributable to this process | £ |
| Outsourced/contractor work on this process | £ |
| Software used only for this process | £ |
| **Total** | £ |

### Speed and backlog

| Measure | Value |
|---|---|
| Turnaround time (request → done) | |
| Of which is active work | |
| Of which is waiting | |
| Current backlog | |
| Is the backlog growing? | |
| Does slowness cost anything? *(lost deals, penalties, complaints)* | |

---

## **TOTAL ANNUAL COST OF THIS PROCESS TODAY**

```
Labour                £ ________
Errors                £ ________
Other                 £ ________
──────────────────────────────────
TOTAL                 £ ________
```

*This number alone, shown to an owner who has never seen it, is often the most valuable thing in the audit — before AI is mentioned.*

---

## Part 2 — The projected saving

### Per step

| # | Step | Min | Bucket | Capture rate | Min saved |
|---|---|---|---|---|---|
| 1 | | | | | |
| 2 | | | | | |
| 3 | | | | | |
| 4 | | | | | |
| 5 | | | | | |
| 6 | | | | | |
| 7 | | | | | |
| 8 | | | | | |
| | **Total** | | | | |

**Realistic capture rates — you never get 100% of a step:**

| Bucket | Capture |
|---|---|
| `SOFTWARE` (deterministic) | 90–95% |
| `AI-AUTO` | 80–90% |
| `AI-APPROVE` | 50–70% *(reviewing still takes time)* |
| `HUMAN` | 0% |

### The calculation

```
Minutes saved per case      ________  ( ____% of ________ )
× cases per year            ________
÷ 60                      = ________ hours saved per year
× loaded hourly cost      £ ________
──────────────────────────────────────
GROSS ANNUAL SAVING       £ ________

÷ 2 (be conservative)     £ ________  ← PRESENT THIS NUMBER
```

**Halve it, present the halved number, then beat it.**
A number you beat is worth ten times a number you missed. Your credibility on every future project depends on the first one being real.

### Errors avoided

```
Expected new error rate     ____%
Errors avoided per year     ________
× cost per error          £ ________
────────────────────────────────────
ANNUAL ERROR SAVING       £ ________
```

---

## Part 3 — The cost to run

### One-off

| Item | £ |
|---|---|
| Build (your time or fee) | |
| Integration and setup | |
| Testing and eval build | |
| Training and rollout | |
| **Total one-off** | |

### Recurring (annual)

| Item | £ | How I estimated it |
|---|---|---|
| AI / API usage | | **Ran ___ real cases, measured actual cost/case × annual volume + 30% headroom** |
| Software licences | | |
| Hosting | | |
| Maintenance (___ hrs/month × £___) | | |
| **Internal owner's time** | | *(people always forget this)* |
| **Total recurring** | | |

**AI cost sanity check:** a workflow running 5,000 times a month with multi-step reasoning commonly lands in the **$200–$1,500/month** range. **Never quote from a guess — run real cases and measure.**

**Levers if it's too expensive:** small cheap model for the easy 80% and a big model only for hard cases · cache repeated context · send the relevant paragraph not the whole document · batch overnight work.

---

## Part 4 — Both sides on one page

```
┌──────────────────────────────────┬──────────────────────────────────┐
│ ANNUAL COST                      │ ANNUAL VALUE                     │
├──────────────────────────────────┼──────────────────────────────────┤
│ AI usage            £ ________   │ Hours saved (halved) £ ________  │
│ Software            £ ________   │ Errors avoided       £ ________  │
│ Hosting             £ ________   │ Revenue enabled      £ ________  │
│ Maintenance         £ ________   │ Risk reduced         (note)      │
│ Internal owner      £ ________   │ Faster turnaround    (note)      │
│                                  │                                  │
│ Build (one-off)     £ ________   │                                  │
├──────────────────────────────────┼──────────────────────────────────┤
│ YEAR 1              £ ________   │ YEAR 1               £ ________  │
│ YEAR 2 ONWARDS      £ ________   │ YEAR 2 ONWARDS       £ ________  │
└──────────────────────────────────┴──────────────────────────────────┘

Payback period          : ________ months
Year 1 net              : £ ________
Year 2 onwards net      : £ ________
3-year net              : £ ________
```

**Name the soft benefits in a sentence. Do not invent a number for them.**
Fabricated precision destroys credibility faster than an honest gap.

**Soft benefits:**
>

---

## Part 5 — The honest question a CFO will ask

> **"If you save someone 8 hours a week and they still work 40 hours and nobody leaves, the P&L hasn't moved. So what actually changes?"**

**Get ahead of this.** Hours saved become real money only when they convert into one of:

- [ ] **Headcount not hired** as volume grows — *we were about to hire a second ___; now we won't need to* ← easiest and most common
- [ ] **Backlog cleared** that was costing revenue
- [ ] **Person redeployed** onto revenue-generating work — *specifically onto: ____________*
- [ ] **Overtime or contractors removed**
- [ ] **A role not backfilled** when someone leaves

**Which one applies here, and who confirmed it?**
>

*Getting this answer turns a soft number into a hard one — and it's usually available, because avoiding that next hire is often why they called you.*

---

## Part 6 — Post-launch tracking

*Same format, every month.*

| Metric | Baseline | M1 | M3 | M6 | Δ |
|---|---|---|---|---|---|
| Cases processed | | | | | |
| Minutes per case | | | | | |
| Hours/week on this | | | | | |
| Error rate | | | | | |
| Turnaround time | | | | | |
| Backlog | | | | | |
| **Cost of process /week** | | | | | |
| Cost to run /week | | | | | |
| **Net weekly benefit** | | | | | |
| **Adoption %** ⭐ | | | | | |
| **Human override rate** ⭐ | | | | | |

**Adoption is the metric that matters most.** The bank's headline result was 98% adoption, not a technical benchmark.

---

## Part 7 — The one-sentence result

*Write this at the start of the project with blanks in it. Then spend the project filling them in. If you can't write the sentence at the start, you don't yet know what you're building.*

> "Cut ________ from ____ minutes to ____ minutes across ________ cases a year, saving ________ hours — which meant ________________. Net £________/year against £________ of running cost."

**Must reduce to one of:** money in · cost out · risk down. **Nothing else counts.**
