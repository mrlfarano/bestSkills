# 11 — Case Studies: What Actually Happened

*Nine real stories. For each: what happened, why it matters, and what to steal.*

---

## 1. The refund agent that lost long-term customers

**What happened.** A company put an AI agent on its refund requests. On paper it worked perfectly — it read each request, checked it against the written refund policy, and turned down the ones that didn't qualify.

A few weeks in, the company started losing customers it had had for years. Nobody could work out why, because every refund the agent turned down was one the policy said to turn down.

An FDE went and sat with the person who used to do that job. It turned out she had a step of her own that wasn't documented anywhere: she checked **how the order had been paid for.** Anything on a company card, she approved without reading further — because those come from businesses that buy every month, and arguing over one refund costs you the whole account.

The policy said nothing about this. She'd worked it out herself years ago.

**The fix.** That check became a fixed rule in the workflow, placed ahead of anything the model decided.

**Why it matters.** The AI was working correctly the entire time. The failure wasn't technical at all — it was that the written policy and the actual policy were different documents, and only one of them was written down.

**Steal this:** Ask directly, "Are there any customers or cases you treat differently?" Then turn the answer into a hard rule that sits *in front of* the model, not a suggestion inside a prompt.

---

## 2. Palantir and the spies: the origin

**What happened.** Palantir's first product was software for intelligence agencies. Bob McGrew, an early executive, describes the core problem: **you cannot ask a spy what they do.** Their work is classified. They will never tell you.

That broke the standard way software is built — ask the customer what they need, then build it. So Palantir built a rough demo and showed it to the people who'd actually use it. They were told it was terrible and had nothing to do with their real work. The team asked *how it should be different*, wrote down every single thing they were told, went away, built exactly that, and came back.

**Why it matters.** That loop is still the method twenty years later, in every industry, because it's the only approach that survives the fact that people cannot describe their own work.

**Steal this:** Never start with a requirements document. Start with something rough and let people tell you what's wrong with it. And when they do — **write down every single thing**, not just the parts that fit your idea.

---

## 3. The engineer who double-clicked her files

**What happened.** Palantir was migrating to a new file format. The move was stuck, because one engineer kept insisting the new format was worse. Nobody could work out why. **This blocked the migration for a year.**

Eventually someone actually watched her work. She verified her data by **double-clicking the files open** — and the new format had nothing you could double-click.

The team built her a tool that night that let her open the new files the same way. **She approved the migration two days later.**

**Why it matters.** A year of organisational delay, caused by a habit so ordinary that nobody — including her — thought to mention it. She wasn't being obstructive; she genuinely couldn't do her job.

**Steal this:** When someone resists a change and can't articulate why, **go and watch them work.** The objection is almost always real and almost never expressible in the terms the meeting is being held in.

---

## 4. The bank: 98% adoption, and where the time went

**What happened.** OpenAI's forward deployed team worked with one of the largest banks in the world. They didn't pick an interesting problem — they went after **the single job that thousands of advisors did every single day.** Highest volume, most people, most repetition.

**Around 98% of those advisors ended up using what was built.**

The timeline is the instructive part: **the technical build took six to eight weeks. Then it took another four months of pilots and testing before advisors would actually rely on it.**

**Why it matters.** Two lessons. First, volume is how you choose. Second, and more importantly: **trust took three times longer than building.** Anything that behaves slightly differently each time has to earn its way in.

**Steal this:** Choose by volume, not by interest. And when you quote a timeline, quote the trust timeline, not the build timeline — or you'll miss your date by four months while doing everything right.

---

## 5. The $10 million that bought nothing

**What happened.** An executive burned a **$10 million AI budget in three months.** It was meant to last a year.

The company's approach had been to hand AI tools to everybody and leave them to it. Everyone spun up whatever they felt like. The money went. **Nothing the business did got better at anything it was already doing.**

**Why it matters.** This is the failure mode the MIT Project NANDA study measured at scale: across 300 deployments, 95% produced no measurable business return — and the conclusion was that the companies caused the failures, not the models. The pattern is consistent: **AI gets slapped on top of a broken process because nobody looked at the process first.**

*(Note: the 95% figure has been widely repeated and also widely criticised. Treat it as directional, not precise. The underlying pattern is not in dispute.)*

**Steal this:** Tool distribution is not a strategy. If a prospective client tells you they've "rolled out AI to everyone," that's not adoption — that's the thing that produced the $10m hole.

---

## 6. The $5m finance system nobody was moving off

**What happened.** A company had spent **five million dollars and five years** getting onto their finance system. When an AI implementation firm came in, moving them off it was never a question anyone would entertain.

**The entire job became getting everything else in the business talking to it.**

**Why it matters.** This is the general case. Businesses don't abandon systems they've sunk years and money into, and they're right not to. **An agent is only worth what it can reach** — so the work is connection, not replacement.

The same principle applies at small scale. If a team keeps all their work in Notion, you don't build them a separate system and migrate everything so the agent can read it more conveniently. You connect the agent to their Notion and everyone carries on exactly as before.

**Steal this:** If your proposal contains the word "migrate," rewrite it. The test: does anyone have to open a different application in the morning? If yes, you've probably built the wrong thing.

---

## 7. The eleven steps that became one

**What happened.** A team had run an eleven-step process for years. The new version handed them a one-step version. **They stopped using it.**

Not because they were resistant to change. Because they used to check the work as they went — **the middle steps were their confidence.** Now the middle was gone and they were being asked to trust an answer that had simply appeared, with no way to tell whether it was right.

**The rule that came out of it:** make it different enough to get the return, and not so different that people can't tell whether it actually worked.

**Why it matters.** This is the most commonly ignored constraint in the whole field, because from the outside a shorter process is obviously better. It isn't, if the removed steps were where the trust lived.

**Steal this:** Before you ship, ask: *would the person I watched still be able to tell whether it worked?* If not, put a checkpoint back in. Let them still see the data at step 4 — just don't make them type it.

---

## 8. The $2,000-a-day agent

**What happened.** A Cursor customer complained that an agent was costing him **$2,000 a day.**

They asked him what the agent was actually doing. It was picking which engineer to send out to fix broken equipment.

So they asked him what it cost him to send the **wrong** engineer out.

It was more than $2,000 a day. **He agreed immediately** — because all he'd ever looked at was what the agent cost him, and never once what it saved him.

**Why it matters.** The cost side of AI is precise, visible and arrives on an invoice every month. The value side takes deliberate work to establish, because nobody is counting the hours or the errors. **So the cost side wins the argument by default unless you do the work.**

**Steal this:** Never present a cost without the matching benefit. Establish the baseline — minutes per case, error rate, cost of an error — *before* you build, because afterwards nobody remembers what it used to be.

---

## 9. The internal chatbot: the document became the product

**What happened.** A software company built an internal chatbot — a chat interface letting the non-technical people on the team use an AI coding agent and everything it can do.

**Why they built it:** the people in HR and accounts aren't engineers, and everything around the AI coding tool assumes you are one. Before it could do anything useful for their work it would need connecting to Slack, email, and the rest of what they use daily — a setup job none of them were ever going to do. The chat interface does all the connecting for them and they just type what they need.

**But they didn't start by building.** The engineers went and sat with the people in HR and accounts first, because engineering had no real idea how those departments spent their days. They spent proper time in those departments and wrote down every single repetitive thing being done by hand, then worked out which of those a model could reasonably take over.

**And then that document turned out to be most of the build.** The written-up processes became the instructions the agents follow, and the knowledge the chatbot answers from.

They handed the first version back to those departments to use on their own real work. The departments came back and said it was saving them time.

**Why it matters.** This is the single most useful thing to understand about Step 1: **the process map isn't preparation for the build. It largely is the build.** In an AI system, the instructions *are* the software. A well-written description of how work is done converts almost directly into a working system.

**Steal this:** Write your process map as if it will become the system prompt — because it will. Complete, specific, with the exceptions and the edge cases and the undocumented rules all written out explicitly.

---

## The patterns, extracted

Read across all nine and the same things keep appearing:

| Pattern | Appears in |
|---|---|
| **The value was in the undocumented step** | 1, 3, 9 |
| **Nobody can describe their own work** | 1, 2, 3 |
| **Show something rough and let them correct it** | 2, 9 |
| **Choose by volume, not by interest** | 4 |
| **Trust takes longer than building** | 4, 7 |
| **Connect, never migrate** | 6 |
| **Don't change how people work more than you must** | 7 |
| **Both sides of the ledger** | 8 |
| **Process first, tools second** | 5, 9 |

Every single one of these is a *people* insight, not a technical one. That's the job.

---

## Build your own case study library

As you do audits, write each one up in this shape — it makes them usable in interviews, in sales, and in your own thinking:

```
### [Short title]

**Context:** the business, the process, the volume
**What I saw:** the actual steps, and what surprised me
**The finding:** the undocumented rule / dead step / bottleneck
**The decision:** what I'd automate, what I wouldn't, and why
**The number:** what it's worth
**What I'd do differently:** be honest — this is what makes it credible
```

The last line is the one interviewers and clients respond to most. Anyone can present a success. Being able to say what you'd change is what makes it sound like it actually happened.

---

**Next:** `12-failure-modes.md` — the same lessons, inverted.
