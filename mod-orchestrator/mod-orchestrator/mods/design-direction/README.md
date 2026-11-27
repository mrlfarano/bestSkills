> Bundled in mod-orchestrator: this is the mod's original documentation. `/mods info design-direction` lists what changed in the bundle (tool names, settings now in mods.json), and `/mods disable design-direction` turns it off.

# design-direction

When Claude asks a design-direction question, the options arrive as rendered SVG mockups you pick from visually, instead of plain text.

## Install

Nothing to install on its own: it comes with Mod Orchestrator and is on once that is installed. `/mods disable design-direction` turns it off, `/mods enable design-direction` back on.

Needs `python3` on your PATH (it serves the browser picker). It was built on macOS: the mockup pictures in the terminal and the `o` (open in browser) key use macOS tools (`qlmanage`, `sips`, `open`).

## Use

Nothing to type. Ask Claude for help with a design and when it offers directions, a pane opens with the mockups.

- Pick an option, or write your own under "Or describe your own".
- `s` submits your pick.
- `o` opens the same picker in your browser, at full size. Clicking there answers too.
- **Mix these:** press "Mix two of these" (`m` when there is one question; "Mix two" in the browser), pick two options, then submit. Claude gets `Mix of "A" and "B": blend both directions into one design` and combines them. Picking a third option drops the oldest one. Press the button again to go back to a single pick.

## Design memory

Every direction you pick, in the pane or in the browser, is remembered for the project (keyed by the working directory) across sessions: the question, the option you chose (or your mix, or your own words) and the option's description. Claude reads these in its system prompt as "Design decisions already made in this project — follow them and don't re-ask", so later questions and builds stay consistent. Answering the same question again replaces the old answer.

- `/design-decisions` lists the decisions remembered for this project.
- `/design-decisions clear` forgets them.

(It isn't `/design`: Claude Code reserves that name for a built-in command.)
