# design-direction

When Claude asks a design-direction question, the options arrive as rendered SVG mockups you pick from visually, instead of plain text.

## Install

Unzip the `claude-mods` folder anywhere (here, `~/claude-mods`), then in a terminal:

```
claude plugin marketplace add ~/claude-mods
claude plugin install design-direction@claude-mods
```

It loads in every Claude Code session you start from then on. To try it for one session without installing: `claude --plugin-dir ~/claude-mods/design-direction`.

Needs `python3` on your PATH (it serves the browser picker).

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
