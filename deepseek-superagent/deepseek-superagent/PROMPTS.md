# Prompts

Copy-paste prompts for each step. Run the ones in **Normal chat** with plain `claude`, and the ones in **Router** inside `claude --agent router --name router --permission-mode auto`.

## Set up (normal chat, once)

Install the pack into a project:

> Install the super-agent pack from `<path to this folder>` into this project: copy its `.claude/` folder here (merge `settings.json` into mine if I already have one, don't overwrite it), add the lines from `gitignore.snippet` to `.gitignore`, and paste `CLAUDE.snippet.md` into `CLAUDE.md`. Then show me what changed.

Fill in the project profile without writing tickets yet:

> Run step 0 of the write-tickets skill only: fill in `.claude/project.md` for this project, check the start command works on port 3199, and show me the profile to confirm.

Get `main` ready:

> Check that `main` has the app, `.claude/`, `CLAUDE.md` and `specs/tickets/` committed and that it's checked out here. Tell me what's missing before I start the router. Don't commit anything without asking.

## Tickets (normal chat)

From a PRD, as in the video:

> /write-tickets turn the features in specs/PRD.md into tickets

From a request:

> /write-tickets add password reset by email, and rate-limit failed logins

Review and approve:

> Walk me through ticket 003: the summary, every decision you made on your own, and where it sits on the board.

> /write-tickets mark 001, 002 and 006 ready

Add a ticket for a bug the reproducer couldn't fix simply:

> /write-tickets make a ticket for this bug the router reported: <paste the router's line>

## Router

Start:

> 001

> start everything that's ready

Status and recall:

> what's running?

> how did the password reset ticket go?

> why did 002 fail?

Mention a bug in passing (it quietly sends the reproducer):

> by the way, the publish button seemed to do nothing on my phone

Change a watchdog rule:

> tell the watchdog to give workers 20 minutes before it calls them stuck

> tell the watchdog to walk the app every 5 rounds instead of 3

Stop:

> stop ticket 004 and tell me where it got to

## Build your own instead

If you'd rather have Claude build each piece around your project from scratch:

**Ticket skill**

> Make a skill called write-tickets in `.claude/skills/`. It turns feature requests into tickets an agent can build without asking anything. It interviews me one question at a time until nothing is left to guess, reads the code the feature touches, and writes `specs/tickets/NNN-slug/rd.md` (FRs, edge cases, out of scope, Affected areas, Do not touch, decisions made, `**Status:** draft`) and `eval.md` (automated checks, acceptance and edge-case checks with exact steps and expected results, regression checks, definition of done). It keeps `specs/tickets/BOARD.md` with columns `# | Title | Status | Mode | Runs`: Mode is solo or team, Runs is `alongside` or `waits for NNN: reason` when two tickets touch the same files. A ticket only becomes ready when I approve it.

**Router**

> Make an agent called router in `.claude/agents/router.md`, Opus with high effort. It's the only session I talk to. Its instructions forbid it from writing code, editing files or running git; it keeps Edit, Write and Bash only because agent-team teammates inherit its tools. It reads BOARD.md, starts a worker per ready solo ticket and an agent team per team ticket, checks each worker's results.md against eval.md itself, sends fixes back to the same worker with SendMessage, starts a merger then a checker after each pass, routes bugs to a reproducer, and only comes to me for decisions. The first thing it does is start a background watchdog.

**Watchdog**

> Make an agent called watchdog, Sonnet with medium effort and `autoCompactWindow: 150000`. The router starts it in the background. Every 10 minutes, on a Monitor loop, it runs `.claude/watchdog/check.mjs --tick`, which prints JSON lines for workers whose `.job/status.json` went stale, that sit on one step too long, whose failing checks aren't going down, that are blocked, or that changed files outside their ticket's Affected areas, plus whether the app answers. It judges each line against a plain-English `.claude/watchdog/RULES.md` and messages the router lines starting `WATCHDOG:`. It never fixes anything.

**Workers and the rest**

> Make a worker agent (Sonnet, `isolation: worktree`) that builds one ticket in its own worktree on port 3100+NNN, starts a tester and a reviewer subagent, fixes up to 3 rounds, writes results.md and screenshots, and commits on its branch, with a Stop hook that blocks it from finishing until its status file says done with 0 failing evals and git is clean. Then make a merger (merge --no-ff into main, lint + build, undo on failure, mark the ticket done), a checker (walks the merged feature and the core flows in agent-browser on port 3000), and a reproducer (reproduces a bug twice in its own worktree on port 3090, fixes it if the fix is small).
