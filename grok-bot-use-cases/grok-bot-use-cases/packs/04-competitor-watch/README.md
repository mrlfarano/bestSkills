# 04 — Competitor watch

> Video section: **L6 — Competitor analytics**

Reading a competitor's pricing page tells you what they claim. Opening their actual product tells
you how the feature really works — how many steps, what it asks for, where it is worse than
yours. That second thing needs an account, and it needs the same account to still be there next
month so you can tell what changed.

That is what makes this a Grok Bot job rather than a search: the bot stays signed into those
products on the shared computer, so every run is a comparison against the last one.

## What gets created

One bot: **Competitor Watch**.

## Fill in

The installer asks you for these (or set them under `04-competitor-watch` in `config.json`):

- `COMPETITORS` — one per line: name, URL, and whether you have an account. Be honest about which
  ones you do not have access to; the bot labels those results rather than guessing at them.
- `WATCH_FOR` — the parts of their product you actually care about. Without this you get a
  general survey; with it you get an answer.

Also needs `CORE_JOB` from the shared `product` block — the bot does that same job in each
competitor and counts the steps.

## Sign in first

Open the bot's screen and sign into:

- each competitor you want it to see properly — a free tier or trial account is fine
- your own product, so the comparison is against something real rather than remembered

The bot is explicitly told never to create an account, start a trial or enter a card itself. If
you want it inside a product, you sign it in.

## Install

```bash
python3 install.py          # pick 04 when it asks
```

## Use it

```
Full sweep — all competitors. Focus on how they handle unpaid invoice reminders.
```

or, once it has a baseline:

```
What changed since last month?
```

You get, per competitor: what it does, the same job done in theirs and in ours side by side with
step counts, what they have that we do not (described by what it *does*, not by its name),
pricing, and what changed since the last run. Then a "what this means for us" section ordered by
what would actually cost you a customer — and a "not worth copying" section, which is usually the
more valuable half.

Worth running monthly as a routine rather than on demand. The change list is the point, and it
only exists if there is a previous run to compare against.

## The rules that keep it honest

- **No accounts, no trials, no cards.** It uses what you signed it into. Anything else is
  reported as public-pages-only.
- **Blocked is a result.** No CAPTCHA solving, no retrying past a block, no changing wording to
  get around one.
- **Nothing gets changed in anybody's product.** No posts, no reviews, no tickets, no settings.
- **"Their pricing page says X" and "they have X" are different sentences.** The bot is told to
  write whichever one is true.
