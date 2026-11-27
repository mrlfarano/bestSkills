# 07 — The company

> Video section: **L9 — Role building**

Building the product is one job. Telling people it changed, fixing the help pages the change made
wrong, and checking a new person can still get through it are three more — and they only work if
they happen in that order, each one starting from what the last one actually did.

This pack is four departments in one group chat. You talk to Product. Product decides what gets
built, hands the work down the chain, and reports back.

## What gets created

| Bot | Job |
|---|---|
| **Product** | Decides what gets built next. Runs the round. The one you talk to. |
| **Marketing** | Changelog line, customer email, and a post for people who have never heard of you. |
| **Support** | Finds every help page the change made wrong, and rewrites it. |
| **Growth** | Walks the first hour as a new person and writes the welcome message. |
| group **The Company** | All four. |

The chain:

```
Product decides → a human builds it → Marketing tells people → Support fixes the help pages
→ Growth checks a new person gets through → back to Product
```

Note that "a human builds it" is a real step. Product decides; it does not write code.

## Fill in

Almost nothing — just the shared questions about your product, plus where they keep working files
(Enter accepts `/workspace`).

`CORE_JOB` matters most here — it is what Growth measures the first hour against.

## Sign in first

Nothing is strictly required. These bots work from what they are given, and the group instructions
explicitly say nobody signs into anything.

Optionally, sign Support into your docs site and Growth into a place it can sign up, if you want
them working against the real thing rather than from a description.

## Install

```bash
python3 install.py          # pick 07 when it asks
```

If you also installed pack 02 you will have both a **Support Desk** (works the inbox) and a
**Support** (fixes the docs). Different jobs, both fine to have. Use `--prefix` if the two names
bother you.

## Use it

Send the group the task and let Product take over:

```
We shipped automatic payment reminders — three chasers at 3, 7 and 14 days, on by
default, per-client toggle on the client page. Run the round.
```

Product decides what that means for each department, hands it down one at a time, and comes back
with one summary: what happened, what is waiting on you, what is still open.

## Why the handoff format matters

Every department finishes with the same six lines — WHAT I FOUND, WHAT I ASSUMED, WHAT I DID,
WAITING ON A HUMAN, STILL OPEN, FOR THE NEXT ONE.

This is not bureaucracy. Bots in a group cannot see each other's work; the next department gets
only what the last one wrote down. WHAT I ASSUMED and FOR THE NEXT ONE are the two that actually
do the work: the first stops a guess from travelling down the chain as a fact, and the second
forces the specifics — the numbers, the names, the exact quotes — to be carried across rather
than summarised away.

If you edit these bots, keep the six lines identical across all four. The moment one department
uses a different shape, the chain stops being readable.

## And nothing goes out

Every department drafts; a person sends. Nothing is emailed, posted or published by a bot, and no
bot in this group signs into anything — including when another bot in the group asks it to.
