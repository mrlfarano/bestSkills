---
name: first-time-user
description: Send a blind subagent through the running app as a first-time visitor and report every place a new user gets stuck, confused or slowed down, with suggested fixes. The subagent (`.claude/agents/first-time-user.md`) gets only a URL; a hook stops it reading code, specs, docs or files, so it can use nothing but the browser via agent-browser. The app runs on throwaway test data. Use when the user asks for a first-time user test, a fresh-eyes or cold walkthrough, onboarding friction, "what does a new user see". The text the user supplied after the skill name. If none was supplied, ask once what to work on, or take the scope from the conversation.
---

# First-time user test

You already know how the feature works, so you'll miss what confuses someone who doesn't. This skill sends an agent that never saw the app being built to use it like a first-time customer.

You (the main session) are the **orchestrator**. You start the app, hand a blind subagent nothing but a URL, and turn what it reports into a list of the places a new user gets stuck, with fixes. You know the app; the subagent must not, so **everything you know stays out of its brief**.

```
preflight ─▶ throwaway data + production build ─▶ first-time-user agent(s), blind ─▶ cleanup ─▶ report + suggested fixes
```

## What keeps the subagent blind

- The visitor's brief is `.claude/agents/first-time-user.md`. On Claude Code its frontmatter limits tools to Bash and Read and skips the project instruction file. On any other harness, you enforce the same limit yourself: the prompt contains the brief below and no project instructions, no `REVIEW.md`, and no code. The visitor gets a URL. It does not get the spec, the code, or your reasoning.
- On Claude Code, the agent's `PreToolUse` hook (`.claude/hooks/first-time-user-guard.mjs`) only lets through single `agent-browser` commands on `http://localhost` / `127.0.0.1` pages (no JS eval, cookies, file upload, framework internals or source maps), screenshots under `<evidenceDir>/first-time-user/`, and reads of image files in that folder. If this harness has no such hook, put that same allowlist in the prompt and treat any other command the visitor reports as a failed run, not as a finding.
- The one leak left is **you**. The brief below is the only thing it learns about the app. Don't add the product name, what it does, routes, seeded logins, copy, specs or hints, even when a run goes badly.

## 0. Preflight

1. **What to test.** The user may name a feature, give one or more visitor goals in their own words ("you just joined a team and want to share a file with them"), or say nothing.
   - **Empty**: one visitor, no goal, starting at the home page. Working out what the site is for is part of the test.
   - **Goals** (one per line or separated by `;`): one visitor per goal, passed **verbatim**. Never write a goal yourself.
   - **A feature name**: read its `rd.md`. Start the visitor where a real person would arrive for it: the home page, or the feature's own URL only if real users get sent a link to it (an email, a share link). For the goal, ask the user in one question how a customer would put it, offering the RD's first user story in plain everyday words (no product names, no labels from the UI) as the default. Use what they confirm, verbatim.
2. **Config.** Read `.claude/evals.config.json` for `evidenceDir` and the `app` commands. If `app.start` or `app.testData` isn't filled in for this project, ask the user before guessing.
3. **agent-browser.** `command -v agent-browser`. If it's missing, ask the user before installing anything global (`npm i -g agent-browser && agent-browser install`). If they'd rather not, use `npx -y agent-browser` as the command. Call it `AB` below.
4. **Port.** Use `PORT=3300`. Check `lsof -iTCP:3300 -sTCP:LISTEN`; if it's taken, pick a free port in 3300–3399.
5. **Run folder.** `RUN=<evidenceDir>/first-time-user/$(date +%Y-%m-%d-%H%M)`; `mkdir -p $RUN`. One subfolder per visitor: `$RUN/v1`, `$RUN/v2`…

## 1. Start the app on throwaway data

The test gets its own temporary data so it never touches the developer's real data, and the developer's data must come back exactly as it was, whatever happens.

```bash
BACKUP=<evidenceDir>/.backups/ftu-$(date +%s)   # inside evidenceDir, so it's gitignored
<app.testData.setup with {backup} = $BACKUP>    # e.g. back up the DB, then reset and seed demo data
<app.build>                                       # stop and show the user if it fails
```

Then start `<app.start with {port} = $PORT> > $RUN/server.log 2>&1`, with `app.env` set, using `run_in_background`. Poll `curl -s -o /dev/null -w '%{http_code}' http://localhost:$PORT<app.readyPath>` until it answers 200 (give up after ~60 s, show the log, go to cleanup).

Seed data matters: an empty app tests nothing but the empty states. Use the project's demo/seed data if it has some, but never hand the visitor the seeded logins.

## 2. Brief the visitor(s)

One fresh subagent per visitor, all launched together so they run in parallel. Paste `.claude/agents/first-time-user.md` at the top of each prompt if that file exists; otherwise the brief below is the whole instruction. Send this brief **exactly**, filling only the angle-bracket fields:

> Here's a link someone sent you: http://localhost:<PORT><start path>
> Browser command (this is `AB`): `<AB>`
> Your session name: `ftu-<n>` (use `ftu-<n>-2`, `ftu-<n>-3`… to arrive again as a new visitor)
> Save your screenshots under: `<RUN>/v<n>/`
> Goal: <the goal verbatim, or: "None given. Work out what this site is for and try to use it.">
> Follow your instructions and finish with your report.

Wait for them to finish. Don't send a follow-up with hints. If a visitor comes back early because it was stuck, that *is* the finding.

## 3. Clean up (always, even after failures)

```bash
AB close --all
lsof -tiTCP:$PORT -sTCP:LISTEN | xargs kill
<app.testData.restore with {backup} = $BACKUP>
```

Confirm the developer's data is back before reporting.

## 4. Report and suggest fixes

1. Keep each visitor's report **as written**; don't soften, merge away or re-rank its findings. Save them as `$RUN/v<n>/report.md` with Write.
2. Add what only you can see, in a separate section clearly marked as yours:
   - Server errors during the run from `$RUN/server.log` (`grep -nE 'Error|Unhandled|Exception|⨯'`), matched to the visitor's step where possible.
   - Any finding whose screenshot is missing.
3. **Suggest fixes.** Now you can read the code; the visitor couldn't. For each stuck point, find the page, component and copy behind it and the requirement in the feature's `rd.md` if there is one, and write one suggested fix: what to change, where (`file:line`), and whether it changes behaviour the RD describes (then it needs `write-evals` and the user's yes, not a quick edit).
4. Write `$RUN/report.md`: every stuck point across visitors in one table ordered Blocked → Slowed → Confused, with the visitor, URL, one-line description, screenshot path and suggested fix; then the "first impression" lines side by side; then your server-side notes.
5. In your reply give the user the stuck table with fixes, the first impressions, and the path to `$RUN/report.md`. Offer, don't start, to apply the fixes: copy and layout fixes on a `fix/` branch per `CLAUDE.md`'s Git workflow, bugs through `fix-a-bug`, behaviour changes through `write-evals`.

## Rules

- A guard denial in the visitor's transcript is expected, not a bug. If a visitor reports it "couldn't do X because a tool was blocked" and X is something a real browser user could do (a page interaction, not file or code access), fix the guard's allowlist and tell the user.
- Never edit the guard to let the visitor read files, run JS or open non-app URLs.
- Never run this against production or any URL other than the local server you started.
