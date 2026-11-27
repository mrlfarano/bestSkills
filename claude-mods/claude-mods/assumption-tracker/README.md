# assumption-tracker

Claude logs every assumption it makes while it builds. You review them in a side panel and mark each one right or wrong. Corrections go back to Claude, which fixes the work that depended on them.

## Install

Unzip the `claude-mods` folder anywhere (here, `~/claude-mods`), then in a terminal:

```
claude plugin marketplace add ~/claude-mods
claude plugin install assumption-tracker@claude-mods
```

It loads in every Claude Code session you start from then on. To try it for one session without installing: `claude --plugin-dir ~/claude-mods/assumption-tracker`.

## Use

- Press `0` on an empty prompt, or type `/assumptions`, to open the panel. `0` works while the band above the prompt shows: once Claude has logged an assumption, or when the project already has rules.
- `y` marks the newest unreviewed assumption right, `n` marks it wrong.
- Type a correction in its box and press `Enter` to mark it wrong and send the fix.
- `Clear reviewed` empties the list. `Esc` closes the panel.

## Project rules

A correction outlives the session. When you mark an assumption wrong and type what it should be, the correction is saved as a rule for the project you're working in (keyed by its working directory). Every later session in that directory gets the rules in Claude's system prompt, under "Project rules learned from corrected assumptions", so Claude doesn't make the same guess again.

- If you mark something wrong without typing a correction, no rule is made.
- Correcting the same assumption again updates its rule instead of adding a second one.
- If you mark that assumption right after all, its rule is removed.
- The top of the panel shows counts, e.g. `12 assumptions · 3 wrong · 2 rules`. The project's rules are listed right below that, above the assumptions, so they stay in view however long the list gets. Each has a `✗ Delete` button.

Rules are kept in the mod's own store under your Claude Code config directory, so they persist across sessions and restarts.

See `RULES.md` for the full key list and how verdicts reach Claude.
