import type { EngineInterface } from 'claude-code'

import { setGateMetas } from './gate'
import { inventoryOf, ownerOf } from './inventory'
import { TOOL_PREFIX, type BundledMod, type HookIn, type HookNext } from './mod'
import { mergeSections, type Section } from './prompt'
import { setStatusOrder, status } from './shared'
import { isOn, load, setMetas } from './state'
import { noteTurnStart } from './turns'

// The orchestrator's own hooks, first in each chain (hooks/mods.generated.ts): loading mods.json,
// merging the mods' instructions into one system-prompt section, hiding a turned-off mod's commands
// and tools, and tidying up after a mod is turned off mid-session.

let mods: readonly BundledMod[] = []
const names = () => mods.map(m => m.meta.name)

export function setMods(bundled: readonly BundledMod[]) {
  mods = bundled
  setMetas(bundled.map(m => m.meta))
  setGateMetas(bundled.map(m => m.meta))
  setStatusOrder(names())
}

export const enabledMap = () => Object.fromEntries(names().map(n => [n, isOn(n)]))

// Called after mods.json changed (from /mods, or a hand edit seen at turn start).
export async function applyChanges($: EngineInterface, before: Record<string, boolean>) {
  for (const mod of names()) {
    if (isOn(mod) || before[mod] === false) continue
    status($, mod, undefined)
    for (const id of (await inventoryOf($, mod)).panes) await $.ui.close({ id }).catch(() => {})
  }
  $.ui.invalidate('ui.render')
  $.ui.invalidate('command.describe')
  $.ui.invalidate('tool.describe')
}

export async function onSessionStart($: EngineInterface, e: HookIn<'session.start'>, next: HookNext<'session.start'>) {
  await load($)
  for (const mod of names()) await inventoryOf($, mod)
  return next(e)
}

// Picks up hand edits of mods.json at each prompt.
export async function onTurnStart($: EngineInterface, e: HookIn<'turn.start'>, next: HookNext<'turn.start'>) {
  noteTurnStart(e)
  if (e.agentId === undefined) {
    const before = enabledMap()
    const was = JSON.stringify(await load($))
    if (JSON.stringify(await load($, true)) !== was) await applyChanges($, before)
  }
  return next(e)
}

// First in the chain, so next(e) holds every mod's sections: they become one (core/prompt.ts).
export async function onPromptCompose($: EngineInterface, e: HookIn<'prompt.compose'>, next: HookNext<'prompt.compose'>) {
  const out = await next(e)
  await load($)
  return { sections: mergeSections(out.sections as Section[], names(), names().filter(isOn)) as typeof out.sections }
}

// A turned-off mod's commands leave the typeahead, and its tools leave the model's list.
export async function onCommandDescribe($: EngineInterface, e: HookIn<'command.describe'>, next: HookNext<'command.describe'>) {
  const owner = ownerOf('commands', e.command)
  const r = await next(e)
  return owner && !isOn(owner) ? { ...r, isHidden: true } : r
}

export async function onToolDescribe($: EngineInterface, e: HookIn<'tool.describe'>, next: HookNext<'tool.describe'>) {
  const owner = e.tool.startsWith(TOOL_PREFIX) ? ownerOf('tools', e.tool) : undefined
  return owner && !isOn(owner) ? next({ ...e, isDeferred: true }) : next(e)
}
