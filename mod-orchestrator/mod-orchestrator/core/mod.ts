import type { EventName, HookFor } from 'claude-code'

// The plugin every bundled mod now runs inside: its name prefixes the mods' state, tools and prompts.
export const PLUGIN = 'mod-orchestrator'
// What the model sees a bundled mod's tool as: `mcp__mod-orchestrator__<tool>`.
export const TOOL_PREFIX = `mcp__${PLUGIN}__`

export type SettingValue = string | number | boolean

// A bundled mod's hook without a matcher is an exported function declaration, on<Event>, typed
// with these; hooks/mods.generated.ts chains it with the other mods' hooks for the same event.
export type HookIn<P extends EventName> = Parameters<HookFor<P>>[1]
export type HookNext<P extends EventName> = Parameters<HookFor<P>>[2]

// The events whose hooks are chained that way, and the name each one's function has.
export const CHAINED_EVENTS = [
  'session.start',
  'session.end',
  'turn.start',
  'turn.complete',
  'prompt.submit',
  'prompt.compose',
  'prompt.attachment',
  'tool.call',
  'ui.close',
  'classic.Stop',
  'classic.CwdChanged',
  'command.describe',
  'tool.describe',
] as const
export const hookName = (event: string) => `on${event.split('.').map(p => p[0]!.toUpperCase() + p.slice(1)).join('')}`

// One setting a bundled mod keeps in mods.json, with its default.
export type Setting = {
  default: SettingValue
  // The allowed values of a string setting that is one of a few words.
  choices?: readonly string[]
  description: string
}

// What the orchestrator knows about a bundled mod: each mod folder's mod.ts.
export type ModMeta = {
  name: string
  version: string
  description: string
  // Where the mod came from before it was bundled.
  origin: { plugin: string; marketplace?: string; source: string }
  settings: Record<string, Setting>
  // Keys the mod's row above the prompt binds; two mods must not bind the same one.
  bandHotkeys?: readonly string[]
  // Sits out plain-talk's automatic rewrite turns (core/turns.ts).
  skipsRewriteTurns?: boolean
  // What the orchestrator changed in the mod's original code, shown by /mods info.
  changes: readonly string[]
  // The instructions the mod adds to Claude's system prompt, for /mods check.
  instructions?: () => string
}

// A bundled mod as hooks/mods.generated.ts lists it; that file also calls each mod's register.
export type BundledMod = { meta: ModMeta }
