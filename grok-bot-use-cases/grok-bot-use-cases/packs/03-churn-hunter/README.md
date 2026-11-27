# 03 — Churn hunter

> Video section: **L5 — Churn**

Your database and Stripe can tell you *who* left. Neither can tell you *why*. The reason is
usually something small enough that it looks completely fine to you — because you built it and
already know what the button does.

This bot creates a fresh account and goes through your product without that knowledge, and
reports every point where a new person would give up.

## What gets created

One bot: **Churn Hunter**.

## Fill in

The installer asks you for these (or set them in `config.json`):

- `PRODUCT_URL`, `PRODUCT_PITCH` and `CORE_JOB` from the shared `product` block. `CORE_JOB` is
  the one thing a new user has to reach for the product to have worked — get this right, because
  everything the bot does is measured against it.

Under `03-churn-hunter`:

- `SIGNUP_URL` — where a brand new person lands
- `KNOWN_DROPOFFS` — where your data says people stop, if you know. Write "unknown — find them
  yourself" if you do not; the bot works either way.

## Sign in first

**Nothing.** This is the one pack where you do not sign the bot into anything. It has to start
signed out, in a clean browser, or the whole exercise is worthless.

If your signup needs a working inbox for confirmation, give the bot a throwaway address it can
open in the browser, and say so in the task.

## Install

```bash
python3 install.py          # pick 03 when it asks
```

## Use it

```
Go through the product as a new user. Get as far as you can toward sending a first
invoice. Report everywhere you would have quit.
```

You get the findings ordered by how likely each one is to make somebody close the tab, each with
a screenshot, plus a "still fine" list so you do not fix the wrong thing, plus one nomination for
the single thing to fix first.

Run it again after each round of fixes. The second run finds different things, because the first
set of walls stopped being walls.

## Why it works and how to keep it working

The instruction that does the work is the one telling the bot to record every hesitation
*before* resolving it. Once you have worked out what a confusing button does, you cannot
un-know it — and that is precisely the knowledge that makes your own testing useless.

The bot is also told, explicitly, that "nothing was confusing" is a real and useful answer. Keep
that line. Without it you get a padded list of invented friction, and a report where everything
is a problem tells you nothing about what to fix.
