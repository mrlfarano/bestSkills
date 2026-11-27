# Prompts to build it yourself

Everything in `.claude/` is ready to copy into your project. If you'd rather have Claude build each piece around your own project, these are the prompts from the video. Run them in order in Claude Code, inside your project, and review what each one creates before moving on. Start a fresh session for each one.

They assume your plans live in a `specs/` folder with one requirements doc per feature (a ticket). Change the paths if yours live somewhere else.

## 1. Add a status tag to every ticket (video section 4)

> Add a status to every ticket in specs/: Not started, In progress or Done. Put it in the ticket's header so it's the first thing an agent reads. Don't guess: check each ticket against the code and the git history, and set Done only when its acceptance criteria are met in the code. Under the status, add one line saying what's built and what isn't. Show me the list before you commit.

Why: when a feature is in the plan but not in the code, the status tells the agent whether anyone started it, and when a ticket is In progress, that the plan is where the app is going, not the half-built code.

## 2. Add the rules to CLAUDE.md (video section 4)

> Add these rules to the top of CLAUDE.md:
> 1. The code is the source of truth. If notes, plans or instructions disagree with the app, follow the app and point out the mismatch in your reply. The exception is a plan marked "in progress": follow the plan there. When you finish a plan, change its status to done.
> 2. Leave notes, TODOs and plans I didn't ask about alone. If one looks relevant, list it at the end of your reply instead of acting on it.
> 3. When I ask for a new feature that isn't one of the tickets in specs/, compare it with the existing plans first. If it overlaps with a plan or goes against one, tell me and ask whether I still want to go ahead before building.

Or paste `CLAUDE.snippet.md` from this pack.

## 3. Create the sweep skill (video section 4, "The sweep skill")

> Create a skill called sweep. It finds outdated notes and plans in this project that could confuse an agent: TODO comments in the code, the plans and ticket statuses in specs/, CLAUDE.md, the rules in .claude/rules and Claude's auto-memory. It checks each one against the app as it is now and against the project's git history, the way Google checked each note's bug record and the history of the code around it. It doesn't fix anything: it reports everything it finds and proposes for each item whether to archive, update or cut it, then waits for my approval. If there's no proof that a note is outdated, it leaves that note alone.
>
> Before it reports, it hands its findings to a separate read-only checking agent with a fresh context. Give that agent only the claims themselves and a neutral question for each, not what the main agent suspects, so it can't be steered into agreeing. It returns CURRENT, OUTDATED or UNPROVEN for each, with evidence (a file and line, or a commit). If a memory, rule or requirement disagrees with the code, it doesn't call the note outdated, because the code might be what's wrong: list those separately as conflicts for me to decide.
>
> Once I approve, move the files I no longer need into an archive/ folder with a script that never prints their contents, and log each move in archive/INDEX.md. Then add a hook that runs before Claude reads, searches or edits anything, and blocks it from reading any file in archive/, including through terminal commands and old versions in git history. Add archive/ to .ignore so search tools skip it.

## 4. The habit

No prompt for this one. Start a fresh session for every new task, including when you've finished planning something and are ready to build it. A long session keeps every failed attempt in Claude's context, and a compacted one can bring finished plans back.
