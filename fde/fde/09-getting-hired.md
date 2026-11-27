# 09 — Getting Hired: The Interview Loop, Decoded

*What these companies actually test, and how to prepare for it without a CS degree.*

---

## The headline

FDE interview loops test three things in roughly equal weight:

```
1. TECHNICAL DEPTH        — can you build and connect things?
2. CUSTOMER JUDGEMENT     — do you know what to build and what not to?
3. REASONING OUT LOUD     — can you think through ambiguity in front of someone?
```

And the crucial structural fact: **roughly half of the loop is case studies, stakeholder scenarios and business judgement rather than coding.**

That ratio is unusual, and it is your opening.

---

## The trap almost everyone falls into

> **LeetCode is a trap for this role.**

Interviewers for FDE roles say this explicitly. The loop screens for customer judgement and integration thinking, not competitive-programming recall. Candidates spend three months on algorithm puzzles and then fail the case study — which at Palantir is the round most candidates fail.

**What to prepare instead:**
- Enterprise-flavoured system design: how data gets in, how systems connect, how you test it, how you deploy it safely
- Timed case studies with a friend playing the client
- Talking clearly and continuously while you think

Some coding still appears, and it's usually practical rather than clever: read this messy data, transform it, handle the errors. And **SQL comes up constantly** — it's the most reliably tested technical skill in these loops.

---

## The typical loop

| Round | What it is | What they're really checking |
|---|---|---|
| **1. Recruiter screen** | 30 min, background and motivation | Can you explain the role and why you want it? |
| **2. Technical screen** | Practical coding or SQL, 45–60 min | Can you manipulate data and handle messy input? |
| **3. Technical deep dive** | Something you've built, in detail | Do you actually understand what you built? |
| **4. Case study** ⭐ | A messy, half-specified customer problem | **The one that decides it** |
| **5. Stakeholder / behavioural** | Conflict, ambiguity, pushback | Would we put you in front of a client alone? |
| **6. Values / hiring manager** | Fit, judgement, ownership | |

**Timeline:** frontier labs typically 4–6 weeks; OpenAI's loop is often faster at 3–5 weeks. Startups can be a week.

### Where companies differ

**OpenAI** — leans on scenario-based deployment thinking: given a messy half-specified customer problem, how do you scope it, what do you build first, and how do you know it's working before you scale it. Case studies, customer empathy and business judgement are weighted at roughly half the evaluation.

**Anthropic** (Applied AI Engineer) — heavier weighting on discovery-conversation skill, an explicit safety screen, and a narrower system-design round focused on eval design for Claude deployments rather than general distributed systems.

**Palantir** — leans on data and decomposition. Their decomposition case study is famously the round most candidates fail.

**Startups** — usually a take-home or a live build, plus a conversation about a real customer they have. Often the most honest assessment of whether you can do the job.

---

## The case study round, in detail

This is the round that decides it, so prepare it properly.

### What it looks like
You're given a deliberately underspecified situation. Something like:

> *"A regional insurance company processes about 4,000 claims a month. Each claim comes in as an email with attachments — sometimes PDFs, sometimes photos. A team of twelve reads each one, checks it against policy, and either approves, rejects, or requests more information. They want to use AI. Where do you start?"*

There's no correct answer. They're watching how you think.

### The structure that works

**1. Ask questions before you answer anything. (3–5 minutes)**
This alone puts you ahead of most candidates. Ask:
- "Can I watch someone do this before I design anything?" ← **say this out loud, always**
- What's the volume distribution — are all 4,000 the same shape?
- What does 'wrong' cost? What happens when a claim is wrongly rejected?
- Is there history I can look at? Past claims with known outcomes?
- What systems does this live in today? What can we connect to?
- Who's the person doing this work, and what do they think about this project?
- What's the deadline and what's the budget?

**2. Say what you'd do before building. (2 minutes)**
> "Before I design anything, I'd spend a week sitting with two or three of the twelve people who do this, watching real claims come through, and writing down every step in the order it actually happens — including the steps that aren't in the procedure document. In my experience the thing that kills these projects is an undocumented rule that everyone in the team knows and nobody wrote down."

**3. Decompose the process. (5 minutes)**
Break it into steps out loud. Then apply the three filters explicitly:
- Fixed rules that must be right every time → ordinary software
- Reading messy input and forming a judgement → this is the AI part
- Expensive when wrong → stays human, or human-approves

**4. Give the three-bucket answer. (3 minutes)**
Never say "we'd automate the claims process." Say: *"I'd expect a split — some steps fully automatic, some AI-drafted with human approval, and at least one that stays human. Which steps land where is a business decision about failure cost, not a technical one."*

**5. Talk about failure before they ask. (3 minutes)**
> "The important design question is what happens when the model isn't sure. It'll produce a confident answer either way, so the system needs an explicit 'unclear' path that routes to a person, plus hard rules in front of the model for anything that must always happen."

**6. Say how you'd know it works. (3 minutes)**
> "I'd pull 50 historical claims where we already know the right outcome — including the weird ones and the ones the team got wrong — run the system across all of them, and read every failure individually. A score across 50 real cases is the only thing I'd take to a rollout decision. Testing it a handful of times misses exactly the rare cases that lose you a customer."

**7. Say what it's worth. (2 minutes)**
> "And I'd get baseline numbers before we build — minutes per claim, error rate, cost per error — because after we build, nobody remembers what it used to be. The result has to reduce to money in, cost out, or risk down."

**8. Sequence it. (2 minutes)**
> "Phase one would be the highest-volume, lowest-risk step only. Not the whole process."

### What loses this round
- Jumping straight to a technical architecture
- Proposing to replace their existing systems
- "We'd fine-tune a model on their claims data" as a first move
- Automating everything
- Never mentioning the people who do the work
- Not mentioning testing
- **Going silent while you think** — silence reads as being stuck. Narrate continuously.

### Practise it properly
Run **two to three timed case studies with a partner playing the client.** Use real enterprise problem shapes. Have them be vague and slightly unhelpful, because real clients are. Record yourself and watch how long you go without speaking.

---

## The stakeholder round

They'll give you a human problem. Common ones:

**"The client's VP wants a chatbot. You think the real problem is elsewhere. What do you do?"**
> Don't refuse and don't just comply. "I'd say yes to looking at it, and ask for a week of discovery first — framed as making sure the chatbot gets built on the right foundations. Then I'd come back with what I found. If the data says the chatbot is right, great. If not, I've got evidence rather than an opinion, and the VP gets to change their own mind rather than be corrected."

**"The team who'll use the system doesn't want it. What do you do?"**
> "I'd find out why, because they usually have a real reason. Often it's that they used to check the work as they went and the new version removes their ability to tell whether it's right. The fix is usually to leave the checkpoints in rather than to push harder on adoption. And I'd want one of them involved from week one — the person who knows the process best is also the person who can kill it."

**"You're four weeks in and it's clear the project won't deliver what was promised."**
> "Say it immediately, with a specific recommendation. The worst version of this is discovering it in month six. I'd bring the number — here's what we thought, here's what we now know, here's what I'd do instead and what it's worth."

**"The client asks for something out of scope."**
> "Yes, and — that's phase two. Here's what it would take. I'd document it and price it rather than absorb it, because absorbing scope is how these projects quietly fail."

---

## Your three stories

Prepare these three, in STAR-ish form, and have real numbers in them:

**1. A time you found something nobody had documented.**
Doesn't have to be technical. A process at a previous job. A workaround nobody could explain. This is the single most on-point story for this role.

**2. A time you shipped something rough that worked.**
They're screening against the perfectionist failure mode. Show you're comfortable putting something imperfect in front of a real person.

**3. A time you pushed back or said no.**
Scope creep, an unrealistic timeline, a bad idea from someone senior. Show judgement plus tact.

**Bonus, if you have it:** a time you were wrong and changed your approach because of what a user told you. That's the Palantir demo loop as a personal anecdote and it lands very well.

---

## Your portfolio

**The single strongest thing you can bring is the audit.** A real business, a real process, written down, with a real decision about what to automate and a money number.

Almost nobody applying for these roles has one. It answers "can you do discovery?", "can you make judgement calls?", "can you write?" and "can you talk to a business?" simultaneously.

### Package it
- [ ] The audit document, anonymised if needed (8–15 pages)
- [ ] A working demo of the one step you built, ideally a 3-minute recorded walkthrough
- [ ] Your eval results — "72% → 94% across 40 real cases"
- [ ] One quote from the person who used it
- [ ] A one-page summary for people who won't read the full thing
- [ ] Hosted somewhere linkable: a Notion page, a GitHub repo, a simple site

### Write about it publicly
A blog post titled something like *"I spent a week watching an accounts clerk work. Here's what I'd automate and what I wouldn't."* is a portfolio piece, a networking tool, and an interview answer at the same time. Post it. Tag it. Send it to hiring managers directly.

---

## CV rewriting

**Rewrite around outcomes, not duties.**

| Instead of | Write |
|---|---|
| "Responsible for invoice processing" | "Processed ~200 invoices/week; identified and removed a duplicate-check step that saved 6 hours/month" |
| "Familiar with AI tools" | "Built an agent that classified 40 real support tickets at 94% accuracy, measured against historical outcomes" |
| "Good communicator" | "Ran discovery sessions with 3 departments and produced the process documentation the build was specified from" |

**Lead with your domain.** If you spent six years in insurance, that is not a weakness to explain away — it is the exact thing a Tier 3 startup selling into insurance is missing. Put it in the first line.

**Name the method.** Using the vocabulary — discovery, process mapping, evals, human-in-the-loop, adoption — signals you know how this work is done.

---

## Applying

- **Apply to 20+, not 3.** This is a numbers game with a very high variance.
- **Target Tier 3 startups first.** See `08-job-market-and-money.md`. They care about capability over credentials.
- **Reach the hiring manager directly.** These teams are small and often led by someone visible. A short, specific message with your audit attached beats a cold application.
- **Reference their actual customers.** "I saw you work with logistics companies — I did an audit of a freight forwarder's booking process, here's what I found" is a different message from "I'm interested in your role."
- **Don't apologise for not being an engineer.** Say what you are: someone who can go into a business, find the real process, and decide what AI should do with it. That's the scarce half.

---

## Questions to ask them

Asking these signals you understand the job:

1. "How much time do your engineers spend on site with customers?"
2. "How do you decide which customer problems to take on?"
3. "How long between the technical build finishing and people actually relying on it?" *(the answer tells you whether they understand trust)*
4. "How do you evaluate whether a deployment worked?"
5. "What happens when a customer wants something you think is the wrong thing to build?"
6. "How does what you learn in the field get back into the product?"
7. "What's the travel really like?"
8. "What's the most common reason a deployment here doesn't succeed?"

Question 8 is the best one. The answer tells you whether they've learned anything.

---

## Two-week interview prep plan

| Days | Do |
|---|---|
| 1–2 | Re-read `02-the-five-step-method.md` until you can recite the three filters cold |
| 3–4 | SQL practice — SELECT, JOIN, GROUP BY, window functions. Two hours a day. |
| 5–6 | Write your three stories with real numbers |
| 7–8 | Two timed case studies with a friend. Record. Watch back. |
| 9–10 | Package the portfolio; write the one-page summary |
| 11–12 | Two more case studies, different industries |
| 13 | Research the specific company: customers, product, who leads the team |
| 14 | Prepare your questions; rest |

---

**Next:** `10-freelance-path.md` if you'd rather sell this than be hired.
