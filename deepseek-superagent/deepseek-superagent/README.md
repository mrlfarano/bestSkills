# One agent for all your tasks: DeepSeek's super-agent in Claude Code

DeepSeek's super-agent idea, built as Claude Code agents, a skill and two scripts you can drop into any project. You talk to one session, the **router**. It never builds anything itself. It hands each ticket to a **worker** in its own context window and git worktree, checks what comes back against the ticket's evals, merges it, has it checked in a real browser, and only comes to you when there's a choice to make. A background **watchdog** catches agents that go quiet, loop or drift.

Project agnostic: nothing assumes a stack. The first run of `/write-tickets` reads your project and fills in `.claude/project.md` (install, lint, build and start commands, test accounts, core flows), and every agent reads that file. You need git, Node 20+ (for the two scripts) and Claude Code. The browser checks need [agent-browser](https://github.com/vercel-labs/agent-browser) and apply to web apps; for an API or CLI the profile says so, and every agent uses `curl` or command checks instead (the profile's commands can be `none`, and agents skip those steps).

---

## The idea (video: Layers 1–3)

- **The attention limit.** You can keep track of about 3–5 sessions at once. Past that you forget which session is doing what. So instead of many sessions, you work with one.
- **Two levels.** The **router** talks to you and hands out work. **Workers** do the work, each in its own context window, so details from different tasks don't mix. A worker reports to the router, and the router tells you. Unlike a lead agent, the router never splits a task into steps; it only tracks workers and hands out tickets.
- **Why not one session with subagents?** DeepSeek ran both five times. The router + workers setup's slowest tasks took 15.7 min; the single session's took 29.5. A single session does two jobs at once (talking to you and doing the work), so every message interrupts it, and even when told to use subagents it often does the work itself. Here the router's instructions forbid it from doing any work.

```
        you
         │  (only decisions and real problems)
         ▼
      router  ◀──────── WATCHDOG: … ──────── watchdog (background, every 10 min)
   (opus, high)                              check.mjs + RULES.md, browser walk
         │
   ┌─────┼──────────────┬──────────────┬──────────────┐
   ▼     ▼              ▼              ▼              ▼
 worker  worker   team (teammates)   merger ──▶ checker      reproducer
 (solo,  (solo,   (team ticket,      (lint +    (browser,    (bug → repro 2× →
 own      own      main checkout,     build,     core flows)  small fix on its
 worktree) worktree) contract.md)     marks done)             own branch)
   │
   ├─ tester   (runs every eval.md check, screenshots)
   └─ reviewer (diff vs rd.md)
```

## What's in here

```
README.md                      this file
CLAUDE.snippet.md              a section to paste into your project's CLAUDE.md
PROMPTS.md                     prompts for every step, including the ones from the video
gitignore.snippet              lines to add to your .gitignore
.claude/
├── README.md                  the run guide and shared contract every agent follows
├── project.md                 your project's profile (ships empty; /write-tickets fills it in)
├── settings.json              turns on agent teams, denies git push and reading .env
├── skills/
│   └── write-tickets/SKILL.md /write-tickets   features → rd.md + eval.md + BOARD.md   (video: Tickets)
├── agents/
│   ├── router.md              the only session you run. Opus, high effort             (video: Setting up the router)
│   ├── watchdog.md            background monitor. Sonnet, medium, compacts at 150k
│   ├── worker.md              builds one solo ticket in its own worktree. Sonnet
│   ├── tester.md              runs every check in eval.md (started by the worker)
│   ├── reviewer.md            reviews the diff against rd.md (started by the worker)
│   ├── teammate.md            one member of an agent team for a team ticket
│   ├── merger.md              merges into main, lint + build, marks the ticket done
│   ├── checker.md             walks the merged feature + core flows in the browser
│   └── reproducer.md          reproduces a bug, fixes it if the fix is small
├── hooks/
│   └── worker-finish-gate.mjs a worker can't stop until its evals pass and git is clean
└── watchdog/
    ├── check.mjs              the script the watchdog runs every round
    └── RULES.md               the watchdog's rules, in plain English; edit any time
```

---

## Install

1. **Copy `.claude/` into your project's root.**
   ```bash
   cp -R .claude /path/to/your-project/
   ```
   `.claude/` is a hidden folder: in Finder press `Cmd + Shift + .` to see it. If your project already has a `.claude/settings.json`, merge the `env`, `worktree` and `permissions` blocks into it instead of overwriting it. If it already has a `.claude/README.md`, add this one's content to it (every agent reads that path).
2. **Add the ignore lines** from `gitignore.snippet` to your `.gitignore` (`.job/` and `.claude/worktrees/`).
3. **Paste `CLAUDE.snippet.md`** into your project's `CLAUDE.md` (run `/init` first if you don't have one).
4. **Install agent-browser** (web apps only): `npm i -g agent-browser && agent-browser install`.
5. **Commit it all to `main` and check out `main`.** Workers branch from the commit you have checked out (`worktree.baseRef: "head"` in `settings.json`; without it Claude Code branches from `origin`'s default branch, which never gets your tickets because `git push` is denied). So anything not committed on your local `main` is invisible to them.
6. **Trust the folder:** run `claude` in the project once and accept the workspace trust prompt. Until you do, Claude Code skips the hooks in agent files, so the worker's finish gate silently doesn't run (you'll see `Skipping frontmatter hooks for agent 'worker'` in a debug log).
7. **`.env` and other gitignored files:** a new worktree doesn't have them, and agents can't read `.env`. If your app needs one to start, list it in a `.worktreeinclude` file at the project root (`.gitignore` syntax) so Claude Code copies it into each worktree. `/write-tickets` checks this on its first run.

Agent teams are still experimental. `settings.json` turns them on with `CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS=1`. If you'd rather not use them, mark every ticket `solo`, or tell the router to use one worker per Affected-areas block for team tickets instead.

---

## Use

### 1. Write tickets (video: Tickets)

In a normal chat:

```
/write-tickets turn the features in specs/PRD.md into tickets
/write-tickets add password reset by email
```

- **First run only:** it reads your project, fills in `.claude/project.md`, checks that the app really starts on a spare port, and asks you to confirm the profile, especially the **Core flows** the checker and watchdog walk.
- It interviews you **one question at a time** until nothing is left to guess, because workers can't ask questions later. Then it reads the code the features touch.
- Each feature becomes `specs/tickets/NNN-slug/` with:
  - **rd.md**: what the feature must do, every FR, edge cases, Out of scope, the files it changes (**Affected areas**) and the ones it must not touch, and every decision made.
  - **eval.md**: how to check it. Automated checks (lint, build, tests), acceptance and edge-case checks with exact steps and exact expected results, regression checks, and what "done" means.
- **specs/tickets/BOARD.md** shows every ticket's **Status** (draft / ready / done), **Mode** (solo = one worker; team = an agent team that talks to each other) and **Runs** (`alongside`, or `waits for NNN: reason` when two tickets touch the same files).

Every ticket starts as **draft**. Review it, then tell the skill to mark the ones you want built as **ready**:

```
/write-tickets mark 001, 002 and 006 ready
```

Commit to `main`.

### 2. Start the router (video: Setting up the router)

```bash
claude --agent router --name router --permission-mode auto
```

Then give it the ticket to start with, or just say go:

```
001
start everything that's ready
```

What happens:

1. It starts the **watchdog** in the background first.
2. **Solo ticket** → one **worker** in its own worktree, on port 3100 + NNN. The worker builds it, has the **tester** run every eval check in the browser and the **reviewer** check the diff, fixes up to 3 rounds, writes `results.md` + screenshots, and commits on its branch. A Stop hook won't let it finish until every eval passes and git is clean.
3. **Team ticket** → one **teammate** per Affected-areas block in the main checkout. They agree on a shared `contract.md` first, then build their own files.
4. When a worker reports, the router opens `results.md` and checks it against `eval.md` itself. If something's off, it sends the fix back to **the same worker**, which still has the ticket's context.
5. On a pass: **merger** merges into `main`, runs lint and build (and undoes the merge if they fail), marks the ticket `done`. Then the **checker** walks the merged feature and the core flows in a real browser.
6. Tickets that were waiting on it (`waits for 001`) start next, in parallel.
7. A bug the checker finds, or one you mention in passing, goes to the **reproducer**: it reproduces it twice in the browser, fixes it on its own branch if the fix is small, and the router merges it. You hear about it once it's fixed.

You only hear from the router when there's a decision to make, a stuck job it can't resolve, or a confirmed bug. Ask it anything: `what's running?`, `why did 002 fail?`, `how did the 404 ticket go?`.

### 3. The watchdog

Every 10 minutes it runs `.claude/watchdog/check.mjs`, which lists workers whose status file went quiet, that are stuck on one step, whose failing-check count isn't going down, that are blocked, or that changed files outside their ticket, plus whether the main app still answers. It judges each line against `RULES.md` (plain English) and tells the router about the real ones. Every 3rd round it walks the core flows in the browser. Two agents waiting on each other show up as two stale workers.

Change its rules any time, by editing `RULES.md` or through the router:

```
tell the watchdog to give workers 20 minutes before calling them stuck
skip the browser walk
```

---

## Models and cost (video: Cost)

| Agent | Model | Why |
|---|---|---|
| router | Opus, high effort | it starts every other agent and checks their work. DeepSeek runs theirs on a lighter model; change `model:` in `router.md` if you want to try that |
| watchdog | Sonnet, medium effort, compacts at 150k | it only watches |
| worker, teammate, reproducer | Sonnet, high effort | the ticket already spells out what to build, and Sonnet keeps every worker from eating into your usage |
| tester, reviewer, merger, checker | Sonnet | |

It costs more than a single session: every worker has its own context window. In our run the router was open about an hour, built three tickets (one team ticket in 26 min, two solo tickets in parallel in 11 and 17 min) and fixed one bug we hadn't asked about. All agents together wrote about 230k tokens and read about 32.7M, most of it cached re-reads, which cost far less.

## Reaching it from anywhere

DeepSeek's version runs in the cloud. This one runs on your machine, so it stops when your laptop sleeps. To check on it from your phone, use Claude Code's remote sessions (control the session on your computer from another browser or your phone), or an app like Paseo (free, open source).

## Safety

- `git push` is denied for every agent. Nothing leaves your machine until you push it.
- Agents can't read `.env` files.
- The router has edit and shell tools only because agent-team teammates inherit its tools. Its instructions forbid it from using them. Only the merger writes to `main`.
- Review what landed with `git log main` before you push.

Full contract (ports, status file, results.md format, who can run at the same time): `.claude/README.md`.
