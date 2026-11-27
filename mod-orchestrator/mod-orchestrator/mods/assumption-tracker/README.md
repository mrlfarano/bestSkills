> Bundled in mod-orchestrator: this is the mod's original documentation. `/mods info assumption-tracker` lists what changed in the bundle (tool names, settings now in mods.json), and `/mods disable assumption-tracker` turns it off.

# assumption-tracker

Claude logs every assumption it makes while it builds. You review them in a side panel and mark each one right or wrong. Corrections go back to Claude, which fixes the work that depended on them.

## Install

Nothing to install on its own: it comes with Mod Orchestrator and is on once that is installed. `/mods disable assumption-tracker` turns it off, `/mods enable assumption-tracker` back on.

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
