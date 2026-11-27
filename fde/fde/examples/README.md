# Worked Example — Northgate Property

*A complete, filled-in audit. This is what "good" looks like.*

---

## Why this exists

The `templates/` folder gives you blank forms. Blank forms assume you've seen a filled one. Most people haven't — so they sit down to write their first process map, don't know what belongs in it, and stall.

This folder is one audit, done properly, end to end, on a realistic business. **Read it before you do your own.** Then keep it open beside you while you work.

---

## The business

**Northgate Property** — an independent letting agency. 22 staff across two branches, managing about 1,400 rental properties.

**The process audited:** maintenance request triage. When a tenant reports something broken, someone has to work out what it is, how urgent it is, which contractor to send, whether the landlord needs to approve it, and what to tell the tenant.

**Why this process:** three people do it all day, roughly 180 requests a week, every request arrives as messy free text, and getting it wrong costs real money. That's the volume-plus-judgement shape from Step 0 of the method.

> This business is fictional, but every element in it — the numbers, the undocumented rules, the dead step, the objections — is modelled on patterns that recur in real audits. It is meant to be representative, not to be cited as a real case.

---

## The four files

Read in this order. Each maps 1:1 to a template.

| # | File | Template it fills | What it shows you |
|---|---|---|---|
| 1 | `01-worked-process-map.md` | `../templates/process-map-template.md` | What a real observation session produces |
| 2 | `02-worked-decision-matrix.md` | `../templates/ai-vs-human-decision-matrix.md` | How the three filters get applied for real |
| 3 | `03-worked-eval-set.md` | `../templates/eval-test-set-template.md` | What 24 real test cases look like, with the failures read |
| 4 | `04-worked-audit-report.md` | `../templates/audit-report-template.md` | The finished deliverable |

---

## Teaching notes

Throughout the files you'll see:

> **📝 TEACHING NOTE**
> Why this entry is written the way it is, and what a beginner usually gets wrong here.

These are not part of the audit. **Delete them from your own version.** They exist to show you the reasoning behind an entry, not just the entry.

---

## The headline result, so you know where it's going

```
Process cost today          : £55,400/year
Free saving, no software    : £6,400/year   (one dead step, deletable this week)
Gross staff-time saving     : £26,300/year
  presented, halved         : £13,200/year   <- deliberately conservative
Errors avoided              : £9,500/year
TOTAL PRESENTED VALUE       : £22,700/year
Cost to run                 : £2,900/year + £12,000 build
Payback                     : ~7 months
The hard money              : a 4th property manager hire, deferred
```

**Note the shape of that.** The single biggest "quick win" — £6,400/year — requires no AI at all. It's a step that someone set up in 2021 for a report nobody reads any more. That is extremely typical, and it's why the audit is worth doing even for a business that never automates anything.

---

## The five things this example is really teaching

1. **The undocumented rules are the whole game.** Three were found here. One of them (the Ashworth rule) would have caused a legal problem within weeks if the system had been built without it.

2. **The split is never all-or-nothing.** Twelve steps became: 4 ordinary software, 1 fully automatic AI, 5 AI-with-approval, 1 fully human, 1 deleted.

3. **A dead step is free money.** Always look for it, always lead with it.

4. **Hours saved aren't money until you name the conversion.** Here it's a deferred hire. Without that sentence the whole business case is soft.

5. **The numbers get halved before they're presented.** Deliberately. You want to beat your estimate, not defend it.

---

## How to use this

**Before your first audit:** read all four files start to finish. An hour.

**During your first shadowing session:** have `01` open on your phone. When you're unsure whether something is worth writing down, look at what got written down here.

**When you're stuck writing yours:** find the equivalent section here and copy the *structure*, not the content.

**Do not copy the numbers, the rules, or the findings into your own audit.** They're a different business. The only thing transferable is the shape.

---

**Start with:** `01-worked-process-map.md`
