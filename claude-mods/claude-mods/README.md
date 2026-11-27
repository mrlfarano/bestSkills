# Claude Code mods

Eight mods for Claude Code. Each folder is one mod, with its own README covering what it does and every key and command.

| Mod | What it does | Start with |
|---|---|---|
| [assumption-tracker](assumption-tracker/README.md) | Claude logs the assumptions it makes; you mark each right or wrong, and corrections become project rules it follows next time. | `0` or `/assumptions` |
| [basic-claude](basic-claude/README.md) (plain-talk) | Plain, self-contained answers, checked after every reply and rewritten once if they slip into jargon. Status line plus a sound when Claude needs you. | `/plain` |
| [clawd-pet](clawd-pet/README.md) | Clawd lives above your prompt in pixel art: a new hat every session, paces while Claude works, cheers when it's done, naps when you're away. | `/clawd` |
| [design-direction](design-direction/README.md) | Design questions arrive as rendered mockups you pick from (or mix two of). Your picks are remembered per project. | Ask Claude to design something; `/design-decisions` |
| [idea-shelf](idea-shelf/README.md) | Shelve side ideas mid-task, yours and Claude's, and get nudged when one fits what you just did. | `/idea <text>` |
| [prompt-enhancer](prompt-enhancer/README.md) | Rewrites a rough draft into a specific prompt using your project's context, shows what it added, and learns how you like them. | `/enhance <draft>` |
| [session-monitor](session-monitor/README.md) | A pane listing every running Claude session in every project, with jump and reply. | `/monitor` |
| [session-tracker](session-tracker/README.md) | Shows what other sessions in the same folder are doing, and warns when two sessions edit the same file. | `/tracker` |

## Requirements

- Claude Code 2.1.295 or later (that's what these were tested on). Check with `claude --version`; update with `claude update`.
- `python3` on your PATH, for design-direction's browser picker. Everything else needs nothing extra.

## Install

The folder is a plugin marketplace. Unzip it somewhere it can stay (here, `~/claude-mods`; Claude Code reads the mods from this folder, so don't delete it), then in a terminal:

```
claude plugin marketplace add ~/claude-mods
```

Then install the mods you want, by the names in the table (note basic-claude's is `plain-talk`):

```
claude plugin install clawd-pet@claude-mods
claude plugin install idea-shelf@claude-mods
```

Or all eight at once:

```
for m in assumption-tracker plain-talk clawd-pet design-direction idea-shelf prompt-enhancer session-monitor session-tracker; do claude plugin install $m@claude-mods; done
```

Installed mods load in every Claude Code session from then on, including the Claude desktop app's Code tab (clawd-pet draws in the terminal only). `claude plugin list` shows them; `claude plugin uninstall <name>@claude-mods` removes one; `claude plugin disable` / `enable` turn one off and on.

## Try without installing

`--plugin-dir` loads mods for one session only; quitting unloads them. Pointing it at the whole folder loads all eight:

```
claude --plugin-dir ~/claude-mods
```

Or one at a time (repeat the flag for more):

```
claude --plugin-dir ~/claude-mods/clawd-pet
```

## Sharing on GitHub

Push this folder to a GitHub repository and anyone can install a mod with one line typed at the Claude Code prompt, no download needed:

```
/plugin install clawd-pet --marketplace <owner>/<repo>
```

They answer `y` to add the marketplace, then pick a scope.

## Using them

- **Commands**: type `/` to see each mod's commands alongside the built-in ones.
- **Bands and buttons above the prompt**: several mods draw a row above the prompt with buttons (Send, Enhance, Dismiss...). While you're typing, keys go to the prompt, so a band's hotkeys just type letters. Press `ctrl+x tab` (or click the band) to move focus onto it, `Tab` to move between buttons, `Enter` to press, `Esc` to go back to the prompt. The bands stack, so with several mods on you see them all at once, Clawd in the right corner.
- **Panes**: `/monitor`, `/tracker`, `/idea` and `/assumptions` open a pane next to the conversation. A pane takes keyboard focus when it opens, so what you type goes into it (the idea shelf's `+` box, for example); press `Esc` to get back to the prompt.
- **What they remember**: rules, design decisions, shelved ideas, known terms and prompt history are saved per project under `~/.claude/plugins/store/`, so they survive restarts. Each mod's README says how to view or clear what it keeps.
- **Something not working?** Start with `claude --debug --plugin-dir ...`. If a mod's hook fails, the transcript shows a dim line naming the mod and the reason.

## Changing a mod

Each mod's code is in `<mod>/hooks/register.tsx`. If you load a mod with `--plugin-dir`, saving a change reloads it in the running session; an installed mod picks up changes after `/reload-plugins`. Claude Code writes type definitions into `<mod>/.claude-plugin/types/` whenever it loads a mod (they're ignored by `.gitignore`). To check a change:

```
claude plugin validate ~/claude-mods/<mod>
claude plugin test ~/claude-mods/<mod>
```
