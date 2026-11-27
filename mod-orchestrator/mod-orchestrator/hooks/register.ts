import type { Register } from 'claude-code'

import { setMods } from '../core/hooks'
import { registerManager } from '../manager/commands'
import { registerPanel } from '../manager/panel'
import { MODS, registerMods } from './mods.generated'

// Every bundled mod runs at once: none is chosen or routed to. Hooks several mods share run as one
// chain per event (core/chain.ts), and a mod turned off in mods.json steps aside without a reload.
export const register: Register = (on, options) => {
  setMods(MODS)
  registerMods(on, options)
  registerManager(on, MODS)
  registerPanel(on)
}
