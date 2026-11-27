> Bundled in mod-orchestrator: this is the mod's original documentation. `/mods info plain-talk` lists what changed in the bundle (tool names, settings now in mods.json), and `/mods disable plain-talk` turns it off.

# plain-talk

Plain, complete, self-contained answers from Claude. Adds a status line showing what the session is working on, and plays a sound when a session finishes and needs you.

## Install

Nothing to install on its own: it comes with Mod Orchestrator and is on once that is installed. `/mods disable plain-talk` turns it off, `/mods enable plain-talk` back on.

## Use

- `/plain` shows the current level and how many terms it remembers you know.
- `/plain beginner` explains more; `/plain expert` explains less; `/plain off` turns the style rules off.
- `/plain know <term>` adds a term you already know, so Claude stops explaining it. Separate several with commas (`/plain know api, pull request`). `/plain know` on its own lists the terms you know.
- `/plain forget` clears the list of terms you already know.

The level and term list are saved, so they carry across sessions. Only short terms (up to three words) are kept: `"next.js: a tool for web apps"` is saved as `next.js`, and longer phrases are dropped. Term lists saved by older versions are tidied this way the first time they are read.

If you ask for technical terms, more detail or exact wording, Claude gives you that, whatever the level.

## Answer check

After each answer, a small model checks it. The check is lenient: it sees your request for that turn and the terms you know, and an answer fails only when it would genuinely confuse you, because it uses jargon you don't know, didn't ask for and isn't explained, or because it doesn't actually answer you. An answer that gives what you explicitly asked for (technical terms, detail, exact wording) passes. The band above the prompt shows the result next to the status line:

- `✓ plain`: the answer is fine. Small style nits (say, a missing Done / Not done / Your next step ending) may be noted as `✓ plain · nit: …`, but never count as a failure.
- `✗ 2 problems: …`: the answer would confuse you; the problems are listed.

When an answer fails, plain-talk asks Claude once to rewrite it, fixing the listed problems while still giving what you asked for (the band adds `· rewriting`). A rewrite is never rewritten again, and nothing is checked or rewritten while the level is `off`. If the check itself fails, the band just shows the status line.

At the `beginner` level, the band also lists the terms Claude explained in that answer under **I know this:**. Press a term to add it to the list of terms you know. Nothing is added unless you press it or use `/plain know`. Words about plain-talk itself (like "plain-talk" or "jargon") and anything that isn't a short term are never offered.
