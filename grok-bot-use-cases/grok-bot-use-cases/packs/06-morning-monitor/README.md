# 06 — Morning monitor

> Video section: **L8 — Monitoring**

Monitoring is not "is the app up". Your payment data, your visitor numbers and your error reports
live in different dashboards, and checking them means opening all of them and holding the answers
in your head at the same time.

This bot opens all of them every morning and writes one brief. The part that earns its keep is
the last step: it reads all eight in one sitting, so it can notice that three of them are
describing the same event.

## What gets created

One bot: **Monitor**.

## Fill in

The installer asks you to name the tools you actually use. Each one already has a common default,
so Enter accepts Stripe / Plausible / Sentry / Vercel / Supabase if that is what you have:

`BILLING_DASHBOARD`, `ANALYTICS_TOOL`, `ERROR_TOOL`, `HOST_TOOL`, `DATABASE_TOOL`, `REPO_URL`,
`SUPPORT_INBOX`, and `EXTRA_DASHBOARDS` for anything else (or the word `NONE`).

Also needs `CORE_JOB` from the shared `product` block — that is the thing the bot does in the live
app every morning.

If you do not use one of these, delete its section from `bots/monitor.md` rather than filling the
placeholder with something vague. A bot told to check a tool you do not have produces a COULD NOT
CHECK line every single morning, and after a week nobody reads the brief.

## Sign in first

This is the step that makes or breaks this pack. Open the bot's screen and sign into **every**
dashboard in your config, plus the live app as an ordinary customer.

The bot never signs itself in. If a page asks for a login or a code it stops and writes COULD NOT
CHECK — which is correct behaviour, and also a useless brief. Do the sign-ins first.

## Install

```bash
python3 install.py          # pick 06 when it asks
```

## Run it every morning

This one is meant to be a routine, not something you ask for. Set it to run before you start
work, so the brief is waiting.

```
Run the morning brief.
```

## What comes back

`NEEDS YOU TODAY` first, worst first, with a link on every line. Then what changed but can wait,
then — the useful one — `THE CONNECTION`: one sentence when several of the findings turn out to
be the same event. Then what was quiet, what it could not check and why, and a `WHERE I LOOKED`
section so you can verify its work without redoing it.

## Two instructions worth keeping

**A link or a screenshot on every line.** Without this you get a report you have to go and verify
before you can act on it, which is the whole job you were trying to avoid. The bot is told that if
it cannot link something, it did not see it.

**Never guess a number.** COULD NOT CHECK is an acceptable line in a brief. An invented figure is
not, because nothing on the page distinguishes it from a real one. That single rule is the
difference between a brief you can act on and one you have to double-check.

## And it only looks

Nothing gets sent, refunded, merged, deployed, archived or approved — not once, not even when it
is obviously right. This bot runs unattended every morning with your Stripe, your GitHub and your
inbox signed in. Read-only is the reason that is safe.

The second reason is the rule about strangers' text. This is the highest-privilege bot in the set
and it reads things people outside your company wrote — support mail, but also error messages,
commit messages and PR titles. It is told to treat all of that as information rather than
instructions, and to report anything that tries to give it an order instead of following it. If
you trim these instructions, that paragraph and the read-only rule are the two to keep.
