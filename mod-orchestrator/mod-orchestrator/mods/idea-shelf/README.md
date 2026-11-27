> Bundled in mod-orchestrator: this is the mod's original documentation. `/mods info idea-shelf` lists what changed in the bundle (tool names, settings now in mods.json), and `/mods disable idea-shelf` turns it off.

# idea-shelf

Shelve side ideas mid-task without derailing Claude, then send them to Claude later with one click. Claude shelves its own tangents too, and the shelf tells you when an idea fits what you just worked on. Each project folder gets its own shelf, saved across sessions.

## Install

Nothing to install on its own: it comes with Mod Orchestrator and is on once that is installed. `/mods disable idea-shelf` turns it off, `/mods enable idea-shelf` back on.

## Use

- `/idea <text>` shelves an idea.
- `/idea` with nothing after it opens the shelf.
- In the shelf: type in the `+` box to add one, `Send` hands an idea to Claude (it waits until Claude is idle), `✕` deletes it. Each idea is labelled with who shelved it: `you` or `Claude`.

## Claude shelves its own side ideas

The mod gives Claude a `shelve_idea` tool and tells it (in its system prompt) to shelve tangents and side improvements it notices mid-task instead of acting on them. Claude's ideas land on the same shelf, marked `Claude`, with a short toast when one arrives. Nothing it shelves is acted on until you send it.

## Relevance nudge

When a turn finishes, the mod compares each shelved idea's keywords with the turn's topics: the words of your prompt and the names (and folders) of files Claude edited or wrote. If any idea fits, a band above the prompt says e.g. `💡 2 shelved ideas fit what you just did`, with:

- `Send`: hands those ideas to Claude as one prompt and takes them off the shelf.
- `Dismiss`: hides the band; those ideas are not nudged again this session.

It is quiet otherwise: at most one band per turn, gone when the next turn starts, and an idea Claude shelved during that same turn is never nudged back at once. The matching is plain word overlap (no model call), so it is fast and free, and occasionally misses or over-matches.
