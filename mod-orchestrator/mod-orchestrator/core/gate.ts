import type { ModMeta } from './mod'
import { isOn } from './state'
import { isRewriteEvent } from './turns'

// Which of a mod's hooks core/dispatch.ts leaves out of a chain: all of them while the mod is off
// in mods.json (a command or tool of its then says it is off), and, for the mods that sit them
// out, those of plain-talk's rewrite turns.

let skippers = new Set<string>()
// While the /mods menu is open the mods' rows above the prompt make room for it.
let isMenuUp = false

export const setMenuUp = (isUp: boolean) => {
  isMenuUp = isUp
}
export const hidesBands = () => isMenuUp

export const setGateMetas = (metas: readonly ModMeta[]) => {
  skippers = new Set(metas.filter(m => m.skipsRewriteTurns).map(m => m.name))
}

// True when the hook should step aside: its mod is off, or the event belongs to one of
// plain-talk's rewrite turns and the mod sits those out.
export function stepsAside(mod: string, event: string, e?: unknown) {
  if (!isOn(mod)) return true
  if (isMenuUp && event === 'ui.render' && (e as { component?: string } | undefined)?.component === 'AbovePrompt') return true

  return skippers.has(mod) && isRewriteEvent(event, e)
}

export const offCommand = (mod: string) => ({ text: `${mod} is turned off. /mods enable ${mod} turns it back on.` })

export const offTool = (mod: string) => ({ deny: `${mod} is turned off, so this tool does nothing. Carry on without it.` })
