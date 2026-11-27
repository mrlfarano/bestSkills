# 01 — The 90-Day Roadmap: Zero to First Real Audit

*For people starting with no engineering background. Roughly 8–12 hours a week. If you have more time, compress it; if you have less, stretch it — but keep the order.*

---

## The shape of the plan

```
DAY 3        DO THIS FIRST    Watch one person work for 30 minutes. Anyone. Today.
DAYS 1–14    FOUNDATIONS      Understand the job. Learn the vocabulary. Pick a domain.
DAYS 15–30   SEE THE WORK     Shadow a real person properly. Map it. Get it corrected.
DAYS 31–50   BUILD SOMETHING  Make one small working thing that touches a real system.
DAYS 51–70   MAKE IT TRUSTED  Test it properly. Handle the failures. Measure the value.
DAYS 71–90   PACKAGE & SELL   Turn it into an audit document. Apply or pitch.
```

**Two rules that decide whether this works:**

**1. You do not skip Days 15–30.** Everyone wants to jump to building. Building without watching is exactly the behaviour that produces the failed projects in the MIT study.

**2. Do the Day 3 observation before you finish the reading.** It's out of order on purpose. Thirty minutes watching a colleague work will make everything you read afterwards land differently — because you'll have seen for yourself how far a real process sits from how it's described. Reading first and watching later is the more comfortable order and the less effective one.

> **Before you start:** read `17-is-this-for-you.md`. It's fifteen minutes and it tells you what will realistically happen, so you're not measuring yourself against numbers that were never yours to hit.

---

## Phase 1 — Foundations (Days 1–14)

**Goal:** you can explain what an FDE does to a business owner in 60 seconds, and you can read a technical job posting without getting lost.

### Days 1–3 — Understand the role, and watch somebody
- [ ] Read `00-what-is-an-fde.md` end to end
- [ ] Read `02-the-five-step-method.md`
- [ ] Read `11-case-studies.md` — pick the two stories that feel most like a business you know
- [ ] Read `12-failure-modes.md` — this is what you'll be paid to prevent
- [ ] Write, in your own words, a 5-sentence answer to "what does an FDE do?" Keep it. You'll use it in outreach and interviews.

**And on day 3, before you go any further:**

- [ ] **Watch one person do one repetitive task for 30 minutes.** A colleague. A family member. Someone in your own team. It does not matter who, and this is not the real thing — it's a rehearsal.
- [ ] Write down every step you see, in order.
- [ ] Ask them once: **"why is that step there?"** about any step that looked odd.
- [ ] Then compare your list to how they'd describe the job in one sentence.

**That gap — between what they'd say and what you saw — is the entire job.** Everything you read for the next eleven days is about that gap. You'll get much more out of it having seen one for yourself.

> ✅ **You've done this right if:** your list has more steps than they would have told you about, and at least one step made them pause before answering.

### Days 4–7 — Learn the vocabulary
- [ ] Read `03-glossary.md` twice. Don't try to memorise; just stop being afraid of the words.
- [ ] Read 10 real FDE job postings. Search all the title variants in `00-what-is-an-fde.md` §7 on LinkedIn, the Y Combinator jobs board, and company career pages.
- [ ] For each posting, highlight every word you don't understand. Look each one up in the glossary. Anything not in the glossary, look up and **add it yourself**.
- [ ] By day 7 you should be able to read a posting and understand ~80% of it.

### Days 8–11 — Get hands on the tools
You are not learning to be a programmer. You are learning to *drive* AI so it builds for you.

- [ ] Install and set up **Claude Code** (or an equivalent AI coding agent). See `05-tools-and-stack.md` for the walkthrough.
- [ ] Do one throwaway project: ask it to build you a script that reads a folder of PDFs and produces a summary spreadsheet. Don't worry if you don't understand the code. Get it working.
- [ ] Break it deliberately. Feed it a corrupted file. Watch what happens. This is your first lesson in failure modes.
- [ ] Set up **one MCP connection** — connect an AI assistant to a real system you use (Google Drive, Notion, Gmail, Slack). See `05-tools-and-stack.md`.

> **Why this matters:** the moment you connect an AI to a real system that has real data in it, the job stops being abstract. Everything after this is a bigger version of that.

### Days 12–14 — Pick your domain
FDE work is generalist, but you sell faster with one vertical you actually know.

- [ ] List every industry you have real exposure to — a job you've had, a family business, a friend's company, a hobby you're deep in.
- [ ] Pick one. Preferably one with lots of repetitive document or message handling: **recruitment, accounting, legal, insurance, logistics, healthcare admin, property management, e-commerce support, clinics, agencies.**
- [ ] Spend 3 hours reading about how that industry actually works. What are the roles? What software do they run on? What's the boring, high-volume task?
- [ ] Write half a page: "In [industry], the most repetitive high-volume job is ___, and it's done using ___."

**Phase 1 output:** a 5-sentence role explanation, a working AI coding setup, one live MCP connection, and a chosen domain.

---

## Phase 2 — See the work (Days 15–30)

**Goal:** you have watched a real human do a real job, and you have a written process map of it that they agree is accurate.

This phase is the whole job in miniature. Everything else is downstream of it.

### Days 15–18 — Get access

**Path A — your own workplace. Try this first.** ⭐

If you have a job, you already have a business. You know how it works, people already trust you, and nobody has to take a risk on a stranger.

- [ ] Identify the most repetitive, highest-volume job in your organisation — probably in ops, finance, admin, support or HR
- [ ] Ask your own operations lead, or ask that person directly, for **one hour**
- [ ] Say plainly that you're learning to do this and you'll write it up and give it to them

**This is the highest-probability route and it costs you nothing.** For a lot of people it's also where the eventual job comes from — see `17-is-this-for-you.md` §1.

**Path B — outside businesses. Use this if Path A isn't available, or once you've done A.**

- [ ] Make a list of 10 businesses you could physically walk into. Where a friend works. A family business. A local clinic, agency, garage, letting agent, accountancy practice. A charity.
- [ ] Use the scripts in `templates/first-client-outreach-scripts.md` to ask for **one hour** — not a project, not a sale. One hour sitting next to whoever does the most repetitive job.
- [ ] Ask 10. Expect 2–3 yes. This is normal — don't take the sevens personally.
- [ ] **Free is fine.** You are buying access, not selling a service. Say so plainly.

> **If you get zero yeses from Path B, go back to Path A.** A colleague at your own company produces exactly the same artefact and needs no permission from a stranger. The blocker is never actually access — it's the discomfort of asking. See `17-is-this-for-you.md` §5.

### Days 19–24 — Shadow and map
- [ ] **Read `examples/01-worked-process-map.md` first.** It's a complete, filled-in map of a real-shaped process with notes explaining why each entry is written that way. Do not sit down to a blank template having never seen a finished one.
- [ ] Read `07-shadowing-and-interview-guide.md` the night before. Print the question list.
- [ ] Do the session. Watch first, ask second. Record it if they allow (ask permission, and don't push if they say no).
- [ ] Same day, while it's fresh, fill in `templates/process-map-template.md`. Every step, in the order it really happens, with a rough time per step and rough volume per day.
- [ ] Go back through your map and write "why is this step here?" against each one. Mark every step where the answer was vague, historical, or "that's just how we do it."
- [ ] **Send the map back to the person you shadowed and ask them to correct it.** They will. Their corrections are gold.

### Days 25–30 — Decide what becomes AI
- [ ] Run every step through the three filters (full detail in `02-the-five-step-method.md` §2):
  1. **Fixed rule that must be right every time?** → ordinary software, not AI
  2. **Someone reads something messy and makes a judgement call?** → this is what AI is for
  3. **What does it cost when it's wrong?** → expensive to get wrong stays with a human
- [ ] Fill in `templates/ai-vs-human-decision-matrix.md`
- [ ] Expect a split, never all-or-nothing. In one eight-step process, four steps ran fully automatically, three ran with a person checking the output before it went anywhere, and one stayed entirely human.
- [ ] Write one paragraph per step explaining your decision. If you can't justify it, you haven't decided it.

**Phase 2 output:** a corrected process map of a real job, and a decision matrix showing what you'd automate and why.

> ✅ **You've done Phase 2 right if:**
> - Your map has **more steps than the person would have listed** if you'd just asked them
> - You found **at least one step nobody could justify** — a dead step, a workaround, or a habit
> - You found **at least one rule that isn't written down anywhere**
> - The person you watched **corrected something material** when you sent it back — not just a typo
> - Your decision matrix has **at least three different decisions in it**, not all-AI or all-human
> - You can point at one step and say why it must stay human, in business terms
>
> 🚩 **Signs you haven't:** your map matches the official procedure document · every step had a clean reason · they said "yeah that looks right" with no corrections · you have one bucket.
>
> If any of those, go back and watch a second person doing the same job. Where two people describe it differently is where the truth is.

> **You could stop here and this would already be worth money.** What you now hold is the first half of a paid AI audit. See `10-freelance-path.md`.

---

## Phase 3 — Build something (Days 31–50)

**Goal:** one small, working, ugly thing that does a real step of that real process, connected to a real system.

> ### 📖 This phase has its own file: `16-build-walkthrough.md`
>
> **Do not try to do Phase 3 from the checklist below alone.** If you have never opened a terminal, "use an AI agent to build it" is not an instruction — it's a wish.
>
> `16-build-walkthrough.md` is six sessions with the actual commands, the actual first project, the credential handling, and the eight errors that will genuinely happen to you. **This is the phase where most people quit**, and it's for lack of a specific path rather than lack of ability.
>
> Budget 25–30 hours, not the 10–12 the sessions nominally take. You will lose an afternoon to a typo. Everyone does — that isn't the beginner tax, that's the job.

### Days 31–34 — Scope it down brutally
- [ ] Pick **one** step from your matrix. Not the whole process. One step.
- [ ] Pick the one that is: high volume, low cost when wrong, and doesn't need access to anything locked down.
- [ ] Write down, in one sentence: "This takes [input] and produces [output], and today a person spends [X] minutes doing it, [Y] times a day."
- [ ] Write down what "correct" looks like. If you can't define correct, you can't build it or test it.

### Days 35–44 — Build it rough
- [ ] Use Claude Code (or similar). Describe the process map to it in plain English — literally paste in your written process. **Your process document is most of the build.**
- [ ] Connect it to the real system where the data lives, using an MCP or an API integration. See `05-tools-and-stack.md`.
- [ ] **Do not build a new system for them to move to.** Connect to what they already have. If the team lives in Notion, the agent reads Notion.
- [ ] Get it working on 3 real examples. Ugly is fine. Hard-coded is fine. Nothing needs to survive a decade.
- [ ] Keep a running log of every time it did something stupid. That log becomes your test set.

### Days 45–50 — Build for the failures
- [ ] Read `13-evals-and-testing.md`.
- [ ] For every way it can go right, list the ways it can go wrong. Missing data, wrong format, ambiguous input, a person named the same as a company, a date in the wrong format, an empty field, a duplicate.
- [ ] Handle the biggest ones. Most importantly: **what happens when the AI isn't sure?** It will hand you a confident answer either way. Decide what it should do instead — escalate to a human, ask a question, refuse, flag.
- [ ] Add a hard rule in front of the AI for anything the AI must never override. (Remember the company-card refund rule.)

**Phase 3 output:** a working thing, connected to a real system, that handles its own failure cases.

> ✅ **You've done Phase 3 right if:**
> - It runs on **real data from a real system**, not files you invented
> - You can **explain roughly what your own code does** when you look at it
> - You **broke it on purpose** at least four ways and it survived
> - `NEEDS_REVIEW` (or equivalent) is a real output it can produce
> - At least one **hard rule runs in code, before the model**
> - Every decision it makes is **logged**
> - Your API key is in `.env`, and `.env` is in `.gitignore`
>
> 🚩 **Signs you haven't:** it only works on the three examples you tested · you can't say what any of the code does · there's no path for "I don't know" · a credential is sitting in a file you'd share.

---

## Phase 4 — Make it trusted (Days 51–70)

**Goal:** you can prove, with numbers, that it works and what it's worth.

### Days 51–60 — Test it properly
- [ ] Read `13-evals-and-testing.md` fully if you haven't.
- [ ] Collect **20–50 real past examples** from the process where you already know the right answer. This is your test set. Use `templates/eval-test-set-template.md`.
- [ ] Include four kinds deliberately: normal cases, edge cases, deliberately nasty cases, and cases it has already failed on.
- [ ] Run the system across all of them. Count how many it got right.
- [ ] **Read every single one it got wrong.** Not the score — the actual failures. That's where the information is.
- [ ] Fix. Re-run. Record the before and after score.

> **Why 20–50 and not 3?** An AI gives a slightly different answer each time you ask it the same question. Test it three times and you will simply miss the rare cases where it falls over. Those rare cases are what lose you the customer.

### Days 61–65 — Put it in front of a real person
- [ ] Hand it back to the person you shadowed. Have them use it on their own real work.
- [ ] Watch them use it. Do not explain, do not help, do not defend it. Just watch and write down every point of confusion.
- [ ] Ask afterwards: "Did this save you time? Would you use it again tomorrow?" Those two answers are the real result.
- [ ] Fix the top three complaints. Nothing else.

### Days 66–70 — Put a number on it
- [ ] Fill in `templates/roi-calculator-template.md`.
- [ ] You need one of three sentences: **it brought money in**, **it took a cost out**, or **it made a risk smaller.** Nothing else counts.
- [ ] Compute both sides. The cost of running it *and* the cost of not having it. A firm once complained an agent was costing $2,000 a day — until someone asked what sending the wrong engineer out was costing. It was more than $2,000 a day. He agreed immediately. He'd only ever looked at one side of the ledger.

**Phase 4 output:** a test score, a before/after, a real user's verdict, and a money number.

> ✅ **You've done Phase 4 right if:**
> - Your test set has **nasty and edge cases, not just normal ones** — if you scored 100%, your test set is too easy
> - You **read every failure individually** and can name the *categories* of failure, not just the count
> - You have a **version history** showing the score improving, with what changed
> - You ran the same input **three times** and checked whether the answer moved
> - A **real person used it on real work** and told you whether it helped
> - Your money number reduces to **money in, cost out, or risk down** — and you can name what the saved hours actually convert into
>
> 🚩 **Signs you haven't:** you scored 95%+ on the first attempt · all your test cases are normal · you looked at the number but not the failures · your ROI has a cost side and a vague benefit side.
>
> Compare against `examples/03-worked-eval-set.md` — note that it scores 92% and is still declared **not shippable**, because of one critical failure.

---

## Phase 5 — Package and sell (Days 71–90)

**Goal:** a document you can put in front of a hiring manager or a business owner.

### Days 71–78 — Write the audit
- [ ] **Read `examples/04-worked-audit-report.md` first** — a complete finished audit, with notes on why each section is written the way it is.
- [ ] Use `templates/audit-report-template.md`.
- [ ] It contains: one real business's process written down, the steps you'd hand to AI and why, the steps you'd keep human and why, what you built, how you tested it, and what it's worth in money.
- [ ] Anonymise if the business asks. "A 40-person accounting practice" works fine.
- [ ] Get it to 8–15 pages. Longer is not better; specific is better.
- [ ] Ask the business owner if you can quote them. One line from a real user beats three pages of your own writing.

### Days 79–90 — Go get the thing
Pick one track (or run both):

**Track A — Get hired**
- [ ] Read `09-getting-hired.md` fully
- [ ] Rewrite your CV around outcomes, not duties
- [ ] Apply to 20 roles across the title variants. Attach or link the audit.
- [ ] Run 3 timed practice case studies with a friend playing the client
- [ ] Prepare your three stories: a time you found something nobody documented, a time you shipped something rough that worked, a time you said no to scope

**Track B — Sell it**
- [ ] Read `10-freelance-path.md` fully
- [ ] Price your audit (start low or free for the first three — you're buying case studies)
- [ ] Contact 20 businesses in your chosen domain using the scripts
- [ ] Lead with the finished audit, not with your CV

**Phase 5 output:** an audit document, and 20 applications or 20 pitches sent.

> ✅ **You've done Phase 5 right if:**
> - Someone who wasn't there could read the audit and **understand the process without you explaining it**
> - It contains **at least one thing the business can do for free**, and that's on page one
> - It **quotes the person you watched**, verbatim
> - It says clearly **what you don't know** and what would need confirming
> - It's **8–15 pages**, not 40
> - You **presented it out loud** rather than emailing it
>
> 🚩 **Signs you haven't:** it reads like a proposal for your services · every recommendation requires paying someone · no quotes from a real person · false certainty everywhere.

---

## Milestone checklist

Tick these off as you go. If you can't tick one, don't move on.

- [ ] **Day 3** — I have watched one person work and written down what they did
- [ ] **Day 14** — I can explain the role in 60 seconds and read a job posting without confusion
- [ ] **Day 14** — I have an AI coding agent working and one live system connection
- [ ] **Day 24** — I have watched a real person do a real job and written it down
- [ ] **Day 30** — I have a decision matrix the business owner agrees with
- [ ] **Day 44** — I have something working on real data
- [ ] **Day 50** — It handles the cases where it doesn't know the answer
- [ ] **Day 60** — I have a test score across 20+ real examples
- [ ] **Day 65** — A real person used it on real work and told me whether it helped
- [ ] **Day 70** — I have a money number
- [ ] **Day 78** — I have an audit document
- [ ] **Day 90** — I have sent it to 20 people

---

## What "good" looks like at day 90

Be clear about what this plan does and doesn't do.

**It does not get you hired.** Ninety days takes you from *nothing* to *credible*. The realistic transition is 12–24 months, and the most likely first outcome is an internal project at your current employer or a paid audit for a small business — not a job at a frontier lab. `17-is-this-for-you.md` sets out the honest odds.

**What it does give you** is the one thing almost nobody applying for these roles has: **a real business's real process, written down, with a real decision about what AI should and shouldn't do, tested against real examples, with a money figure attached.**

Colin Jarvis's problem at OpenAI is that there aren't many FDEs out there. The reason isn't that the skills are exotic — it's that almost nobody does the boring first part. Do the boring first part and you are already in a small group.

---

## If you fall behind

The order matters more than the dates. If you're at day 60 and still in Phase 2, that's fine — a real shadowing session with a real business is worth more than a fast completion of a plan.

Two things that are *not* fine:

**Skipping Phase 2 to get to Phase 3 faster.** That's the 95%.

**Reading instead of asking.** If you're at day 60 and have read everything but watched nobody, you haven't started. Studying is comfortable and asking is not, which is exactly why people substitute one for the other indefinitely. Go back to Path A: ask a colleague for an hour.

---

**Next:** `02-the-five-step-method.md`
