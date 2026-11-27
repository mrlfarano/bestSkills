# Mod Orchestrator

One Claude Code plugin that runs eight mods at the same time, plus `/mods`, a menu to manage them, find more mods and install them. Nothing switches between the mods: they are all on, all the time, unless you turn one off.

**New here? Open [GUIDE.html](GUIDE.html) in your browser.** It walks through installing, the menu, every mod and its settings, with pictures of each screen. This README is the short version.

## What's inside

| Mod | What it does | Try |
|---|---|---|
| assumption-tracker | Claude logs every guess it makes. You mark each one right or wrong, and corrections become rules for the project. | `/assumptions` |
| plain-talk | Plain, self-contained answers. Each answer is checked, and a confusing one is rewritten once. | `/plain` |
| clawd-pet | A pixel-art Clawd above the prompt, with a new hat each session. It paces while Claude works. | `/clawd` |
| design-direction | Design questions come as drawn mockups you pick from (or mix). Your picks are remembered per project. | ask for a design |
| idea-shelf | You and Claude shelve side ideas mid-task. You get a nudge when one fits what was just done. | `/idea <text>` |
| prompt-enhancer | Rewrites a rough prompt into a specific one, and learns how you edit its rewrites. | `/enhance <draft>` |
| session-monitor | Every running Claude session on your machine, with jump and reply. | `/monitor` |
| session-tracker | The other sessions in this folder, with a warning when two edit the same file. | `/tracker` |

## Install

You need Claude Code 2.1.300 or later (`claude --version` shows yours; `claude update` updates it). It was built and tested on macOS. design-direction also needs `python3`.

1. Unzip `mod-orchestrator.zip` somewhere it can stay, for example your home folder, so you get `~/mod-orchestrator`. Claude Code reads the plugin from this folder, so don't delete or move it afterwards.
2. In a terminal, run:

   ```
   claude plugin marketplace add ~/mod-orchestrator
   claude plugin install mod-orchestrator@mod-orchestrator
   ```

3. Start Claude Code (or type `/reload-plugins` in a session that's already open), then type `/mods`.

To try it for one session without installing: `claude --plugin-dir ~/mod-orchestrator`. Quitting unloads it.

If the folder is on GitHub, people can install it with one line typed in Claude Code instead: `/plugin install mod-orchestrator --marketplace <owner>/<repo>`.

## How they work together

- **One set of instructions.** Each mod's instructions are merged into one section of Claude's system prompt, with rules for where they meet:
  - If your prompt asks Claude to confirm something, it asks. Otherwise it guesses and logs the guess for your review.
  - Design directions are always asked with mockups.
  - Tangents go to the idea shelf; choices go to the assumptions panel.
  - Neither is repeated in Claude's final message.
- **One status line**, shared by plain-talk, idea-shelf and session-tracker:
  `● needs you · ✓ plain  │  💡 2 shelved  │  👥 1 other session`
- **One sessions row** above the prompt, in place of two:
  `[Sessions] ? 1 needs you  ● 2 working  ✓ 3 done · 2 in this folder · ⚠ 1 file clash`
- **A rewrite is a fix, not a turn.** When plain-talk rewrites a confusing answer:
  - Clawd doesn't cheer twice.
  - session-tracker doesn't log a second summary.
  - idea-shelf keeps its nudge.
- **No collisions.** Each mod keeps its own saved data, notices queue instead of cutting each other off, and no command or key is bound twice.

## /mods: the Mod Manager

Type `/mods` and a menu opens, laid out like `/plugin`'s: tabs, a search box, and a list with a ❯ pointer.

| Key | What it does |
| --- | --- |
| ↑ ↓ | Move the ❯ pointer (Tab and Shift+Tab do the same) |
| Enter | Open what the pointer is on, or do it |
| Typing | Search |
| 1 2 3 | Switch tabs (in an empty search box) |
| Space | Turn the pointed mod on or off (in an empty search box) |
| Esc | Go back, clear the search, or close the menu |

While the menu is open, ← and → stay inside it, so they never send your conversation to the background (the agent queue). Claude Code doesn't let a plugin's menu read ← and → itself, so tabs switch with 1, 2 and 3 instead of the arrows `/plugin` uses. The line at the bottom says what the pointed item does. The mods' own rows above the prompt step aside to give the menu room, and in a short window it drops its extra lines so everything fits.

If the arrow keys bring back your old prompts instead of moving the pointer, the typing box has the keyboard (a click in the window can do that). The menu's last line then says so: press **ctrl+x, then Tab** to move the keyboard back to the menu (ctrl+x, then x closes it).

- **Installed:** every mod with a ● (on) or ○ (off). Open one to turn it on or off, check it for conflicts, remove it, or change its settings: Enter flips an on/off setting or steps to the next choice, and a text setting takes what you type; each change is saved at once.
- **Discover:** mods only, from the community catalogue [awesome-claude-code-mods](https://github.com/karanb192/awesome-claude-code-mods), plus any bundled mod you removed. The ones Anthropic's plugin directory also lists come first, then the rest by GitHub stars (one per project before a project's others). Each shows its author and what Claude Code's validator found it can reach (your files, programs, the internet). Open one and press Enter twice to install: the first press says what it can do; the second installs it, checks that it doesn't clash with your mods, and turns it on (if it clashes, it stays off and the menu says why). Mods you already have stay in the list, marked "installed, on" or "installed, off"; open one to turn it on or off.

  Why this catalogue: Claude Code's own plugin list doesn't say which plugins are mods. This one is public domain (CC0), rescanned every few hours, runs `claude plugin validate` on every mod it finds, records each one's access, and marks the ones in Anthropic's directory. It is community-run, not Anthropic's, so read a mod's code before you install it ("Copy the link to its code" on its page). Discover lists only mods that passed the validator, aren't archived, and can be installed. The list is fetched at most once a day (in 3 MB parts, since a mod reads at most 4 MB at a time) and kept, slimmed, in `~/.claude/mod-orchestrator/catalogue.json`.
- **Check:** one button that checks every mod that's on, with a plain verdict.

Everything in the menu can also be typed:

| Command | What it does |
|---|---|
| `/mods` | Opens the menu |
| `/mods list` | Every mod, bundled and installed, with its version and on/off status |
| `/mods discover [words]` | Mods you could add: removed ones, mod folders on your machine, and the community catalogue |
| `/mods info <mod>` | What a mod adds, its settings, and what bundling changed |
| `/mods install <name>` | Puts back a bundled mod you removed, or installs the catalogue's mod of that name (several with one name are listed with their ids) |
| `/mods install <plugin>@<marketplace>` | Installs with Claude Code's installer; checked before it's turned on |
| `/mods install <owner>/<repo>` | Adds a marketplace from GitHub or a folder, then installs from it |
| `/mods install <owner>/<repo>:<path>` | Installs a mod from the catalogue by the id `/mods discover` shows; checked before it's turned on |
| `/mods install <folder> --bundle` | Copies a mod into the bundle; Claude adapts it ([docs/BUNDLING.md](docs/BUNDLING.md)) |
| `/mods remove <mod>` | Takes a mod out. A bundled one is moved aside, not deleted |
| `/mods enable <mod> [--force]` | Turns a mod on after a conflict check |
| `/mods disable <mod>` | Turns a mod off without uninstalling it |
| `/mods config [<mod> [key=value …]]` | Shows or changes settings |
| `/mods check [<mod>]` | Conflicts and overlaps (details below) |
| `/mods help` | Every form (also `-h` and `--help`) |

`info`, `remove`, `enable`, `disable` and `check` take several mods at once: `/mods disable clawd-pet idea-shelf`.

`/mods check` looks for:
- duplicate commands, tools, panes and keys;
- the same mod installed twice;
- contradicting instructions, read by a model across the mods and your CLAUDE.md files;
- overlaps, where two mods act on the same dialog, tool or pane (each mod drawing a pane of its own, and hooks that just run at the same moment, are not overlaps).

`/mods enable` runs the same check and refuses on a conflict unless you add `--force`.

Bundled mods' on/off states and settings live in one plain JSON file: `~/.claude/mod-orchestrator/mods.json`. Edit it by hand or with `/mods config`; hand edits apply from your next prompt.

Other plugins stay under Claude Code's own management. `/mods` drives the built-in `claude plugin` commands (list, install, uninstall, enable, disable, marketplace add), so their state stays in Claude Code's settings, and `/plugin` still browses marketplaces.

## What it reaches, and what it costs

- **The internet:** only `/mods`' Discover tab, which downloads the catalogue from GitHub at most once a day. Nothing about you is sent.
- **Extra model calls** (they count toward your Claude usage): plain-talk checks each answer, session-tracker writes a short summary after each turn, prompt-enhancer writes rewrites when you ask, and `/mods check` reads your mods' instructions for contradictions. Turn off what you don't want: `/plain off`, `/mods config session-tracker summaries=false`, or `/mods disable <mod>`.
- **Programs it runs:** `claude plugin …` for installs, `ps` and `sh` to list your sessions (session-monitor), and `python3`, `open`, `qlmanage`, `sips` for design-direction's pictures and browser picker.
- **What it saves on your computer:**
  - `~/.claude/mod-orchestrator/`: the on/off states and settings (`mods.json`) and the catalogue copy.
  - `~/.claude/plugins/store/mod-orchestrator_*.json`: project rules, shelved ideas, design decisions, known terms and prompt history.
  - `~/.claude/session-tracker/`: what each session in a folder is working on.

## Update and uninstall

- **Update:** replace the folder with the new one (same place), then `/reload-plugins`. Your settings and saved data stay, since they live outside the folder.
- **Uninstall:**

  ```
  claude plugin uninstall mod-orchestrator@mod-orchestrator
  claude plugin marketplace remove mod-orchestrator
  ```

  Then delete the folder. To also delete what it saved, remove the three places listed above.

## Layout

```
GUIDE.html     the illustrated guide (open it in a browser)
mods/<name>/   each original mod: its code, docs, tests and mod.ts (what changed)
core/          the orchestrator: on/off gate, hook chains, merged instructions, shared helpers
manager/       /mods: the typed commands, the checks, the catalogue and the menu (panel.tsx)
hooks/         the entry point and the generated list of mods and hooks
docs/          BUNDLING.md: how a mod joins the bundle
tests/         self-tests: claude plugin test ~/mod-orchestrator
```

## Good to know

- On a machine where an organization manages Claude Code, installed plugins don't get some events. That affects:
  - the merged instructions;
  - plain-talk dropping other plugins' terse-style reminders;
  - assumption-tracker's verdicts when Claude stops and when the folder changes.
- Clawd draws in the terminal only, not in the desktop app.
- The eight mods come from the claude-mods collection. Each one's original README is kept in its folder.
- License: MIT (see [LICENSE](LICENSE)). Use, change and share it freely; keep the license file with it.
