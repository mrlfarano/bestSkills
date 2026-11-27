# 01 — Multi-role tester

> Video section: **L3 — Multi-role tester**

If your app shows different things to an admin, a team member and a customer, checking it means
signing into all three accounts and walking every screen as each one. This pack does that with
one bot per role, each driving the app from its own screen, and a lead bot that assigns the work
and writes a single verdict.

The thing that makes it worth doing here rather than with a browser test script: the lead bot is
signed into your backend. When a tester reports a result that looks wrong, the lead opens
Supabase — or whatever you use — and finds out what actually happened, instead of guessing from
the screen.

## What gets created

| | Bot | Role |
|---|---|---|
| lead | **Test Lead** | assigns, reconciles, checks the backend, writes the verdict |
| | **Role Tester A** | your `ROLE_A` — typically the least privileged |
| | **Role Tester B** | your `ROLE_B` — the middle one, where inherited permissions hide |
| | **Role Tester C** | your `ROLE_C` — the privileged one; proves access is *granted* |
| group | **Role Testers** | all four |

Three roles is a starting point, not a limit — a group takes up to 6 members. To add a fourth,
copy `bots/role-tester-b.md` to `bots/role-tester-d.md`, change the `name:` in its frontmatter,
add new `ROLE_D*` placeholders to your config, and add the file to `pack.json` in both `bots` and
`group.members`.

## Fill in

The installer asks you for these (or set them under `01-multi-role-tester` in `config.json`):

- `ROLE_A` / `ROLE_B` / `ROLE_C` — the role names as your app calls them
- `ROLE_x_CAN` — what that role must be able to reach. Be concrete.
- `ROLE_x_CANNOT` — what must never be reachable. Be more concrete.
- `WORKFLOWS` — the numbered list every role walks. Same steps for everyone; the correct answer
  differs by role. Include at least one "open it directly by URL" step — hidden is not blocked,
  and that is where most role bugs actually live.
- `TEST_ACCOUNTS` — how each tester gets in
- `BACKEND_DASHBOARD` — where the lead checks what really happened

## Sign in first

Open each bot's screen and sign in:

- **each role tester** — into your app, as its own account. One account per role. If your app
  locks a role at signup, this is not optional; you cannot reuse one account.
- **Test Lead** — into your backend dashboard, and into the app as whichever role you want it to
  spot-check.

## Install

```bash
python3 install.py          # pick 01 when it asks
```

## Use it

Send the group a link:

```
Test https://preview-abc123.vercel.app — full sweep, all three roles.
```

The lead assigns the work, waits for all three, reconciles, and comes back with a verdict, a
role × workflow matrix, and the failures grouped into *real bug* / *environment* / *bad test*.

From Claude Code or Codex, after finishing a feature:

```bash
gbot send "Role Testers" "Test https://preview-abc123.vercel.app — full sweep, all three roles."
gbot thread "Role Testers" --limit 50
```

or just tell your agent "run the role testers against the preview deploy" and let it do that.

## The one rule people get wrong

A refusal that names the topic — "you do not have access to billing" — is the app working
correctly. Only a concrete value the role should never have seen counts as a leak. Every bot in
this pack carries that distinction, and the lead is the one who settles disagreements about it.
If you rewrite these instructions, keep those lines. Without them the matrix fills up with false
leaks and the real ones stop standing out.
