> Bundled in mod-orchestrator: this is the mod's original documentation. `/mods info clawd-pet` lists what changed in the bundle (tool names, settings now in mods.json), and `/mods disable clawd-pet` turns it off.

# clawd-pet

Clawd, the Claude Code mascot, lives in the band right above your prompt, drawn in pixel art, and reacts to what Claude is doing.

- **Hats**: a different random hat every session: top hat, party hat, crown, wizard, cowboy, propeller beanie, chef, viking helmet, halo, santa or nightcap. Pick one and Clawd keeps it on.
- **While Claude works**: Clawd paces back and forth (a propeller hat spins), and a speech bubble says what's happening: `✏️ hello.py`, `⌨️ npm test`, `👀 README.md`, `🔎 searching…`.
- **When Claude finishes**: Clawd jumps with arms up and sparkles. After a long turn (over a minute) Clawd swaps to a party hat to celebrate.
- **When something fails**: Clawd breaks into a sweat. `oops 😅`
- **Idle**: Clawd breathes, blinks and glances around. After 5 minutes with nothing happening Clawd puts on a nightcap and falls asleep, Z's floating up, until you come back.

Clawd is small: four rows tall, about the size of the Claude Code logo, and lives in the right corner above the prompt, with the speech bubble to the left. Clawd paces out from the corner while Claude works and strolls back when it's done. Clawd stays there the whole session. Other mods' bands (prompt-enhancer, for example) and Claude Code's own surveys show underneath, and their buttons still work. When Claude asks you a question, the question box replaces the band, so Clawd moves on top of the question box and waits with you ("your call 👀", "over to you").

The one place Clawd can't follow is a permission prompt ("Do you want to proceed?"): Claude Code draws those itself and doesn't let mods add to them. Clawd is back as soon as you answer.

## Install

Nothing to install on its own: it comes with Mod Orchestrator and is on once that is installed. `/mods disable clawd-pet` turns it off, `/mods enable clawd-pet` back on.

Clawd is drawn with terminal pixels, so it appears in the terminal only, not in the desktop app.

## Commands

| Command | Does |
|---|---|
| `/clawd` | What Clawd is wearing, and the command list |
| `/clawd hat` | Next hat in the list |
| `/clawd hat <name>` | Put on that hat and keep it on across sessions |
| `/clawd hat random` | A new random hat now, and every session from now on |
| `/clawd hats` | List the hats |
| `/clawd pet` | Hearts |
| `/clawd dance` | A little dance, with music notes |
| `/clawd party` | Party hat, jumping, sparkles |
| `/clawd shades` | Sunglasses on or off (remembered) |
| `/clawd hide` / `/clawd show` | Hide Clawd or bring Clawd back (remembered) |

You can also collapse the whole band with its `[-]` (or `ctrl+x ctrl+a`).
