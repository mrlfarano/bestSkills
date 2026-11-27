# Stop your agent getting distracted: resource pack

Google measured what happens when AI agents go on side quests: chasing old notes about bugs that were already fixed, or fixing things nobody asked for. Those sessions took 70% more actions, used 77% more tokens and took more than twice as long. Their fix was to find outdated notes, prove each one is outdated from its history, and only then remove it, with a person approving every removal.

This pack is that setup for Claude Code: the rules that stop new drift from piling up, a status tag so plans say where the work actually is, and a `/sweep` skill that finds the outdated notes already in your project, has a fresh agent prove each one, and archives what you approve where Claude can't read it again.

Project agnostic: any language or framework. You need git, and Node 18+ for the archive hook.

---

## What's in here

```
README.md              this file
PROMPTS.md             the prompts from the video, to have Claude build each piece around your own project
CLAUDE.snippet.md      the three rules to paste into your CLAUDE.md
gitignore.snippet      one line for your .gitignore (archived memory stays private)
.ignore                makes Grep/Glob and ripgrep skip archive/
.claude/
├── settings.json                  the archive guard hook + a deny rule for archive/
├── skills/sweep/
│   ├── SKILL.md                   /sweep: collect → verify → propose → (your yes) → apply
│   └── scripts/archive.sh         moves files into archive/ without printing them, logs archive/INDEX.md
├── agents/
│   └── sweep-verifier.md          the fresh, read-only checking agent
└── hooks/
    └── guard-archive.mjs          blocks Claude from reading archive/, including via Bash and git history
```

---

## Install

1. **Copy** this folder's `.claude/` and `.ignore` into your project's root:
   ```bash
   cp -R .claude .ignore /path/to/your-project/
   ```
   `.claude/` and `.ignore` are hidden: in Finder press `Cmd + Shift + .` to see them. If your project already has a `.claude/settings.json`, merge the `permissions` and `hooks` blocks into it instead of overwriting it. If it already has a `.ignore`, add the `/archive/` line to it.
2. **Add** the line in `gitignore.snippet` to your `.gitignore`.
3. **Paste** `CLAUDE.snippet.md` at the top of your `CLAUDE.md` (run `/init` first if you don't have one) and replace the `{{…}}` paths with where your plans live.
4. **Add a status to every ticket.** Run the first prompt in `PROMPTS.md`. Each plan or ticket gets `Not started`, `In progress` or `Done`, checked against the code, not guessed. `/sweep` keeps these up to date afterwards.
5. **Restart Claude Code** so it picks up the hook, skill and agent.

---

## The rules (video section 4)

| Rule | What it stops |
|---|---|
| **The code is the source of truth.** When a plan, note or instruction disagrees with the app, follow the app and report the mismatch. | Claude following an outdated CLAUDE.md or spec. In the study from the video, agents followed the outdated file 9 times out of 10; with this rule, they followed the code 9 times out of 10. |
| **Except plans marked In progress.** Those are where the app is going, so follow the plan, and mark it Done when finished. | Claude treating half-built code as the truth and "fixing" the plan to match it. |
| **Leave alone what you weren't asked about.** List relevant notes and TODOs at the end of the reply instead of acting on them. | Side quests. In one test, Claude Code never did extra work with this line; without it, about one run in six did. |
| **Check new features against the plans first.** A request that isn't a ticket gets compared with the existing plans; overlaps and conflicts are raised before building. | Drift. Asking for email-only sign-in while the login ticket still lists Google sign-in gets flagged, so you update the plan right then. |

**The habit:** start a fresh session for every new task, including when you've finished planning and are ready to build. A long session keeps every failed attempt in context, and compacting it can bring finished plans back.

---

## Use `/sweep` (video section 4, "The sweep skill")

```
/sweep                    # everything
/sweep specs              # only plans and ticket statuses
/sweep claude-md memory   # only CLAUDE.md files and Claude's auto-memory
```

Scopes: `todos`, `specs`, `claude-md`, `rules`, `memory`.

What it does:

1. **Learns the layout.** Reads your CLAUDE.md and finds your code folders, plans and lint/build commands.
2. **Collects claims** from TODO/FIXME comments (with `git blame`), plans and ticket statuses, every CLAUDE.md, `.claude/rules/`, and Claude's auto-memory. It doesn't judge them.
3. **Verifies them with fresh agents.** Up to three `sweep-verifier` agents run in parallel. They get only the claims and a neutral question for each, never what the main agent suspects, so they can't be steered into agreeing. Each claim comes back CURRENT, OUTDATED or UNPROVEN, with a file and line or a commit as evidence.
4. **Reports and stops.** Proposals are numbered under **Archive**, **Update** and **Cut**. When a memory, rule or requirement disagrees with the code, it's listed under **Conflicts** instead, because sometimes the code is what's wrong; you decide. Anything without proof is left alone.
5. **Applies only what you approve.** Reply `yes` or list the numbers. Edits go through the Edit tool, archived files move to `archive/<date>/<original path>` via `git mv` (memory files go to the gitignored `archive/memory/`), every move is logged in `archive/INDEX.md`, and the change is committed.

Example from the video: Claude had renamed the products page to the catalog during a later task, but CLAUDE.md still called it the products page and listed its old locations. `/sweep` proposed the exact update, with the commit that made the rename as evidence.

Run it after a milestone, after a big refactor, or whenever Claude starts doing things the plan said and the app doesn't.

---

## What the archive guard enforces

Archived files are kept for people, not for Claude. `guard-archive.mjs` runs before every Read, Edit, Write, Grep, Glob and Bash call and blocks:

- reading, editing or searching any path inside `archive/` (writing a *new* file there is allowed, overwriting is not);
- Bash commands that name a path inside `archive/`;
- reading an archived file's old versions from git (`git show HEAD:path/to/archived.md`);
- whole-tree searches that would walk into it: `grep -r`, `git grep` without a pathspec, `rg --no-ignore`, `find -exec`, `**` globs.

`archive.sh` is the one sanctioned way in, and it never prints file contents. `.ignore` keeps Grep/Glob and ripgrep from listing archive files at all, and `settings.json` adds a `Read(./archive/**)` deny rule as a second lock. If the hook hits an unexpected error it lets the call through rather than blocking every tool.

You can still open `archive/` yourself in your editor or Finder.

---

## Notes

- **Hooks are live wherever `.claude/settings.json` is.** If you open this pack folder itself in Claude Code, the guard runs here too, so any command mentioning `archive/` gets blocked. That's expected.
- **New agent files load at session start.** If `/sweep` runs before a restart, it falls back to a `general-purpose` agent with the verifier's instructions pasted in. Never a fork, because the point is a checker that doesn't share the main agent's context.
- **Usage.** A full sweep reads a lot of files and runs up to three verifier agents. Scope it (`/sweep specs`) when you only changed one area.
- `/sweep` never touches your global `~/.claude/CLAUDE.md` or blocks that tools generate into `AGENTS.md`, and never archives code files; code TODOs are only ever updated or cut.
- It never pushes. It commits locally, only after your yes.
