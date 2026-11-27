# session-monitor

A side pane listing every running Claude Code session, in every project, marked as working, needs you, or done, with a way to jump to any of them and to answer the ones waiting on you.

## Install

Unzip the `claude-mods` folder anywhere (here, `~/claude-mods`), then in a terminal:

```
claude plugin marketplace add ~/claude-mods
claude plugin install session-monitor@claude-mods
```

It loads in every Claude Code session you start from then on. To try it for one session without installing: `claude --plugin-dir ~/claude-mods/session-monitor`.

## Use

- Press the `Sessions` button above the prompt, or type `/monitor`, to open the pane.
- **jump** (on every row but this session's) copies `cd <folder> && claude --resume <id>` to the clipboard and shows it in a toast, so you can paste it in another terminal. Claude Code has no way for a mod to switch to another session or bring its terminal window forward, so the command is the jump.
- **reply** (on rows that need you) opens a one-line field under the list. Enter sends the line to that session as a peer message, the same delivery the SendMessage tool uses; an empty line cancels. Delivered means queued, not read: the other session takes it up on its own turn, and it doesn't answer a permission dialog that session is showing. A toast says whether it was delivered. The mobile app has no text field, so it shows no reply button.
