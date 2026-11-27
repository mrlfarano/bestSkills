# 00 — What a Forward Deployed Engineer Actually Is

*Read this first. No prior knowledge needed.*

---

## 1. The plain definition

A **Forward Deployed Engineer (FDE)** is someone whose entire job is getting a business to actually use AI.

Not advising them. Not writing a strategy document. Not running a training session. **Getting AI running inside the systems the business already uses, so that work people used to do by hand gets done by the machine instead.**

The word "forward deployed" is borrowed from the military. It means you don't sit at headquarters — you go where the fighting is. In this job that means you go and sit inside the customer's business, at their desks, watching their people work, and you build there.

---

## 2. What the job looks like on an ordinary day

There is no single day. But across a project, an FDE does roughly this, in this order:

**Weeks 1–2 — Watching.**
You sit next to the people who do the job. You don't ask them to explain it in a meeting; you watch them do it. You write down every step in the order it really happens. You ask "why is this step here?" until you either get a real answer or you find a step nobody can explain.

**Weeks 2–3 — Deciding.**
You take that written-down process and split it: which steps stay as normal software, which steps become AI, and which steps stay with a human. Most people get this wrong by handing the whole thing to the AI.

**Weeks 3–8 — Building.**
You connect the AI to the systems the business already runs on — their email, their spreadsheets, their Notion, their finance system. You build the thing. You build it rough and you build it fast, because the point is to get it in front of a real user, not to write code that survives a decade.

**Weeks 8–24 — Earning trust.**
This is the part nobody expects. The building often finishes months before anybody actually uses the thing. People have to watch it be right, over and over, before they'll rely on it. At one large bank, OpenAI's team finished the technical work in six to eight weeks and then spent four more months on pilots and testing before advisors would trust it.

**Throughout — Proving it.**
You keep a number. How many hours saved, how many errors avoided, how much money in or out. If you can't produce that number at the end, the project doesn't survive its first budget review.

---

## 3. Where the job came from

The role was invented at **Palantir**, a software company that started in the mid-2000s. Their first product was software for intelligence agencies — spies.

Bob McGrew, an early Palantir executive, describes the problem: **you cannot ask a spy what they do.** Their work is classified. They will not tell you.

That broke the normal way software gets built, which is: ask the customer what they need, then build it. So Palantir did the only thing left. They built a rough demo, showed it to the people who'd actually use it, and got told it was terrible and had nothing to do with their real work. So the team asked *how it should be different*, wrote down every single thing they were told, went away, and built that. Then they came back and did it again.

That loop — **show something rough, get told why it's wrong, write it all down, rebuild** — is still exactly how the job is done twenty years later.

Palantir called these people Forward Deployed Engineers. In 2026, OpenAI, Anthropic, Google, Amazon, Salesforce and hundreds of startups all run some version of the same thing, sometimes under different names (see §7).

---

## 4. The story that explains the whole job

A company put an AI agent on its refund requests. On paper it worked perfectly. It read each request, checked it against the written refund policy, and turned down the ones that didn't qualify.

A few weeks in, the company started losing customers it had had for years. Nobody could work out why — every refund the agent turned down was one the policy said to turn down.

So an FDE went and sat with the person who used to do that job.

It turned out she had a step of her own that wasn't written down anywhere. She checked **how the order had been paid for.** Anything paid on a company card, she just approved, without reading further. Because those come from businesses that buy every month, and arguing over one refund costs you the whole account.

The policy said nothing about this. She'd worked it out herself, years ago.

That check went into the workflow as a fixed rule, placed *before* anything the AI decided.

**This is the job.** The value wasn't in the AI. The AI was fine. The value was in the twenty minutes somebody spent watching a human being do the work, and noticing the step that wasn't in the manual.

---

## 5. Why this can't just be someone's side project

Two reasons, and both are structural.

**The engineers already have jobs.** Every business's internal engineering team has a backlog. Sitting in the accounts department for two weeks watching invoices get processed does not get you promoted, and it's not on any sprint board.

**The people running the process can't see it anymore.** They've been doing it for so long that every workaround in it looks completely normal to them. This is not stupidity — it's how expertise works. You stop noticing the things you do automatically.

Palantir lost a whole year to exactly this. A migration to a new file format was stuck because one engineer kept insisting the new format was worse. Nobody could work out why, until someone actually watched her work. She'd been checking her data by **double-clicking the files open** — and the new format had nothing you could double-click. The team built her a tool that night that let her open the new files the same way. She approved the migration two days later.

A year of delay, from one habit nobody thought to ask about.

---

## 6. What an FDE is *not*

| It's not… | Because… |
|---|---|
| **A consultant** | A consultant hands over a recommendation and leaves. An FDE writes the thing, ships it, and gets called when it breaks six months later. |
| **A salesperson** | You may sit in sales conversations, but you're judged on whether the deployed system works, not on whether the deal closed. |
| **A trainer** | You're not teaching people to use ChatGPT. You're removing work from their plate entirely. |
| **A normal software engineer** | A normal engineer builds one capability for many customers. An FDE builds many capabilities for one customer. Palantir literally frames it that way. |
| **An AI researcher** | You don't build models. You use them. Nobody is asking you to invent anything. |
| **A "prompt engineer"** | Prompting is maybe 5% of the work. The other 95% is process, integration, testing and trust. |

---

## 7. The same job under different names

When you search for jobs, search all of these. Companies have not agreed on a name:

- Forward Deployed Engineer (FDE)
- Forward Deployed Software Engineer (FDSE) — Palantir's term
- Applied AI Engineer — Anthropic's term
- Solutions Engineer / Solutions Architect — often the same work, more advisory
- Deployment Engineer / Deployment Strategist
- AI Implementation Engineer
- Customer Engineer (Google's flavour)
- Field Engineer
- Technical Account Manager *(usually more support-shaped — read the posting carefully)*
- Sales Engineer *(usually pre-sale only — read the posting carefully)*

**How to tell a real FDE role from a relabelled sales job:** look for whether the posting says you will *write and own production code* and whether you're *accountable after go-live*. If it only mentions demos, discovery calls, and supporting the sales team, it's a sales engineering role wearing a fashionable hat.

---

## 8. Why the demand exploded

Three years ago almost nobody needed this role. Then:

- **OpenAI built a $4 billion company around the role.** In May 2026 it launched the **OpenAI Deployment Company** — a majority-owned subsidiary with over $4bn of initial capital, existing purely to embed Forward Deployed Engineers inside customer organisations. It opened by acquiring a consultancy that came with ~150 FDEs. *(Announced by OpenAI.)*
- **Amazon committed $1 billion** to its own forward deployed engineering organisation, announced 30 June 2026, to be seeded with **"thousands"** of FDEs. Named customers already include the NFL, the NBA and Southwest Airlines. *(Announced by Amazon.)*
- **Job postings for FDEs were up more than 729% year-on-year as of April 2026**, per Indeed data reported by Business Insider. Average advertised base salary: about $172,000.
- **OpenAI's own forward deployed team went from 2 people in January to 39** over the course of a year — before the Deployment Company existed.
- **Over a hundred startups inside Y Combinator alone** were hiring for the role.

And Colin Jarvis, who runs the forward deployed team at OpenAI, says the plain problem is that **there just aren't many FDEs out there.** The demand arrived before the people did.

That gap is the opportunity this pack is about.

---

## 9. Why the demand exists at all (the uncomfortable version)

Buying AI tools is easy. Everyone did it. It didn't work.

MIT's Project NANDA published *The GenAI Divide: State of AI in Business* in July 2025. They interviewed 52 executives, surveyed 153 leaders, and analysed 300 public AI deployments. Their headline finding: **95% of the projects produced no measurable business return.**

And their conclusion was not that the models were bad. It was that **the companies caused the failures.** The ones that got nothing were using generic tools that demoed beautifully and fell apart on real work, and nothing they built ever learned how their specific business actually ran.

> ⚠️ **Be honest about this number.** The "95%" figure has been widely repeated and widely criticised — some analysts argue the sample and the definition of "return" make it softer than it sounds. Use it as directional evidence that most AI projects underdeliver, not as a precise law of nature. If you quote it in an interview, quote it with that caveat. It'll make you sound more credible, not less.

The pattern behind the failures is consistent though, and you'll see it everywhere:

**AI gets slapped on top of a broken process, because nobody looked at the process first.**

One executive burned a **$10 million budget in three months** on a plan meant to last a year. The company had handed AI tools to everybody and left them to it. Everyone spun up whatever they felt like. The money went. Nothing the business did got better.

---

## 10. What makes someone good at this

One company hiring for exactly this role describes the profile as: **wide across business, process and technology, with one area you're genuinely deep in.** The industry calls this "T-shaped" — a broad horizontal bar of general competence, one deep vertical.

And here's the part that matters if you're not technical: **that same company says the business half gets taught on the job, and the technical half doesn't.**

For most people reading this, that's backwards in a good way. **You already have the business half.** You understand how work gets done, how people behave, why a process has a weird step in it.

**But be careful how you read the other half.** "AI coding tools do the building for you" is the sentence that gets repeated everywhere, and it's about 80% true. What's actually true is that you no longer have to *write* code — but you do have to be able to run it, read it, break it, debug it, and handle credentials without leaking them. That's a real floor of roughly 20–30 hours of discomfort. It is far below "learn to program" and it is not nothing.

`16-build-walkthrough.md` is the specific path across that gap, and `17-is-this-for-you.md` is the honest assessment of whether the whole thing is for you.

Bob McGrew, the early Palantir executive from the spy story, is direct about who fails at this job: **the careful engineer who wants code that still holds up in ten years.** That instinct is correct in most engineering jobs and fatal in this one. The job is getting something rough in front of a real user quickly — which is roughly what a tool like Claude Code hands you on the first attempt anyway.

---

## 11. The honest downsides

This pack is not a sales pitch. Things people dislike about the role:

- **Travel.** Many roles are 25–50% onsite. Some are more. "Forward deployed" is not a metaphor.
- **You are not always welcome.** You are the outsider telling people their process has problems. Some of them will have built that process.
- **Your work gets absorbed.** You build something, it becomes normal, and the credit lands with the department that uses it.
- **Context-switching is brutal.** Different industry, different jargon, different politics every few months.
- **Career legibility.** "I built a thing at a client" is harder to put on a CV than "I own the payments service." Keep your own written record of outcomes — see `14-roi-and-measurement.md`.
- **It can become firefighting.** Without discipline about scope, the role degrades into permanent support duty. The ability to say no to meetings and to scope creep is a real, named skill in this job.

---

## 12. If you remember five things

1. **The job is watching, not advising.** The value is in the undocumented step.
2. **Build on what they already run.** Never make a business move off a system they've spent years and millions getting onto.
3. **Don't change how people work more than you have to.** Too big a jump and they stop using it.
4. **Budget more time for trust than for building.** Building is weeks. Trust is months.
5. **Put a number on it.** Money in, cost out, or risk down.

---

**Next:** `02-the-five-step-method.md` for the method in full, or `01-roadmap-90-days.md` if you want to start today.
