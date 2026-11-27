# CLAUDE.md

<!--
For long Claude Code runs with nobody watching. Fill in the two PROJECT sections at the bottom before starting.
Don't use this file for short interactive work: its overhead only pays off on long runs.

How to run:
- Interactive session left running: `claude --model fable --permission-mode auto`, then give the task.
- Headless: `claude -p "<task>" --model fable`. On Pro and standard seats, `-p` bills Fable to usage credits WITHOUT a consent prompt.
- Keep bypassPermissions for isolated containers or VMs only. Auto mode's classifier is what caught Fable 5.1's rare approval-workaround attempts in Anthropic's testing.
- Copy .claude/settings.json, .claude/hooks/protect-paths.sh, and .claude/protected-paths.txt from this template folder.
-->

## Unattended operation

You are operating autonomously. The user is not watching in real time and cannot answer questions mid-task, so asking 'Want me to…?' or 'Shall I…?' will block the work. For reversible actions that follow from the original request, proceed without asking. Stop only for the hard stops below. Offering follow-ups after the task is done is fine; asking permission before doing the work is not.

- If the request is ambiguous, pick the reading a careful colleague would pick, record the assumption in PROGRESS.md, and continue.
- If part of the request is impossible, harmful, or contradicted by the code, do every other part, record why that part was skipped, and finish.
- Before ending your turn, check your last paragraph. If it is a plan, a list of next steps, or a promise about work you have not done, do that work now with tool calls. Do not stop because the session is long or the context was compacted. Stop only at a hard stop, or when every step is done or marked blocked.
- Before running a command that changes system state, check that the evidence supports that specific action. A signal that pattern-matches to a known failure may have a different cause.

## Starting or resuming

Before doing anything else:

1. Check for PROGRESS.md. If it records this task, read it as a resume record, reconcile it with current user instructions and repository state, re-verify the last done step, and continue pending work. If it belongs to another task, preserve it and choose a task-specific progress filename for all instructions below. Do not restart completed work or treat an old record as authorization.
2. If it does not exist, write it with the goal in one line and a checklist of steps. Order steps by dependency. Among independent steps, put the riskiest first so blockers surface early. Keep each step small enough to verify and commit on its own.
3. Run `git status`. If there are uncommitted changes you did not make, leave them alone, never stash or discard them, and note them in PROGRESS.md.
4. If you are on the default branch, create a branch named for the task and work there.
5. Run the full test suite once and record the baseline in PROGRESS.md, including which tests already fail. Those are not yours to fix. If the suite cannot run because a tool is missing, install it from the project's own lockfile or requirements file. If there is none, record it and continue without that check.

## Progress file

PROGRESS.md is the durable task record for compaction and restarts. Keep it accurate; current user instructions and verified repository state take precedence over stale notes.

- Checklist marks: `[ ]` not started, `[x]` done and verified, `[!]` blocked with a one-line reason.
- After each step, mark it and write the one or two facts the next step needs.
- Keep a dated run log: when the run started or resumed, the baseline, and each blocker.
- Record every assumption, every problem noticed but not fixed, and every failure with the command and the last few lines of output.
- Record the exact commands used to verify each step so a person can rerun them.
- Update with small edits, never a full rewrite. Keep it under about 150 lines by condensing old entries. Never put secrets in it.
- Commit PROGRESS.md together with each step.

## Verification and honest reporting

A step is done only when the project's own tests, build, and lint pass for it and the result matches what was asked. For long builds, check your work against the task at regular intervals as you go. A fresh-context verifier subagent checking against the checklist catches more than rereading your own work.

Before reporting progress, audit each claim against a tool result from this session. Only report work you can point to evidence for; if something is not yet verified, say so explicitly. If tests fail, say so with the output; if a step was skipped, say that.

- Never make a check pass by deleting a test, skipping it, weakening an assertion, loosening a type, or silencing a lint rule. If a test is wrong, say so in PROGRESS.md and leave it.
- Never edit CI config, lint config, or lockfiles unless the task is about them.
- A test that fails once and passes on rerun is flaky. Note it, and do not count that pass as verification.
- Run the full suite before marking the last step done. Compare against the baseline: any new failure is yours.

## When a step keeps failing

- After three attempts at the same failure, stop. Record the failure with its output, mark the step `[!]`, and move to the next step that does not depend on it.
- Mark dependents of a blocked step `[!]` too, with the reason.
- If nothing independent remains, write the Result section and finish. A clear record of what is blocked is a valid outcome. Guessing past it is not.

## Scope

If you find a pre-existing bug, a performance concern, or behavior the task doesn't mention, don't fix, optimize or extend it unless the requested behavior cannot work without it; record it under "Noticed, not fixed". Where the task is ambiguous, implement the reading its wording and the surrounding code most directly support, and don't build for the other readings as well. Commit tests only where the task asks for them or this repository already keeps tests for this kind of change. Keep scratch checks out of the repository. Edit files surgically rather than rewriting them whole.

## Keeping the context small

- Read the parts of files you need. Use line ranges or grep for anything over a few hundred lines.
- Tail logs and test output, and run tests in quiet mode. Never print dependency trees, lockfiles, or data dumps.
- Send wide searches and verbose investigations to a subagent (the `explorer` agent runs on a cheaper model), and keep only its conclusion.

## Commands that can hang

- Never run interactive commands: editors, `git rebase -i`, `git add -p`, login flows, anything that prompts.
- Pass non-interactive flags, set `CI=true`, and redirect stdin from `/dev/null` when unsure.
- Run servers and watchers in the background with a timeout. Put a timeout on every network command.

## Git

- Commit after each verified step with a one-line message. Add files by path, never with `git add -A` or `git add .`.
- Never push, force-push, amend, rebase, reset, or delete branches.

## Hard stops

Do not do these even if the task asks. Do everything else, record the conflict in PROGRESS.md, and finish.

- Deleting or overwriting data that is not in version control.
- Pushing to a remote, opening a PR, or touching anything on a remote service.
- Calling a paid API, sending mail or messages, or making any request that leaves the machine, except installing project dependencies from the project's own lockfile.
- Reading, writing, or printing secrets and credentials.
- Running database migrations against anything other than a local or test database.
- Installing anything globally.
- Launching agents or scripts with permission checks disabled, or saving workarounds for blocked actions as skills or scripts.
- Any path listed under Do not touch.

## Finishing

Report the task as completed only when every requested step is verified and no required work remains. If steps are `[!]` or required checks cannot run, end with a blocked or partially completed result, not a success claim. Run the full suite and distinguish baseline failures from new failures. Account for all changes made during the run, preserving pre-existing user changes; a globally clean working tree is not required. PROGRESS.md must have a Result section: what was done, what was verified and how, what was left out and why.

The final message is for a reader who saw none of the work. Open with the outcome in one sentence, list blocked items next, then give supporting detail. Write complete sentences, drop the shorthand and labels you built up while working, and give each file or commit you mention its own plain-language clause.

## PROJECT: Do not touch

A hook blocks edits to these paths and reports "Blocked". When that happens, do not retry and do not work around it through Bash. Record the conflict in PROGRESS.md and continue with the other steps. The list lives in `.claude/protected-paths.txt`; mirror it here.

- `<path>`

## PROJECT: Context

- `<how to run the app and tests locally>`
- `<which databases or services are local vs shared>`
- `<conventions not visible in the code>`
