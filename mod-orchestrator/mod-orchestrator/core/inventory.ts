import type { EngineInterface } from 'claude-code'

import { CHAINED_EVENTS, TOOL_PREFIX, hookName } from './mod'

// What each bundled mod hooks and answers, read off its source the way `claude plugin validate`
// reads a hooks module: every on('<event>', { matcher }) call, with constants the matcher names
// resolved from the same file. /mods info shows it; /mods check compares it between mods.

export type Inventory = {
  commands: string[]
  tools: string[]
  panes: string[]
  // `event` or `event (component|tool|command)`, once each.
  hooks: string[]
  // `id`: the pane a ui.render hook draws (its requestId), when it names one.
  events: { event: string; on?: string; id?: string }[]
}

const cache = new Map<string, Inventory>()

// `exported`: the hook is an exported on<Event> function, chained by hooks/mods.generated.ts.
export type Hooked = { event: string; fields: Map<string, string>; exported?: string }

// Every hook in a source file: on('<event>', { field: value }) calls (a field naming a constant of
// the file reads as the constant's value; a list of values is left out) and on<Event> exports.
export function scanSource(source: string): Hooked[] {
  const consts = new Map([...source.matchAll(/const (\w+) = '([^']*)'/g)].map(m => [m[1]!, m[2]!]))
  const calls = [...source.matchAll(/\bon\(\s*'([\w.]+)'\s*(?:,\s*\{([^}]*)\})?/g)].map(call => ({
    event: call[1]!,
    fields: new Map(
      [...(call[2] ?? '').matchAll(/(\w+):\s*(?:'([^']*)'|(\w+))/g)].map(m => [m[1]!, m[2] ?? consts.get(m[3]!) ?? m[3]!]),
    ),
  }))
  const exported = new Set([...source.matchAll(/^export (?:async )?function (on[A-Z]\w*)\(/gm)].map(m => m[1]!))
  const chained = CHAINED_EVENTS.filter(event => exported.has(hookName(event))).map(event => ({
    event,
    fields: new Map<string, string>(),
    exported: hookName(event),
  }))

  return [...calls, ...chained]
}

export async function inventoryOf($: EngineInterface, mod: string): Promise<Inventory> {
  const known = cache.get(mod)
  if (known) return known
  const dir = `${$.plugin.root}/mods/${mod}/hooks`
  const inv: Inventory = { commands: [], tools: [], panes: [], hooks: [], events: [] }
  const entries = (await $.fs.exists(dir)) ? await $.fs.list(dir) : []
  for (const entry of entries) {
    if (entry.kind !== 'file' || !/\.(tsx?|jsx?|mjs|cjs|mts|cts)$/.test(entry.name) || entry.name.includes('.test.')) continue
    for (const { event, fields } of scanSource(await $.fs.read(`${dir}/${entry.name}`))) {
      const on = fields.get('component') ?? fields.get('tool') ?? fields.get('command')
      inv.events.push({ event, on, id: fields.get('requestId') })
      const label = on === undefined ? event : `${event} (${on})`
      if (!inv.hooks.includes(label)) inv.hooks.push(label)
      const command = fields.get('command')
      const tool = fields.get('tool')
      const pane = fields.get('component') === 'Pane' ? fields.get('requestId') : undefined
      if (event === 'command.run' && command && !inv.commands.includes(command)) inv.commands.push(command)
      if (event === 'tool.call' && tool?.startsWith(TOOL_PREFIX) && !inv.tools.includes(tool)) inv.tools.push(tool)
      if (pane && !inv.panes.includes(pane)) inv.panes.push(pane)
    }
  }
  cache.set(mod, inv)

  return inv
}

export const ownerOf = (kind: 'commands' | 'tools', value: string) =>
  [...cache.entries()].find(([, inv]) => inv[kind].includes(value))?.[0]
