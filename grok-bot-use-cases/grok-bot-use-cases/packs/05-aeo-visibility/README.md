# 05 — AEO visibility

> Video section: **L7 — AEO**

People used to find your product by searching Google. Now a lot of them ask an AI what to use and
pick from the handful of names it says back. With Google you can search and see where you rank.
With an AI answer there is no ranking to look at — you have to go and ask.

This bot asks ChatGPT, Claude, Perplexity and Grok the questions a real customer would ask,
records who got named and in what order, and reports whether you came up at all.

## What gets created

One bot: **Visibility**.

## Fill in

The installer asks you for these (or set them under `05-aeo-visibility` in `config.json`):

- `AI_TOOLS` — one per line, name and URL. Drop any you do not care about.
- `QUESTIONS` — the questions a real customer would type. **None of them may name your product.**
  Write them as somebody with the problem, not as somebody who knows the solution: "how do I stop
  chasing clients for unpaid invoices" beats "best invoicing app".

Four to eight questions is the right number. Keep the exact same list every run — the whole value
is in comparing this month against last month, and a changed question set destroys that.

## Sign in first

Open the bot's screen and sign into ChatGPT, Claude, Perplexity and Grok. Do this before the
first run. Add GitHub, and clone the repo to `REPO_PATH`, if you want it to fix what it finds.

The bot is explicitly told never to sign in and never to create an account. If it hits a login
wall it writes BLOCKED and moves on — so if you skip this step you get a report full of BLOCKED
rather than a bot working around it.

## Install

```bash
python3 install.py          # pick 05 when it asks
```

## Use it

```
Run the full set — every question in every tool.
```

You get one block per question per tool: what got named and in what order, whether you were in
there, the reason the tool gave, the sources it cited. Then a scoreboard, the names that keep
winning, and — the part worth reading — what those names have that you do not, each with a link
to where the bot saw it.

Monthly, as a routine. Same questions every time.

## Then it fixes it

Measuring is half the job. The other half is the [`aeo`](../../.claude/skills/aeo) skill, which
ships a runnable on-site audit, a chunk-extractability linter, a prompt-set generator and a
citation-scoring harness — so a change gets measured before and after rather than asserted.

**Give the bot the skill:** upload the skill folder into the chat and ask the bot to add it. After
that, ask it to fix what it found and it will run the audit, make the changes on a branch, re-run
the skill's checks, and open a pull request with the before/after numbers in the body. You merge —
it never pushes to your default branch and never deploys.

For that you also need GitHub signed in on the bot's computer and the repo cloned to `REPO_PATH`.

If you would rather keep the two halves separate, just ask it to measure. It writes the same
report with `MEASURED ONLY`, and the `FOR CLAUDE CODE` section is what your coding agent needs.

The four failures the skill is built around are worth knowing before you read your first report,
because your gap is almost always one of them: the crawler never got usable text; the text was
retrieved but not extractable as a standalone answer; you are extractable but nothing corroborates
that you are a real option; or nobody measured, so the "improvements" are vibes.

### What it will not do to make you rank

It will not invent a capability you do not have, a customer count nobody measured, or a comparison
you cannot support — being cited for something untrue is worse than not being cited. It will not
change pricing, product claims or legal text. And it will not go and get you mentioned anywhere:
no posting, no reviews, no directory submissions, no forum answers. Corroboration off-site is
earned by people, not manufactured by a bot.

## The rule that makes the number mean something

**Never name your product in a question.** Ask an AI about your product by name and it will tell
you about it — that measures nothing. The people you are trying to reach have never heard of you.
The bot is told to strip your name out of any question that contains it, and to say in the report
that it did.
