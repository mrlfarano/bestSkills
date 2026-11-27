# session-tracker

Tracks every Claude session running in the same folder: what each one is working on, what's in progress, and what's next. Useful when several sessions share one project.

## Install

Unzip the `claude-mods` folder anywhere (here, `~/claude-mods`), then in a terminal:

```
claude plugin marketplace add ~/claude-mods
claude plugin install session-tracker@claude-mods
```

It loads in every Claude Code session you start from then on. To try it for one session without installing: `claude --plugin-dir ~/claude-mods/session-tracker`.

## Use

- When other sessions are running in the same folder, a summary of them shows above the prompt. `hide` / `show` collapses it.
- `/tracker` opens the full pane.

## File-clash warnings

Before Claude edits or writes a file, the mod checks whether another live session in this folder edited that same file in the last 30 minutes, after this session last touched it. If so:

- you get a toast naming the file, the other session and what it's working on;
- the edit still goes ahead, but Claude gets a note after the tool result telling it the other session changed the file and to re-read it before editing it again (and keep the other session's changes);
- the band above the prompt shows a `⚠ Clash:` line, and the `/tracker` pane lists every active clash (files both sessions edited in the last 30 minutes) at the top.

You're warned once per change: after this session edits the file again, it stays quiet until the other session edits it again. Edits made by subagents aren't tracked.
