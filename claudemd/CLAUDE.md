<!--
CLAUDE.md template from the AI LABS video "Knowing This Gives You An Unfair Advantage With AI Coding" (V57).

How to use it:
1. Put this file in the root of your project.
2. Replace everything in [square brackets] with your project's details.
3. Delete any section that doesn't apply (for example, Monorepo if your project is a single app).
4. Keep the file under 300 lines. Shorter is better.

Comments like this one are notes for you. Claude Code strips them out before reading the file, so they don't use up any context.
-->

# CLAUDE.md

## Project overview

[Two or three sentences on what the app does and who it's for.]

- **Stack:** [e.g. Next.js, TypeScript, Tailwind, Supabase]
- **Main parts:** [e.g. `app/` for pages, `app/api/` for API routes, `lib/` for shared code]
- **External services:** [e.g. Stripe for payments, Resend for emails]
- **How it runs:** [e.g. deployed on Vercel, database on Supabase]

## Hard rules (always follow, no exceptions)

### Ask before anything irreversible
- Never run a command that can't be undone without asking the user first. This includes:
  - `git push --force` and `git reset --hard`
  - merging or deleting branches
  - `rm -rf` or any other forced delete
  - dropping or resetting a database
- If you aren't sure whether a command is destructive, ask. Don't assume it's safe.

### Only change what was asked
- Every change you make must trace back to the user's request. If it doesn't, leave that code alone.
- Don't reformat, rename, refactor or "clean up" code around the task.
- If you notice other problems, bugs or unused code, list them at the end of your reply instead of fixing them. They may be there for a reason.

### Verify before you say it's done
- A task is done when the feature works, not when the code for it exists.
- Before reporting a task as complete, run every check the project has: build, tests, lint and type check.
- For UI changes, open the app with [Claude in Chrome / Puppeteer MCP] and check how it looks and behaves.
- If you couldn't verify something, say so plainly.

## Important rules (follow unless the user says otherwise)

### Think before coding
- Before you write any code, state your assumptions.
- If the request could mean more than one thing, list the options and ask which one the user wants. Don't pick one silently.
- Ask the questions you need answered first, then start.
- Don't fill gaps with the pattern you've seen most often. If something is unclear, ask.

### Keep it simple
- Write the simplest solution that fully solves the problem.
- Don't add features, options, settings or abstractions nobody asked for.
- Handle errors properly in the code you write.
- If your solution takes 200 lines and could be done in 50, rewrite it before you show it.

### Work toward a goal you can check
- Before starting a task, turn it into success criteria you can verify. For example:
  - "Add validation" → write tests for valid and invalid inputs, then make them pass.
  - "Fix this bug" → write a test that reproduces it, then make it pass.
- Make a short plan, build it, and keep going until every check passes.

### Learn from corrections
- When the user corrects you, apply the correction first.
- Then add a short entry to `docs/lessons.md` with what went wrong and the right way to do it. Create the file if it doesn't exist.
- Read `docs/lessons.md` before starting a task so you don't repeat a past mistake.

## Reference

### Tools to use instead of the defaults
<!-- Only list tools and commands that differ from what Claude uses by default. Claude already knows standard commands, so don't spend lines on them. -->
- **Package manager:** [pnpm]. Use `[pnpm]` instead of `npm` for every command.
- **GitHub:** use the GitHub CLI (`gh`) for pull requests, issues and checks.
- [Any other CLI tool you've installed that Claude should use]

### Commands that differ from the usual
- Dev server: `[pnpm dev]`
- Tests: `[pnpm test]`
- Lint and type check: `[pnpm lint && pnpm typecheck]`

### Rules for specific parts of the project
Detailed rules for one area of the project live in `.claude/rules/`, so they only load when you work on that area. Each file starts with a `paths:` block that says which files it covers.
- `.claude/rules/api.md`: API routes ([`app/api/**`])
- `.claude/rules/ui.md`: components and styling ([`components/**`])

<!--
Example rule file, saved as .claude/rules/api.md:

---
paths:
  - "app/api/**/*.ts"
---

# API rules
- Validate every input before using it.
- Return errors in one format: { error: "message" }.
-->

### Monorepo
<!-- Delete this section if your project is a single app. -->
Each app and package has its own CLAUDE.md with rules for that part. This file only holds rules that apply everywhere.
- `[apps/web/CLAUDE.md]`
- `[apps/api/CLAUDE.md]`
- `[packages/ui/CLAUDE.md]`
