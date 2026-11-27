# 06 — The Audit Playbook: Run Your First One This Week

*The audit is the deliverable. It's what businesses pay for, what you show in interviews, and what everything in this pack builds toward.*

---

## What an audit is

An **AI audit** (or process audit, or opportunity assessment) is a written document that says:

1. Here is how one real process in your business actually works, step by step
2. Here is which steps should become AI, which should stay ordinary software, which stay human — and why
3. Here is what it would take to build
4. Here is what it's worth to you in money

That's it. No code required to produce it.

**Why it matters:** the firms doing this work professionally start every single engagement with an audit before anything gets built, and they'll tell you the discovery phase is the biggest bottleneck in the whole job. It's the part they charge for first — and it's the part you can go and do this week, for free, for somebody you already know.

---

## The shape of a first audit

```
DAY 0    Get access                      30 min of asking
DAY 1    Pre-work                        2 hours
DAY 2    The shadowing session           1–3 hours on site
DAY 2    Same-day write-up               2 hours
DAY 3    Verification                    30 min with the person
DAY 4    Analysis & decisions            3 hours
DAY 5    Numbers                         2 hours
DAY 6-7  Write the document              4 hours
DAY 8    Present it                      45 min
```

**Total: roughly 15 hours of work spread over a week.** A professional version of this runs four to six weeks and costs a mid-market company somewhere between $8,000 and $35,000. Yours is smaller and free. It's still real.

---

## Day 0 — Get access

### Who to ask
The smallest business you can physically walk into. Where you work. Where a friend works. A family business. Somewhere local: an accountancy practice, a recruitment agency, a letting agent, a clinic, a garage, a small e-commerce operation, a law firm's admin team.

**Small is better than big for your first one.** Fewer stakeholders, less politics, faster access, and the owner is often the person who feels the pain.

### What to ask for
**One hour.** Not a project. Not a sale. One hour sitting next to whoever does the most repetitive job in the place, while they're actually doing it.

Say it exactly like that. It's a small, specific, low-risk ask, and it's true.

Scripts in `templates/first-client-outreach-scripts.md`.

### What to promise
- You'll write up what you find and give it to them, free
- You won't disrupt anything
- You'll keep whatever you see confidential (mean it, and sign something if they want)
- One hour means one hour

### Expect
Ask ten businesses. Two or three will say yes. That is a normal and good conversion rate. Don't take the sevens personally.

---

## Day 1 — Pre-work (2 hours)

- [ ] **Learn the industry vocabulary.** Spend an hour reading about how this kind of business works. Nothing loses a room faster than not knowing what the words mean.
- [ ] **Look at their public face.** Website, reviews, job postings. Job postings are especially useful — they tell you what work the business has too much of.
- [ ] **Write your hypothesis.** One paragraph: what you *think* the repetitive high-volume job is. You'll probably be wrong. Writing it down first makes you notice when you're wrong.
- [ ] **Print `templates/shadowing-interview-script.md`.** On paper. Looking at a laptop the whole time changes how people behave.
- [ ] **Prepare your confidentiality line** and, if useful, a one-page NDA.
- [ ] **Decide how you'll record.** Notebook definitely. Screen recording only with explicit permission, and drop it immediately if there's hesitation.

---

## Day 2 — The session

Full detail in `07-shadowing-and-interview-guide.md`. The compressed version:

### First 5 minutes — set expectations
> "I'm not here to assess you or your job. I'm here to understand how the work actually gets done, because the way things are written down is never the way they really work. If I ask an obvious question it's because I'm the one who doesn't know anything here. Please just work exactly as you normally would and let me be annoying occasionally."

Say something like this. It defuses the "am I being replaced?" fear, which is present in the room whether or not anyone says it.

### Next 30 minutes — watch, don't talk
Write down every step. Include the ones that seem too small to matter. Note what they open, what they copy, what they check, what they wait for.

**Time things.** Actually time them. Don't ask how long it takes — people are terrible at estimating their own task durations, universally and in both directions.

### Next 45 minutes — ask why
Go through your list step by step: *"Why is this step here?"*

Mark every answer that is vague, historical, or "that's just how we do it." Those are your findings.

Then the exception questions — these produce more value than anything else:
- "What happens when this goes wrong?"
- "What's the weirdest case you've had?"
- "What's the one that takes forever?"
- "What do you have to check manually?"
- "What would you do if you had an extra hour a day?"
- "Is there anything you do that isn't in any process document?"

### Last 10 minutes — get the volumes and the artefacts
- How many times a day/week?
- How many people do this job?
- Can you show me five real recent examples? *(These become your test set. Ask before you leave — asking later is much harder.)*
- Who else touches this process?

### The trap to avoid
**Do not start solutioning in the room.** The moment you say "you could automate that," they stop showing you how it works and start participating in your idea. Stay in observation mode. Say "interesting" and write it down.

---

## Day 2 (same day) — Write it up

**Do this the same day. Not tomorrow.** Detail evaporates in hours.

Fill in `templates/process-map-template.md` completely:
- Every step in real order
- Time per step
- Volume per day/week
- What system each step uses
- What decision is being made
- What happens when it goes wrong
- The "why is this here?" answer for each step, flagged where it was weak

Also write, separately: **three things that surprised you.** These are usually the most valuable content in the whole audit.

---

## Day 3 — Verification (30 minutes)

**Send the map back and ask them to correct it.**

This is the Palantir demo loop and it's non-optional. Show something rough, get told what's wrong, write it all down.

Their corrections will be the most valuable part of the document. People who cannot describe their process from scratch can correct a description of it with total precision.

Ask specifically: *"Is there anything I've got in the wrong order, or anything missing?"*

If you can, show it to a **second** person who does the same job. Where two people describe the same job differently, you've found either an undocumented rule or an inconsistency that's costing the business money.

---

## Day 4 — Analysis and decisions (3 hours)

### 4.1 Find the dead steps
Every step where nobody could give a real reason. Some of these can just be deleted. **Free value, delivered before you've built anything.** Lead with these.

### 4.2 Find the undocumented rules
The company-card check. The thing they do that isn't written anywhere but is load-bearing.

For each: write it out as an explicit rule. These become hard rules in front of any model — not hints in a prompt.

### 4.3 Run the three filters
Fill in `templates/ai-vs-human-decision-matrix.md`. For every step:

| Filter | Question | If yes |
|---|---|---|
| 1 | Fixed rule, must be right every time? | Ordinary software. No AI. |
| 2 | Reading something messy and making a judgement? | This is what AI is for. |
| 3 | Expensive/dangerous/irreversible when wrong? | Stays human, or human-approves. |

Write one sentence of justification per step. If you can't justify it, you haven't decided it.

### 4.4 Produce the three buckets
```
Fully automatic     — AI runs, nobody looks
AI + human approval — AI drafts, person signs off before anything happens
Fully human         — the model doesn't touch it
```

**Expect a mix.** All-or-nothing means you haven't done the analysis. When unsure about a step, put it in the middle bucket — that's the safest and most underrated place to be.

### 4.5 Check the change-size rule
Look at your proposed design and ask: **would the person I watched still be able to tell whether it worked?**

If you've collapsed eleven steps into one, you've built something they'll abandon. Keep the checkpoints where they can see them. Different enough to get the return, not so different that people can't tell whether it worked.

### 4.6 Sequence it
Rank what to build first by: **volume × time saved ÷ risk if wrong.** Highest first. Your phase one should be one or two steps, not the whole process.

---

## Day 5 — Numbers (2 hours)

Fill in `templates/roi-calculator-template.md`.

### The before picture
```
Minutes per case (measured, not asked)     : ____
Cases per week                             : ____
People doing this                          : ____
Hours per week total                       : ____
Loaded hourly cost (salary ÷ 1700 × 1.3)   : ____
Weekly cost of the process today           : ____
Annual cost of the process today           : ____
Error rate today                           : ____
Cost of one error                          : ____
Annual cost of errors                      : ____
```

### The after picture
For each step you'd automate: how many minutes come off, and what's the realistic capture rate? **Assume you don't get 100% of a step, ever.** Automatic steps: 80–90% of the time. Human-approval steps: 50–70% — reviewing still takes time.

### Both sides of the ledger
```
COST TO RUN (annual)              VALUE CREATED (annual)
AI usage        : ____            Hours saved × loaded cost  : ____
Software        : ____            Errors avoided × cost      : ____
Build (one-off) : ____            Revenue enabled            : ____
Maintenance     : ____            Risk reduced               : ____
```

Remember the $2,000-a-day agent that turned out to be saving more than $2,000 a day. **Never present a cost without the matching benefit.**

### Halve it
Take your savings estimate and halve it before you present it. Then beat the halved number. Your credibility on everything after this depends on the first number being real.

---

## Days 6–7 — Write the document (4 hours)

Use `templates/audit-report-template.md`. The structure:

1. **Executive summary — one page.** What you looked at, what you found, what it's worth, what you'd do first. Assume this is the only page some people read.
2. **The process as it actually works today.** Step by step, with times and volumes. Include a diagram.
3. **What we found.** Dead steps. Undocumented rules. Bottlenecks. The three surprises.
4. **What should become AI, and what shouldn't.** The three buckets with justification per step.
5. **What it's worth.** The numbers, both sides, conservative.
6. **What to build first.** A phased plan. Phase one is small.
7. **The risks.** What could go wrong, including the change-management risk that people don't adopt it.
8. **Appendix.** Full process map, the example cases, the questions you asked.

### Writing notes
- **8–15 pages.** Longer isn't better; specific is better.
- **Quote the people you watched.** One real quote beats three of your paragraphs.
- **No jargon.** If you write "RAG pipeline" without explaining it, you've written it for yourself.
- **Every claim has a number or a source.** "This takes a long time" is worthless. "This takes 14 minutes per case, 60 times a week" is an argument.
- **Be honest about what you don't know.** "I only observed one person; a second observation would confirm whether step 6 is consistent" builds more trust than false certainty.

---

## Day 8 — Present it (45 minutes)

Walk them through it in person or on a call. Don't email it and hope.

**Structure:** what I saw (10 min) → what surprised me (10 min) → what I'd do (15 min) → questions (10 min).

**Lead with the free wins** — the dead steps they can delete this week without spending anything. It proves you're not just here to sell them software, and it earns you the right to the rest.

**Bring the person you shadowed into the room** if you can. Their validation of your map is worth more than your presentation of it.

### End with one of two asks
- **If you want the job:** "Would you be willing to be a reference / let me use this as a case study?"
- **If you want the work:** "The first phase would be [one small thing]. Would you like me to quote it?"

---

## What to do with the finished audit

**Applying for jobs?** This is your portfolio. Link it. Reference it in your cover letter. Bring it to the interview. Most candidates for these roles have never watched a real person do a real job — you will be immediately distinguishable.

**Selling?** This is your proof. The next business's first question is "have you done this before?" and now the answer is yes, with a document.

**Neither yet?** Do a second one, in a different industry. Two audits in two industries is when you start being able to see patterns, which is when you become genuinely useful.

---

## The three-audit rule

Do three audits before you charge real money.

- **Audit 1** teaches you that people can't describe their own work.
- **Audit 2** teaches you what to ask that you didn't ask the first time.
- **Audit 3** is the first one that's actually good.

Do them free, do them for people you know, and treat the case studies as the payment.

---

**Next:** `07-shadowing-and-interview-guide.md` for exactly what to say in the room.
