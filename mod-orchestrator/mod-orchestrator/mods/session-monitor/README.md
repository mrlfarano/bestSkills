> Bundled in mod-orchestrator: this is the mod's original documentation. `/mods info session-monitor` lists what changed in the bundle (tool names, settings now in mods.json), and `/mods disable session-monitor` turns it off.

# session-monitor

A side pane listing every running Claude Code session, in every project, marked as working, needs you, or done, with a way to jump to any of them and to answer the ones waiting on you.

## Install

Nothing to install on its own: it comes with Mod Orchestrator and is on once that is installed. `/mods disable session-monitor` turns it off, `/mods enable session-monitor` back on.

## Use

- Press the `Sessions` button above the prompt, or type `/monitor`, to open the pane.
- **jump** (on every row but this session's) copies `cd <folder> && claude --resume <id>` to the clipboard and shows it in a toast, so you can paste it in another terminal. Claude Code has no way for a mod to switch to another session or bring its terminal window forward, so the command is the jump.
- **reply** (on rows that need you) opens a one-line field under the list. Enter sends the line to that session as a peer message, the same delivery the SendMessage tool uses; an empty line cancels. Delivered means queued, not read: the other session takes it up on its own turn, and it doesn't answer a permission dialog that session is showing. A toast says whether it was delivered. The mobile app has no text field, so it shows no reply button.
