# 04 — The Skills Checklist

*What to learn, in what order, and how to know when you're good enough to stop.*

---

## The honest framing

Companies hiring for this role describe the profile as **wide across business, process and technology, with one area you're genuinely deep in.** And one of them says something important out loud:

> **The business half gets taught on the job. The technical half doesn't.**

For a non-technical person that's the bad news and the good news at once. Bad: you need to close a technical gap. Good: **you already have the half that's harder to teach**, and the technical bar for this specific role is far lower than for a normal engineering job — because you're not inventing systems, you're wiring existing ones together, and AI coding tools do a large amount of the wiring now.

Bob McGrew's line about who fails at this job matters here too: **it's the careful engineer who wants code that still holds up in ten years.** Deep engineering perfectionism is a liability in this role. That's not permission to be sloppy about testing or security — it's permission to stop waiting until you feel like "a real engineer."

---

## The four skill groups

```
1. PROCESS & DISCOVERY   ← your differentiator. Most candidates are weak here.
2. AI JUDGEMENT          ← knowing what a model should and shouldn't do
3. TECHNICAL PLUMBING    ← enough to build and connect things
4. COMMERCIAL            ← proving value and managing people
```

Most people entering from a technical background are strong at 3 and weak at 1 and 4. **If you're coming from a business background, you have an advantage in 1 and 4 — lead with it.**

---

## Group 1 — Process & Discovery skills

*This is the skill the whole role rests on. It is not technical.*

### 1.1 Shadowing
**What it is:** sitting next to someone while they work and recording what actually happens.

**Good enough when:** you can run a one-hour session with a stranger, produce a step-by-step map they agree is accurate, and identify at least two steps nobody could justify.

**How to practise:** do it. There's no course. Do it four times with four different jobs. Use `templates/shadowing-interview-script.md`.

**Common failure:** talking too much. Your job in the first 30 minutes is to shut up and watch.

### 1.2 Process mapping
**What it is:** turning what you saw into a written document with steps, triggers, decisions, inputs, outputs, times and volumes.

**Good enough when:** someone who has never seen the job could read your map and understand exactly what happens, including what happens when things go wrong.

**How to practise:** map a process you already know cold — how you do your own expenses, how your team onboards a client. Then map one you don't.

**Worth learning:** basic flowchart notation (boxes for steps, diamonds for decisions). You don't need formal BPMN. Mermaid diagrams (text that renders as flowcharts) are useful and an AI will write them for you.

### 1.3 The "why is this step here?" interrogation
**What it is:** systematically finding the undocumented rules and the dead workarounds.

**Good enough when:** you instinctively notice hesitation, personal spreadsheets, double-checks, and "that's just how we do it."

**Common failure:** accepting the first answer. Ask why three times.

### 1.4 Reading a business
**What it is:** working out who really decides, who's threatened by this, who'll champion it, and what the political history of this process is.

**Good enough when:** before you build anything, you can name the person whose approval matters and the person most likely to quietly kill it.

---

## Group 2 — AI judgement

*Knowing what to point a model at. More valuable than knowing how to build it.*

### 2.1 The three filters
Fixed-rule → software. Messy judgement → AI. Expensive when wrong → human.

**Good enough when:** you can take any eight-step process and produce a defensible three-bucket split in under an hour.

### 2.2 Knowing what LLMs are actually bad at
- Arithmetic and counting
- Knowing what they don't know
- Giving the same answer twice
- Anything requiring perfect recall of a long document
- Anything where "usually right" isn't good enough

**Good enough when:** you can talk a client *out* of an AI use case and explain why plain software is better.

### 2.3 Prompting and instruction design
Not "prompt engineering" as a mystical art. Practically: writing clear, complete, unambiguous instructions with examples, edge cases, and explicit statements of what to do when unsure.

**Good enough when:** you can turn a process map into a working set of instructions, and you instinctively add "if you're not certain, output UNCLEAR and stop" to everything.

**How to practise:** take one of your process maps and turn it into a system prompt. Test it on 10 real cases. Rewrite.

### 2.4 Eval design
**This is the highest-leverage technical skill in the role.** See `13-evals-and-testing.md`.

**Good enough when:** you can build a 30-case test set from real historical data, define what "correct" means, run it, and report a score with the failure categories.

### 2.5 Failure-mode thinking
Given any system, listing the ways it breaks. Missing input, ambiguous input, hostile input, system down, model unsure, model confidently wrong.

**Good enough when:** for any proposed automation you can list 10 failure modes in five minutes.

---

## Group 3 — Technical plumbing

*The minimum viable technical layer. Ordered by value-per-hour-invested.*

> **📖 Tiers 1 and 2 have a hands-on companion: `16-build-walkthrough.md`.** Six sessions with real commands, a real first project, credential handling, and the errors that will actually happen. Read this list to know *what* to learn; use that file to actually learn it.

### Tier 1 — Do these first (weeks 1–4)

**□ Driving an AI coding agent**
Claude Code or equivalent. Describing what you want in plain English, reading what it produced, telling it what's wrong, running it.
*Good enough when:* you can get a working script that reads files, calls an AI, and writes results, without writing code yourself.
*This is the single highest-leverage skill on this list for a non-technical person.*

**□ The terminal / command line**
Navigating folders, running commands, installing things.
*Good enough when:* it doesn't scare you. Two days.

**□ MCP — connecting AI to real tools**
Installing and configuring MCP servers for Slack, Notion, Google Drive, a database.
*Good enough when:* you can connect an AI assistant to a business system you don't control and have it read and write.
*Why it matters most:* "build on what they already run" is the whole strategy, and this is the mechanism.

**□ Reading code (not writing it)**
Enough Python to follow what a script does.
*Good enough when:* you can look at 50 lines and say what it does and where it would break.

### Tier 2 — Next (weeks 5–10)

**□ SQL**
Asking questions of a database. SELECT, WHERE, JOIN, GROUP BY, COUNT.
*Good enough when:* given a database of a business's orders, you can find "how many refund requests per month, by category, for the last year" yourself.
*Why:* this is how you find the volume in Step 0 without asking anyone. It's also the most-tested technical skill in FDE interviews.

**□ APIs and how systems talk**
What an API is, what an API key is, what a webhook is, how to read API documentation.
*Good enough when:* given a tool's docs, you can tell whether you can connect to it and roughly how.

**□ Basic Python**
Reading files, loops, conditions, calling an API, handling an error.
*Good enough when:* you can modify code an AI wrote you rather than only regenerating it.

**□ Git and GitHub**
Saving versions, not losing work, sharing code.
*Good enough when:* you can put a project on GitHub and roll back a bad change.

**□ Secrets handling**
Never committing API keys, using environment variables.
*Good enough when:* you do it automatically. **Leaking a client's credentials is a career event.**

### Tier 3 — When the work demands it (months 3–6)

**□ RAG** — making an AI answer from a company's own documents
**□ Automation platforms** — n8n, Zapier, Make: fast integration without much code
**□ Building a simple interface** — a basic web page or internal tool so non-technical people can use what you built
**□ Cloud basics** — running something somewhere other than your laptop
**□ Observability** — logging what the system did, so you can debug it later
**□ Data pipelines** — moving and cleaning data between systems

### Tier 4 — Only if you go deep or the client is enterprise

**□ Docker / containers** · **□ Security and compliance basics (SOC 2, GDPR, HIPAA)** · **□ Cost optimisation at scale** · **□ Fine-tuning** (rarely needed) · **□ On-prem / air-gapped deployment**

---

## Group 4 — Commercial skills

### 4.1 ROI calculation
Turning time saved into money, and knowing both sides of the ledger.
*Good enough when:* you can produce a defensible one-page business case that a CFO wouldn't laugh at.

### 4.2 Explaining technical things to non-technical people
*Good enough when:* you can explain what an AI agent is, and why it sometimes gets things wrong, to a 60-year-old office manager in two minutes, without them feeling stupid.
*Practise:* explain MCP to a friend. If they glaze over, you failed.

### 4.3 Scoping and saying no
*Good enough when:* you can hear a request that's out of scope and respond with "yes, and that's a phase two — here's what it would cost" without either agreeing or being awkward.

### 4.4 Managing expectations on timelines
Specifically: separating build time from trust time. Six to eight weeks of building and four months of pilots is a normal shape.

### 4.5 Writing
Audit documents, status updates, handover docs. Much of the job's output is prose.
*Good enough when:* you can write eight pages that a busy executive reads all of.

---

## The 12-week study plan

| Weeks | Focus | Concrete output |
|---|---|---|
| 1–2 | Glossary, job postings, role understanding | Can read a posting; own glossary started |
| 3–4 | AI coding agent + terminal + first MCP connection | A working script; AI connected to one real tool |
| 5–6 | **Shadowing and process mapping** (a real person) | A corrected process map |
| 7 | The three filters | A decision matrix |
| 8–9 | Build one step; SQL alongside | Something working on real data |
| 10 | Failure modes and guardrails | Handles unsure/missing/malformed |
| 11 | Evals | 30-case test set with a score |
| 12 | ROI + write-up | The audit document |

Runs alongside `01-roadmap-90-days.md` — same plan, different lens.

---

## What you can safely ignore

To save you time, here is what you do **not** need for this role, despite the internet's insistence:

- **LeetCode-style algorithm puzzles.** FDE loops screen for customer judgement and integration thinking. Interviewers say this explicitly. Don't spend three months on binary trees.
- **Machine learning theory.** You are not training models. Backpropagation will not come up.
- **Building your own vector database.** Off-the-shelf is fine forever.
- **Kubernetes**, unless a specific client requires it.
- **Fine-tuning**, for at least your first year.
- **Frontend frameworks in depth.** You need "a page exists that people can click," not React mastery.
- **A computer science degree.** Nobody is checking.

---

## Self-assessment

Score each 0–3. 0 = never done it. 1 = done it once with help. 2 = can do it alone. 3 = could teach it.

| Skill | Score |
|---|---|
| Shadow someone and produce an accurate process map | |
| Find undocumented rules by asking why | |
| Split a process into AI / software / human | |
| Explain what an LLM is bad at, to a non-technical person | |
| Write instructions that handle the "unsure" case | |
| Build a 30-case test set and score a system | |
| List 10 failure modes for a proposed automation | |
| Drive an AI coding agent to a working result | |
| Use the terminal without anxiety | |
| Connect an AI to a real business system via MCP | |
| Write a SQL query with a JOIN | |
| Read Python and say what it does | |
| Handle API keys safely | |
| Calculate ROI with both sides of the ledger | |
| Explain a technical trade-off to a business owner | |
| Say no to scope creep | |

**Under 16:** you're at the start. Follow the 90-day roadmap in order.
**16–32:** you're mid-way. Find the 0s and 1s in Group 1 — that's where your leverage is.
**Over 32:** stop studying and go do a real audit for a real business. That's what's missing.

---

**Next:** `05-tools-and-stack.md`
