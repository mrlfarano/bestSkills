# Bundling a mod into mod-orchestrator

`/mods install <folder> --bundle` copies a mod (a plugin with a hooks module) to `mods/<name>/` and asks Claude to follow these steps. They are the same changes made to the eight mods already bundled; `mods/*/mod.ts` lists each mod's under `changes`.

Claude Code allows one hook per event without a matcher in a plugin, and follows `$` only into functions it can read. That is why the steps below are needed.

## 1. Manifest

- Write `mods/<name>/mod.ts` exporting `meta: ModMeta` (`core/mod.ts`). Use the name, version and description from `.claude-plugin/plugin.json`, add `origin` (where it came from) and `settings` (`{}` if none), and list what you change under `changes`.
- Delete the mod's `.claude-plugin/`, `hooks/hooks.json` and `tsconfig.json`. Its `README.md` stays.

## 2. State and saved data

- Atoms: change `{ plugin: '<name>', key: 'k' }` to `{ plugin: 'mod-orchestrator', key: '<name>.k' }`.
- Move the `declare module 'claude-code'` block out of `types/index.d.ts` into `types/state.d.ts`:
  - `export type State = { '<name>.k': … }`
  - `export type Tools = { 'mcp__mod-orchestrator__<tool>': … }` (or `{}`)
- Import these from `core/shared` instead of calling `$` directly:

| Instead of | Use |
|---|---|
| `$.store.x(…)` | `modStore($, '<name>').x(…)` |
| `$.ui.status(t)` | `modStatus($, '<name>', t)` |
| `$.ui.toast(t, o)` | `modToast($, '<name>', t, o)` |
| `$.clock.every(ms, fn)` | `modEvery($, '<name>', ms, fn)` |
| `$.prompt.submit(a)` | `modSubmit($, '<name>', a)` |

- Tool names: `mcp__<name>__x` becomes `mcp__mod-orchestrator__x`.
- A check that a prompt came from the mod itself (`origin.name === '<name>'`) becomes `senderOf(e.text) === '<name>'`.

## 3. Hooks

- **Without a matcher** (`on('turn.start', …)`): move each one out of `register()` to the module's top level:

  ```ts
  export async function onTurnStart($: EngineInterface, e: HookIn<'turn.start'>, next: HookNext<'turn.start'>)
  ```

  - The name is `on` + the event in PascalCase.
  - If the event is not yet in `CHAINED_EVENTS` (`core/mod.ts`), add it.
  - Variables that `register()` kept for its hooks move to module level.
  - Drop their `.catch(…)`: a failing link is passed over by the chain.
- **With a matcher** (`on('command.run', { command: 'x' }, …)`): these stay in `register()`. Give each a first line:
  - `if (stepsAside('<name>', '<event>', e)) return next(e)`
  - or `return offCommand('<name>')` / `return offTool('<name>')` for a hook without `next`.
  - Exceptions: drawing a `Pane`, and `session.start`.
- **Helpers:** any helper that receives `$` and is reached from an exported hook must be a `function` declaration, not an arrow function.

## 4. Instructions

- `prompt.compose` sections keep ids starting with `<name>:`; the orchestrator merges them into one section.
- Export the instruction text and set `meta.instructions` so `/mods check` can read it.
- If the instructions clash with another mod's, add a line to `MEETING_POINTS` in `core/prompt.ts`.

## 5. Finish

1. Run `/mods rebuild`. It rewrites `hooks/mods.generated.ts` and `types/index.d.ts`.
2. Run `claude plugin validate <plugin folder>` and fix what it reports.
3. Move the mod's tests next to its code and add `fillGaps(on, { skip })` from `tests/world.ts`. Then run `claude plugin test <plugin folder>`.
4. Run `/reload-plugins`, then `/mods check <name>`.
