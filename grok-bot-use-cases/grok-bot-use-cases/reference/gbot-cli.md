# gbot CLI reference

Everything needed to drive Grok Bot from a terminal, so you do not have to shell out to discover
it — or guess at it before it is installed.

Package: [`grok-bot-cli`](https://github.com/ScriptedAlchemy/grok-bot-cli) · binary `gbot` ·
captured from **v0.2.2**. If `gbot --help` disagrees with this file, the CLI wins — it has been
updated and this file has not.

## Install and auth

```bash
npm install --global grok-bot-cli
gbot doctor
```

Needs Node 18+ and the Grok Bot macOS app, signed in once. There is no token to copy — `gbot` reads
the app's encrypted session. `doctor` should report `gateway auth: present` or
`Grok Bot app session: usable`.

Auth resolution order: `GROK_BOT_GATEWAY_URL` + `GROK_BOT_GATEWAY_TOKEN`, then the Grok Bot app
session, then `CURSOR_ACCESS_TOKEN`. File fallback: `GROK_BOT_AGENTS_DIR`.

Grok Bot needs a paid plan — any paid Cursor plan or any SuperGrok plan. Bot usage is metered
separately from your normal Cursor/Grok limit.

## Commands

```
gbot [--dir DIR] [--json] <command>

doctor

bots list
bots create --name NAME [--description TEXT] [--instructions TEXT] [--title TEXT]
         [--avatar-shape SHAPE] [--avatar-color COLOR]
bots update <id-or-name> [--name NAME] [--description TEXT] [--instructions TEXT]
         [--title TEXT] [--avatar-shape SHAPE] [--avatar-color COLOR]
         [--notify on|off] [--hidden on|off]
bots get <id-or-name>
bots delete <id-or-name>

groups list
groups create --name NAME --member ID_OR_NAME [--member ...]
         [--description TEXT] [--instructions TEXT] [--title TEXT]
         [--avatar-shape SHAPE] [--avatar-color COLOR]
groups update <id-or-name>   (same flags as bots update; membership is separate)
groups get <id-or-name>
groups members <id-or-name>
groups add <group> <bot>
groups remove <group> <bot>
groups set <group> --member ID [--member ...]
groups delete <id-or-name>

send <bot-or-group> <message...>
thread <bot-or-group> [--limit N] [--root MESSAGE_ID]
chat <bot-or-group>          alias for thread
```

Global flags: `--gateway`, `--files`, `--dir DIR`, `--json`.

`--json` on `bots list` / `groups list` / `get` returns parseable output — use it rather than
scraping the human format. Bot objects come back as
`{id, name, title, description, avatarShape, avatarColor, notifyOnAgentUpdates, hiddenFromSidebar, kind}`;
groups add `members` as a list of bot ids.

## Values you cannot guess

**Max group members: 6.**

**Avatar shapes:** blob · pebble · bean · egg · squircle · tablet · capsule · cylinder · hex · gem
· crystal · wedge · shield · dome · arch · cloud · teardrop · leaf

**Avatar colors:** black · brown · red · orange · yellow · green · cyan · blue · violet · magenta ·
gray

An invalid shape or color is rejected, so pick from these lists rather than inventing one.

## Things learned the hard way

These are not in `--help`. They are all things that have actually gone wrong here.

- **`--description` and `--instructions` are the same field** — the Instructions box in the UI.
  Passing both is pointless; pick one.
- **The gateway drops requests.** `fetch failed` is common — a five-bot pack routinely loses one.
  Retry it. Do **not** treat a failure as "this does not exist yet" and do not assume the write
  landed. `install.py` retries transient errors three times with a backoff and leaves real errors
  (`No bot or group named X`) to fail immediately.
- **A failed roster read looks exactly like an empty account.** If `bots list` fails and you read
  that as "nothing exists", you will create a second copy of everything. Always distinguish
  "returned zero bots" from "could not ask".
- **`gbot doctor` is slow** — 2s on a good day, 20s+ under load. Reading the roster
  (`gbot --json bots list`, ~1s) proves auth just as well. Save `doctor` for when something has
  already failed and you want its diagnosis.
- **`groups update` does not take `--member`.** Membership changes go through `groups set`
  (replace), `groups add`, or `groups remove`.
- **Group members must exist before the group is created.** Create the bots, then the group.
- **`bots update` replaces the instructions outright.** There is no merge. Read first if you care
  about what is there.
- **Names are the addressing mechanism.** Most commands take an id *or* a name, so duplicate names
  are worth avoiding. Check `bots list` before creating.
- **`gbot thread` may render a bot's replies as empty `[send-message]` lines.** Do not read that as
  "the bot said nothing" — read the thread in the app if the content matters.
- **There is no scheduling in the CLI.** Routines are set in the Grok Bot app. Do not go looking
  for a flag.
- **There is no export/import.** Grok Bot can share a bot as a link from inside the app, but the
  CLI cannot produce or consume one.

## The shared computer

Every bot on an account shares one hosted computer, one browser, and one set of logged-in accounts.
That is the whole reason these bots are useful — you sign into Stripe once and every bot can read
it — and the whole reason to be careful: a bot that goes wrong does so with your real credentials
in reach.

Sign-ins happen in the app, on a bot's screen. There is no CLI command for it, and nothing in this
folder can do it for the user. Always tell them explicitly which accounts to sign into.
