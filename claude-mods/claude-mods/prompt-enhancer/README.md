# prompt-enhancer

Rewrites a vague draft into a specific prompt, using the project's CLAUDE.md, installed skills and the conversation so far. You review it, then send it.

## Install

Unzip the `claude-mods` folder anywhere (here, `~/claude-mods`), then in a terminal:

```
claude plugin marketplace add ~/claude-mods
claude plugin install prompt-enhancer@claude-mods
```

It loads in every Claude Code session you start from then on. To try it for one session without installing: `claude --plugin-dir ~/claude-mods/prompt-enhancer`.

## Use

- Type a rough draft in the prompt, then focus the band above it (`ctrl+x tab`, or click it) and press `e` (Enhance). The rewrite replaces your draft. While the prompt has focus, `e` and `s` just type letters.
- Or type `/enhance <your draft>`.
- After the rewrite the prompt has focus again, so you can edit it. Then press Enter to send, or `ctrl+x tab` and `s` (Send).

## What changed

After a rewrite, the band above the prompt lists up to three short notes on what the enhancer added: files it referenced, constraints or a "done" condition it stated, a skill it pointed to. Each note is one line, cut to the band's width. The notes go away when you send or enhance again.

## It learns your taste

Each time you send a rewrite, with `s` or with Enter, the mod compares what you sent with what it wrote and remembers whether you sent it unchanged or edited it. For edits it also keeps a trimmed copy of both versions, up to 300 characters each. The next rewrite gets this history, so it adapts: if you keep cutting rewrites down, it writes shorter ones, and it looks at your recent edits to see what you tend to remove or add.

- History is kept per project (the session's root folder), and only the last 10 sends are kept.
- It lives in the mod's own store (`$.store`, a JSON file under your Claude Code config directory), so it carries across sessions.
- Prompts sent by other plugins, scheduled tasks or other sessions are not counted.
