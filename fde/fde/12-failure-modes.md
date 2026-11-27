# 12 — The 15 Ways These Projects Die

*You are being hired to prevent these. Learn to spot each one early.*

---

## Why this file exists

MIT's Project NANDA analysed 300 AI deployments and found 95% produced no measurable business return. Their conclusion was blunt: **the companies caused the failures, not the models.**

*(The 95% figure is contested — some analysts argue the definition of "return" makes it sound harsher than it is. Treat it as directional. The failure patterns below are not in dispute by anyone.)*

Every failure below is preventable, and every one of them is preventable **before you write a line of code.**

---

## Failure 1 — Nobody looked at the process

**What it looks like:** AI gets slapped on top of a broken process. The automation faithfully reproduces the inefficiency at machine speed.

**Why it happens:** looking at the process is slow, unglamorous, and requires sitting in a department that isn't yours.

**Early warning:** the project has a technical architecture before it has a process map.

**Prevention:** Step 1. One hour, sitting next to someone. Non-negotiable.

---

## Failure 2 — The undocumented rule that was load-bearing

**What it looks like:** the system works exactly as specified and the business quietly bleeds. Long-term customers leave. Nobody can explain why, because everything is behaving correctly.

**Why it happens:** the written policy and the actual policy are different documents. The person doing the job has rules they've never articulated because to them they aren't rules, they're just obvious.

**Early warning:** the process document is short and tidy. Real processes are neither.

**Prevention:** ask "why is this step here?" against every step. Ask "are there any cases you treat differently?" Turn every answer into an explicit hard rule that sits in front of the model.

**This is the refund story. It's the most expensive failure on this list because it's invisible.**

---

## Failure 3 — Everything got handed to the model

**What it looks like:** an agent owns the whole process end to end. It does arithmetic wrong. It occasionally invents a policy. It makes a judgement call that costs £40,000.

**Why it happens:** it's the most impressive-sounding version and the easiest to demo.

**Early warning:** the design has one box in it.

**Prevention:** the three filters. Fixed rules → ordinary software. Messy judgement → AI. Expensive when wrong → human. Expect three buckets. A worked eight-step example split 4 automatic / 3 human-approved / 1 fully human.

---

## Failure 4 — Too much change at once

**What it looks like:** eleven steps become one step. People stop using it. Adoption reports blame "resistance to change."

**Why it happens:** from the outside a shorter process is obviously better.

**Early warning:** the person who does the job says "but how would I know it's right?"

**Prevention:** *make it different enough to get the return, and not so different that people can't tell whether it actually worked.* Keep the checkpoints. They were the trust.

---

## Failure 5 — Building a new system instead of connecting to the old one

**What it looks like:** phase one is a data migration. Six months disappear. Nothing has been automated.

**Why it happens:** it's technically cleaner, and vendors prefer it.

**Early warning:** your proposal contains the word "migrate," or requires anyone to open a different application in the morning.

**Prevention:** connect via MCP or APIs to what they already run. The client who spent $5m and five years on their finance system was never moving. **An agent is only worth what it can reach** — reach is the goal, not architecture.

---

## Failure 6 — Only the happy path got built

**What it looks like:** flawless demo. Falls apart in week one on a missing attachment, a scanned fax, a name with an apostrophe, an empty field.

**Why it happens:** the happy path is what you naturally build and naturally test.

**Early warning:** you can't name ten ways it breaks.

**Prevention:** **when there's one way something can go right, there are a thousand ways it can go wrong.** List them. Handle the top ten.

---

## Failure 7 — Nothing handles "the model isn't sure"

**What it looks like:** confident wrong answers flowing into real work, indistinguishable from right ones.

**Why it happens:** a model produces an answer either way. It does not naturally say "I don't know." You have to build that.

**Early warning:** there is no escalation path in the design.

**Prevention:** make "unclear — needs review" a valid output. Route it to a person. Cross-check answers against a rule where you can. Design the handoff properly — an escalation that just says "needs review" is a new job you created, not one you removed.

---

## Failure 8 — It was tested three times

**What it looks like:** "I tried it and it worked." Then in production, the rare case appears and costs you the customer.

**Why it happens:** an AI gives a slightly different answer every time, so a handful of runs tells you almost nothing about the tail.

**Early warning:** there's no number. Nobody can say "it's 94% right across 40 real cases."

**Prevention:** 20–50 real historical examples where you know the answer. Run all of them. Count. **Read every failure individually.** Fix. Re-run everything.

---

## Failure 9 — No baseline was captured

**What it looks like:** the system works, everyone thinks it's faster, and nobody can prove anything. The project dies at its first budget review.

**Why it happens:** capturing baselines is boring and has to happen before the exciting part.

**Early warning:** ask "how long does this take today?" and get an estimate rather than a measurement.

**Prevention:** measure during Step 1. Minutes per case (timed, not asked), cases per week, error rate, cost of an error, loaded hourly cost. **After you build, nobody remembers.**

---

## Failure 10 — Only one side of the ledger got measured

**What it looks like:** "this agent costs us $2,000 a day" and a cancellation decision.

**Why it happens:** the cost arrives on an invoice; the value has to be constructed.

**Early warning:** the conversation is about API spend.

**Prevention:** always compute both. The $2,000-a-day agent was preventing more than $2,000 a day of wrong-engineer dispatches. **Never present a cost without the matching benefit.**

---

## Failure 11 — The timeline only counted building

**What it looks like:** "live in eight weeks" becomes "live in six months," and the project loses political support somewhere in month four.

**Why it happens:** building is the visible part.

**Early warning:** the plan has a go-live date and no pilot phase.

**Prevention:** at a large bank, the technical build was six to eight weeks and trust took another four months. **Budget more time for trust than for building**, and say so up front. Being right about a long timeline beats being wrong about a short one.

---

## Failure 12 — Nobody talked to the person doing the work

**What it looks like:** the executive is delighted, the manager approved it, and the team quietly keeps using the old spreadsheet.

**Why it happens:** access to the doer requires going through people who'd rather you didn't.

**Early warning:** every requirement you have came from someone who doesn't do the job.

**Prevention:** three perspectives — the executive who pays, the manager who owns it, the person who does it. **The third determines whether it succeeds.** Make access to them a condition of the engagement.

---

## Failure 13 — No internal champion

**What it looks like:** everything is fine until the first thing goes wrong, then there's nobody in the room to defend it and it's quietly shelved.

**Why it happens:** the FDE assumes their own enthusiasm transfers.

**Early warning:** you can't name the person inside who wants this to work.

**Prevention:** find them in week one. Usually it's the person most frustrated by the current process. Give them ownership and visible credit.

---

## Failure 14 — Scope crept until nothing shipped

**What it looks like:** "while you're in there, could you also…" repeated eleven times. Month five, nothing is in production.

**Why it happens:** saying yes feels like service.

**Early warning:** the scope has grown and the timeline hasn't.

**Prevention:** "Yes, and that's a phase two — here's what it would take." Write it down and price it. **The ability to say no to scope creep is a named skill in this role**, not a personality trait.

---

## Failure 15 — It was handed over badly

**What it looks like:** the FDE leaves, something breaks, nobody knows how it works, and it gets switched off.

**Why it happens:** handover is the least interesting part and it's at the end when everyone's tired.

**Early warning:** there's no runbook and no named internal owner.

**Prevention:** documentation written for the person who'll inherit it, a runbook for common failures, logging so anyone can see what it did, and a trained internal owner before you go. FDE teams describe themselves as **zero-to-one** functions — the handover is the deliverable, not an afterthought.

---

## The pre-flight checklist

Run this before any build. Every "no" is a risk you should name out loud to the client.

**Process**
- [ ] I have watched someone actually do this work
- [ ] I have a process map they have corrected
- [ ] I asked "why is this step here?" against every step
- [ ] I found at least one undocumented rule
- [ ] I know what happens when it goes wrong today

**Design**
- [ ] Every step went through the three filters
- [ ] I have three buckets, not one
- [ ] Fixed rules are ordinary software, not prompts
- [ ] Hard rules sit in front of the model
- [ ] The person doing the job can still tell whether it worked
- [ ] Nobody has to open a different application

**Failure**
- [ ] I can name ten ways it breaks
- [ ] There is an explicit path for "the model isn't sure"
- [ ] The escalation gives a human enough to decide with
- [ ] I've considered hostile input if it reads text from outsiders
- [ ] Everything it does is logged

**Proof**
- [ ] I have 20+ real test cases with known answers
- [ ] I have a score, and I have read the failures
- [ ] I have baseline numbers, captured before building
- [ ] I can state the value as money in, cost out, or risk down
- [ ] I have costed the running cost honestly

**People**
- [ ] I know the executive, the manager and the doer
- [ ] I have a named champion
- [ ] I've told them the trust timeline, not just the build timeline
- [ ] There's a named internal owner for after I leave
- [ ] Scope is written down and changes get quoted

---

## The one-line summary of every failure above

> **They built before they watched, they gave too much to the model, they only planned for success, and they never proved what it was worth.**

Fix those four and you've eliminated most of the 95%.

---

**Next:** `13-evals-and-testing.md`
