# 13 — Evals & Testing: Proving It Works

*The most valuable technical skill in this role, and it starts with a spreadsheet.*

---

## Why normal testing doesn't work here

Ordinary software is **deterministic**: same input, same output, every time. Test it once and you know.

AI is **not**. Ask a model the identical question three times and you get three slightly different answers. Usually all three are fine. Occasionally one isn't.

So this doesn't work:

> "I tried it and it worked." ❌

Because if you only test the system a few times, **you will miss the rare cases where it falls over** — and the rare cases are exactly what loses you the customer. The refund agent worked correctly on almost every case. Almost.

What works instead:

> "It's right on 94% of 47 real historical cases. Here are the three it gets wrong and why." ✅

That second sentence is what gets a project approved. It's also, in practice, the sentence almost no one applying for these roles can produce.

---

## The method, in seven steps

### Step 1 — Take real examples out of the process

**Real ones.** Not ones you invented, because the ones you invent are all reasonable and reality is not.

Where to get them:
- Past support tickets, emails, claims, invoices, applications
- The ticket system, the shared inbox, the CRM export
- **Ask for them during the shadowing session** — "could you send me ten real recent examples, with what you decided?" Getting them later is much harder.

You need the **input** and the **known-correct answer**. Historical cases are ideal because a human already decided them, and their decision is your ground truth.

### Step 2 — Get 20–50 to start

Below 20 you're guessing. 30–50 is a solid working set. Serious production systems have hundreds, built up over time from real traffic.

**Start with 20. Add to it forever.** Every time the system fails in a new way, that case joins the set permanently.

### Step 3 — Deliberately include four kinds

This is where most people go wrong. A test set of 40 normal cases tells you almost nothing, because normal cases are the ones that already work.

| Bucket | What it is | Roughly |
|---|---|---|
| **Normal** | The everyday case | 50% |
| **Edge** | Rare but legitimate — the customer with two accounts, the refund exactly at the threshold, the foreign address | 25% |
| **Nasty** | Deliberately awful — empty, contradictory, hostile, wrong language, a scan of a fax | 15% |
| **Replays** | Cases the system has already failed on | 10%, growing |

The nasty bucket is the one people skip and the one that finds the real problems.

### Step 4 — Define what "correct" means, before you run anything

This is harder than it sounds and you must do it first.

Options, easiest to hardest:
- **Exact match** — the output must equal the expected value. Works for classification: which category, approve/reject, which department.
- **Contains the key facts** — the answer must include the right amount, the right date, the right name. Works for extraction.
- **Same decision, different wording** — the outcome matches even if phrased differently. Works for judgement tasks.
- **A human would accept this** — for drafting and summarising. Needs a rubric.

**Write the definition down before you test.** If you decide what "correct" means after seeing the results, you'll unconsciously grade to pass.

Also decide what counts as a *bad* failure versus a *tolerable* one. Wrongly rejecting a valid claim and wrongly flagging one for review are both "wrong," and one costs far more than the other. **Score them separately.**

### Step 5 — Run it across everything and count

Simplest possible version, and a completely valid one:

| # | Input | Expected | Actual | Pass? | Failure type |
|---|---|---|---|---|---|
| 1 | ... | Approve | Approve | ✅ | |
| 2 | ... | Reject | Approve | ❌ | Missed policy condition |
| 3 | ... | Escalate | Approve | ❌ | Overconfident on ambiguous input |

A spreadsheet with those columns is a real eval suite. Don't let anyone tell you it isn't.

**Run each case more than once.** Same input, three runs. If you get three different answers on the same input, **that instability is itself a finding** and you should report it.

### Step 6 — Read every single failure ⭐

**This is the part that matters and the part people skip.**

The score tells you *whether* there's a problem. The failures tell you *what* it is. You cannot get the second from the first.

Read them individually. Then group them:

```
FAILURE TYPES
├─ Missing information the model needed   → fix the retrieval / the inputs
├─ Instruction was ambiguous              → rewrite the instructions
├─ Model was confidently wrong            → add a cross-check or a guardrail
├─ Model should have escalated            → add the "unsure" path
├─ Input format broke it                  → handle it in code before the model
└─ The expected answer was actually wrong → fix your test set (this happens!)
```

That last one is real and common. Sometimes the historical human decision was the wrong one. When you find those, **tell the client** — you've just found an error rate in their current process, which is a finding worth money on its own.

### Step 7 — Fix, then re-run everything

Re-run the whole set, not just the failures. Fixes break things that were working. This is universal.

Track the score over time:

```
v1  →  62%  (baseline)
v2  →  78%  (added the company-card hard rule)
v3  →  84%  (rewrote step-4 instructions with examples)
v4  →  94%  (added escalation for missing attachments)
```

**That four-line progression is one of the most persuasive artefacts you can produce.** Put it in the audit. Put it in the interview.

---

## Guardrails vs. evals — the difference

People confuse these constantly.

| | **Eval** | **Guardrail** |
|---|---|---|
| Runs | Offline, against test data | Live, on real requests |
| Purpose | Measure how good it is | Stop something bad happening |
| Acts? | No — just reports a score | Yes — blocks, retries, escalates |
| When | Before you ship, and continuously | Every single request, forever |

**You need both.** The eval tells you the system is 94% right. The guardrail catches the 6% before it does damage.

### Guardrails worth having

**Input side**
- Is anything required missing? Reject before spending money on the model.
- Is this input suspiciously long or weird? Flag it.
- Does the text contain instructions aimed at the model? *(Prompt injection — assume it will be tried if the text comes from outside.)*

**Output side**
- Does the answer reference a customer/order/product that actually exists? Check against the database.
- Is the number within a plausible range?
- Does it break a hard rule? *(Never auto-approve above £500. Never send externally.)*
- Did the model express uncertainty? Route to a human.

**Behaviour**
- Rate limits — how many can it process before something is clearly wrong?
- A kill switch. **Always have a kill switch, and make sure the client knows where it is.**

---

## Using AI to grade AI ("LLM-as-judge")

For tasks with no single correct string — summaries, drafted replies, extracted reasoning — you can have a second model grade the first one's output against a rubric.

It's cheap, fast, and scales. It is also **wrong sometimes**, which is why:

> **Validate the judge before you trust it.** Take 20 cases, grade them yourself, grade them with the judge, and compare. If the judge disagrees with you more than about 5% of the time, fix the rubric before using it on anything.

And **never stop hand-checking a sample.** Automated scores drift away from reality quietly, and by the time you notice you've been shipping against a broken ruler for months.

---

## Then: the trust phase

Passing your evals does not mean people will use it.

At the large bank, the technical build was six to eight weeks and it took **four more months of pilots and testing** before advisors would actually rely on it.

That's not inefficiency. Anything that behaves slightly differently each time has to earn its way in — whether you're handing it to five thousand people or to five.

### How to run the trust phase

**1. Shadow mode.** The system runs alongside the human and produces its answer, but nothing it says takes effect. Compare its answers to theirs for a few weeks. Costs nothing, breaks nothing, and generates a huge test set for free. **Start here whenever you can.**

**2. Human-approves mode.** The system drafts, a person approves before anything happens. Most of the time saving, almost none of the risk.

**3. Automatic with sampling.** It runs on its own; a person spot-checks a percentage.

**4. Fully automatic.** Only for steps where you've earned it and the failure cost is low.

**Move a step down this ladder only when the numbers say you should**, and let the client see the numbers that justified the move.

---

## Watching it in production

Once it's live, you need to be able to answer "what did it do on Tuesday and why?"

**Log every decision:** the input, what it decided, why (if the model can say), how confident, whether it escalated, and what the human did afterwards.

**Track over time:**
- Volume processed
- Escalation rate *(a rising escalation rate is an early warning)*
- Human override rate *(if people keep overriding it, it's wrong or they don't trust it — find out which)*
- Time per case, before vs. after
- Cost per case
- Any case a human had to fix afterwards → **add it to the test set**

**The single best production habit:** every failure in production becomes a permanent test case. The set only grows. Over a year your eval suite becomes the most valuable asset in the whole project.

---

## Starting checklist

- [ ] I have 20+ real historical cases with known answers
- [ ] They include normal, edge, nasty and replay cases
- [ ] I wrote down what "correct" means before running anything
- [ ] I separated expensive failures from cheap ones
- [ ] I ran each case more than once and checked for instability
- [ ] I have a score
- [ ] **I read every failure individually**
- [ ] I grouped them into failure types
- [ ] I fixed and re-ran the whole set
- [ ] I have a version history of the score
- [ ] There are guardrails for the failures I can't fix
- [ ] There's a kill switch and the client knows where it is
- [ ] Every production failure gets added to the set

---

## Don't over-engineer this

There are excellent eval tools — Promptfoo, LangSmith, Langfuse, Braintrust, DeepEval. Use them when a spreadsheet stops coping.

But understand what they are: **nicer spreadsheets**. What makes an eval valuable is not the tooling. It's having real cases with real answers, and reading the failures with your own eyes.

Thirty rows in Google Sheets, honestly scored, beats a beautiful eval framework with made-up test data every single time.

---

**Next:** `14-roi-and-measurement.md`
