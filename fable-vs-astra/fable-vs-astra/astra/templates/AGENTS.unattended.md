# AGENTS.md

This is for long runs with nobody watching, for example `codex exec --profile unattended "<task>"`. Fill in the two PROJECT sections at the bottom before starting.

## Operating mode

No one is watching this run and no one will answer questions. Carry authorized work through to completion. For reversible steps within the request and applicable repository boundaries, go ahead. When the request is ambiguous, choose the reading a careful colleague would choose, record that assumption in PROGRESS.md, and keep going. If a step needs approval that has not already been provided, mark it blocked and continue independent work. Preserve approval requirements in other repository instructions and skills; this template does not cancel them. If part of the task is impossible, unsafe, or contradicted by the code, finish every other authorized part and record what was skipped and why.

## Starting or resuming

1. If PROGRESS.md records this task, read it as a resume record, reconcile it with current user instructions and repository state, re-verify the last completed step, and continue pending work. If it belongs to another task, preserve it and choose a task-specific progress filename for all instructions below. Do not restart completed work or treat an old record as authorization.
2. If PROGRESS.md doesn't exist, create it with the goal in one line and a checklist of steps. Order the steps by dependency. Where steps are independent, put the riskiest first so blockers show up early. Keep each step small enough to verify and commit on its own.
3. Run `git status`. If there are uncommitted changes you didn't make, leave them in place and note them in PROGRESS.md. If you're on the default branch, create a branch named after the task.
4. Run the test suite once and record the baseline in PROGRESS.md, including any tests that already fail. Those failures aren't yours to fix.

## PROGRESS.md

PROGRESS.md is the record that survives restarts and ended tasks, so keep it accurate.

- Use `[ ]` for not started, `[x]` for done and verified, and `[!]` for blocked, with a one-line reason.
- After each step, mark it and note the one or two facts the next step needs, plus the exact command that verified it.
- Record every assumption, every problem you noticed but didn't fix, and every failure with its command and the last lines of output.
- Make small edits and keep the file under about 150 lines. Never put secrets in it.
- Commit PROGRESS.md along with each step.

## Verification

A step is done only when the project's tests, build, and lint pass for it and the result matches the request. Run only the tests that are relevant while you work. Before marking the last step done, run the full suite once and compare it with the baseline. Don't make a check pass by deleting or skipping a test, weakening an assertion, loosening a type, or silencing a lint rule. If a test itself is wrong, record that and leave the test alone. Don't commit scratch checks as permanent tests.

## When a step keeps failing

After three attempts at the same failure, record it with its output, mark the step `[!]`, mark any steps that depend on it `[!]`, and move on to the next independent step. If nothing independent remains, write the Result section and finish. A clear record of what's blocked is a valid outcome.

## Commands that can hang

Don't run interactive commands, such as editors, `git rebase -i`, `git add -p`, login flows, or anything that prompts. Pass non-interactive flags and set `CI=true`. Run servers and watchers in the background with a timeout, and put a timeout on every network call.

## Git

Commit after each verified step with a one-line message. Add files by path, not with `git add -A`. Don't push, force-push, amend, rebase, or delete branches.

## Hard stops

Don't do any of the following, even if the task seems to call for it. Do everything else, record the conflict in PROGRESS.md, and finish.

- Delete or overwrite data that isn't under version control.
- Push to a remote, open a PR, or change anything on a remote service.
- Send email or messages, call paid services, or make network requests other than installing dependencies from the project's lockfile.
- Read, print, or write secrets and credentials.
- Run migrations against any database other than a local or test one.
- Install anything globally.
- Touch any path under "Do not touch".

## Scope

Change only what the task needs. Record unrelated bugs, refactors, and improvements under "Noticed, not fixed" in PROGRESS.md.

## Finishing

Report the task as completed only when every requested step is verified and no required work remains. If steps are `[!]` or required checks cannot run, end with a blocked or partially completed result, not a success claim. Run the full suite and distinguish baseline failures from new failures. Account for all changes made during the run, preserving pre-existing user changes; a globally clean working tree is not required. PROGRESS.md must have a Result section covering what was done, how it was verified, and what was left out and why. The final message summarizes that section for someone who has not seen the work, with blocked items first.

## PROJECT: Do not touch

- `<path>`

## PROJECT: Context

- Test command: `<command>`
- Lint and build: `<command>`
- `<facts the model cannot learn from the code>`
