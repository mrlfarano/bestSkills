# 14 — Putting a Number On It

*If you can't say what it was worth, it wasn't worth anything.*

---

## The rule

Every result must reduce to one of three sentences:

> **It brought money in.**
> **It took a cost out.**
> **It made a risk smaller.**

Nothing else counts. "It's really impressive" is not a result. "The team loves it" is a leading indicator, not a result. "We're now AI-enabled" is not anything at all.

MIT's measure of failure across 300 deployments was **no measurable P&L impact.** Not "the model was bad." Not "adoption was low." **No number.** That's what 95% of projects couldn't produce.

---

## The mistake almost everyone makes

**The cost side is easy and the value side is work.**

The cost arrives on an invoice every month. It's precise, visible, and lands in the inbox of someone whose job is to reduce costs. The value is diffuse, uncounted, and requires someone to go and measure it.

So **the cost side wins the argument by default** unless you do the work.

### The story that makes this concrete

A Cursor customer complained that an agent was costing him **$2,000 a day.**

They asked what the agent was actually doing. It was picking which engineer to send out to fix broken equipment.

So they asked what it cost him to send the **wrong** engineer out.

More than $2,000 a day. **He agreed immediately** — because all he'd ever looked at was what the agent cost him. He had never once looked at what it saved him.

**Never present a cost without the matching benefit.**

---

## Step 1 — Get the baseline, before you build

**This is the part with a deadline.** After you build, nobody remembers what it used to be like, and the memory drifts toward "it was fine, actually."

Capture during the shadowing session:

| Measure | How to get it |
|---|---|
| **Minutes per case** | **Time it with a stopwatch.** Do not ask. People misestimate their own task times badly, in both directions. |
| **Cases per day / week** | Ask, then verify against the system's actual records if you can |
| **Number of people doing it** | Ask |
| **Error rate** | "How often does one come back wrong?" Then check the ticket system. |
| **Cost of one error** | "What happens when one goes wrong? Who fixes it, how long does it take, does it ever cost you a customer?" |
| **Turnaround time** | How long from request to resolution, including waiting? |
| **Backlog** | Is there a queue? How big? Is it growing? |
| **Loaded hourly cost** | Salary ÷ ~1,700 working hours × ~1.3 for overheads |

### About loaded cost
Never use raw salary. The true cost of an employee includes employer taxes, benefits, software licences, space, equipment and management time. **1.25–1.4× base salary** is the normal multiplier.

```
£35,000 salary ÷ 1,700 hours = £20.59/hour
× 1.3 loaded                 = £26.77/hour
```

Use that number.

---

## Step 2 — Calculate the current cost

```
Minutes per case              : 14
Cases per week                : 220
Weekly minutes                : 3,080
Weekly hours                  : 51.3
Loaded hourly cost            : £26.77
─────────────────────────────────────
WEEKLY COST OF THIS PROCESS   : £1,374
ANNUAL COST (×48 weeks)       : £65,940
```

Then errors:
```
Error rate                    : 4%
Errors per year (220×48×0.04) : 422
Cost to fix one               : £45
─────────────────────────────────────
ANNUAL COST OF ERRORS         : £18,990
```

**Total annual cost of this process today: ~£85,000.**

That number alone, presented to an owner who has never seen it, is often the most valuable thing in the audit — before AI is mentioned.

---

## Step 3 — Estimate the saving, conservatively

For each step you'd automate, work out the minutes removed. Then apply a **capture rate**, because you never get 100% of a step.

| Bucket | Realistic capture |
|---|---|
| Fully automatic | 80–90% of that step's time |
| AI drafts, human approves | 50–70% — reviewing still takes time |
| Fully human | 0% |

Worked example on that 14-minute process:

| Step | Minutes | Bucket | Capture | Saved |
|---|---|---|---|---|
| 1. Read and categorise | 3 | Automatic | 85% | 2.6 |
| 2. Look up customer record | 2 | Automatic (software) | 90% | 1.8 |
| 3. Check against policy | 4 | AI + approval | 60% | 2.4 |
| 4. Draft the response | 3 | AI + approval | 65% | 2.0 |
| 5. Decide edge cases | 2 | Human | 0% | 0 |
| **Total** | **14** | | | **8.8** |

```
Minutes saved per case        : 8.8  (63%)
Cases per year (220 × 48)     : 10,560
Hours saved per year          : 1,549
× loaded cost £26.77          : £41,467
```

### Then halve it

**Halve your estimate before you present it. Then beat the halved number.**

Present **£20,000** and deliver £41,000, and you'll be trusted on every project after. Present £41,000 and deliver £28,000, and you'll spend the rest of the engagement defending yourself.

Your credibility on the second project depends entirely on the first number being real.

---

## Step 4 — The cost side, honestly

```
ONE-OFF
  Build cost (your time or fees)      : £____
  Integration / setup                 : £____

RECURRING (annual)
  AI / API usage                      : £____   ← estimate from real runs
  Software licences                   : £____
  Hosting                             : £____
  Maintenance (hours/month × rate)    : £____
  Internal owner's time               : £____   ← people forget this
```

### Estimating AI usage properly
**Don't guess.** Run 20 real cases through the system, read the actual token usage, work out the cost per case, multiply by annual volume, then add 30% headroom.

For scale: a workflow running 5,000 times a month with multi-step reasoning commonly lands in the **$200–$1,500/month** range.

**Levers if it's too expensive:** a small cheap model for the easy 80% and a big one only for hard cases; cache repeated context; send the relevant paragraph rather than the whole document; batch overnight work.

**Never absorb this cost silently as a freelancer.** It scales with their volume, not your fee.

---

## Step 5 — Put both sides on one page

```
┌─────────────────────────────────┬─────────────────────────────────┐
│ ANNUAL COST                     │ ANNUAL VALUE                    │
├─────────────────────────────────┼─────────────────────────────────┤
│ AI usage              £4,200    │ Hours saved (halved)   £20,700  │
│ Software              £1,200    │ Errors avoided          £9,500  │
│ Maintenance           £3,600    │ Faster turnaround       (note)  │
│ Internal owner time   £2,400    │ Reduced key-person risk (note)  │
│                                 │                                 │
│ Build (one-off)      £12,000    │                                 │
├─────────────────────────────────┼─────────────────────────────────┤
│ YEAR 1 TOTAL         £23,400    │ YEAR 1 TOTAL           £30,200  │
│ YEAR 2 ONWARDS       £11,400    │ YEAR 2 ONWARDS         £30,200  │
└─────────────────────────────────┴─────────────────────────────────┘

Payback period: ~9 months
Year 2 net benefit: ~£18,800
```

The "(note)" entries are real value you can't put a clean number on. **Name them anyway**, in a sentence, without inventing a figure. Fabricated precision destroys credibility faster than an honest gap.

---

## The three kinds of value, in more detail

### Money in
- Faster response times winning deals that were being lost to slow replies
- More capacity to serve customers without more headcount
- Customers retained who would otherwise have left *(the refund story is a retention story)*
- Sales or applications processed that were previously dropped

### Cost out
- Hours saved × loaded cost *(the main one)*
- Headcount not hired to handle growth *(often the biggest and easiest to agree)*
- Outsourced work brought back in-house
- Errors avoided × cost per error
- Overtime removed

### Risk down
Harder to quantify, often the thing an executive cares most about:
- Compliance breaches avoided *(what's the fine?)*
- Deadlines missed *(what's the penalty?)*
- **Key-person risk** — "if this person leaves, we lose the process." Ask what a three-month gap would cost.
- Audit trail where there wasn't one
- Consistency — the same decision made the same way each time

For risk, if you can't get a number, get a **scenario**: "This happened twice last year and cost roughly £X each time."

---

## Measuring after it's live

Report monthly. Same format every month.

| Metric | Before | Now | Δ |
|---|---|---|---|
| Cases processed | 220/wk | 240/wk | +9% |
| Minutes per case | 14 | 5.4 | −61% |
| Hours per week on this | 51.3 | 21.6 | −29.7 |
| Error rate | 4% | 1.8% | −55% |
| Turnaround time | 2.3 days | 4 hours | −93% |
| Backlog | 180 | 20 | −89% |
| **Cost of process/week** | **£1,374** | **£578** | **−£796** |
| Cost to run/week | £0 | £91 | +£91 |
| **Net weekly benefit** | | | **£705** |

**Two more you must track:**
- **Adoption** — what percentage of eligible cases actually go through it? *(The bank's headline number was 98% adoption, not a technical benchmark.)*
- **Human override rate** — how often does a person change what it decided? If this is rising, either it's getting worse or trust is falling. Both matter.

---

## Common mistakes

| Mistake | Fix |
|---|---|
| No baseline | Measure before you build. There's no second chance. |
| Asking how long instead of timing it | Stopwatch. People misestimate badly. |
| Using salary, not loaded cost | × 1.3 |
| Assuming 100% capture | 80–90% automatic, 50–70% human-approved |
| Ignoring maintenance | It's continuous. Price it. |
| Ignoring the internal owner's time | Somebody has to own this. That's a cost. |
| Cost without benefit | The $2,000/day agent |
| Inventing precision for soft benefits | Name them, don't fake a number |
| Presenting the optimistic number | Halve it and beat it |
| Counting hours saved as cash | See below ⬇ |

### The honest one: hours saved aren't automatically money

If you save someone 8 hours a week and they still work 40 hours and nobody is let go, **the P&L has not moved.** A CFO will notice this immediately, so get ahead of it.

Hours saved become real money when they convert into one of:
- **Headcount not hired** as volume grows *(easiest and most common)*
- **Backlog cleared** that was costing revenue
- **The person redeployed** onto revenue-generating work
- **Overtime or contractors removed**
- **A role not backfilled** when someone leaves

**Ask the client which one applies, and write it in the report.** Getting the answer "we won't need to hire the second person we were about to hire" turns a soft number into a hard one — and it's usually true, because that's why they called you.

---

## The one-sentence result

Every project should end with a sentence like one of these:

> "Cut invoice processing from 14 minutes to 5.4 minutes across 10,500 invoices a year, saving 1,549 hours — which meant the second AP hire we'd budgeted for wasn't needed. Net £30,000/year against £11,400 of running cost."

> "Reduced misrouted engineer dispatches by 60%, avoiding roughly £2,400/day in wasted call-outs, against £190/day to run."

> "Brought the compliance check from a sample of 10% to 100% of cases, closing an audit finding that carried a £50,000 exposure."

**Write that sentence at the start of the project, with blanks in it.** Then spend the project filling in the blanks. If you can't write the sentence at the start, you don't yet know what you're building.

---

**Next:** `15-resources-and-sources.md`, or go to `templates/` and start.
