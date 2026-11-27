import type { EngineInterface, ToastOptions } from 'claude-code'

import { isOn } from './state'

// As separate plugins, each mod had its own saved data, status line entry and toast. Inside one
// plugin they share those, so the mods call these helpers instead of `$.store`, `$.ui.status`,
// `$.ui.toast`, `$.clock.every` and `$.prompt.submit` directly.

// The part of `$.store` a mod's code may be handed; some mods type `$` structurally for tests.
type StoreLike = {
  get: (key: string) => Promise<unknown>
  set?: (key: string, value: unknown) => Promise<void>
  delete?: (key: string) => Promise<void>
}

// Saved data, under `<mod>/<key>` so two mods' keys never meet.
export function store($: { store: StoreLike }, mod: string) {
  return {
    get: (key: string) => $.store.get(`${mod}/${key}`),
    set: (key: string, value: unknown) => $.store.set!(`${mod}/${key}`, value),
    delete: (key: string) => $.store.delete!(`${mod}/${key}`),
  }
}

// The status line: one segment per mod, joined in bundle order.
const segments = new Map<string, string>()
let order: readonly string[] = []

export const setStatusOrder = (names: readonly string[]) => {
  order = names
}

export function status($: EngineInterface, mod: string, text: string | undefined) {
  if (text && isOn(mod)) segments.set(mod, text)
  else segments.delete(mod)
  const line = order.flatMap(name => segments.get(name) ?? []).join('  │  ')
  $.ui.status(line || undefined)
}

// Toasts: one plugin's newer toast replaces its older one, so a mod's toast waits for the one
// showing to end, unless that would take longer than MAX_WAIT_MS.
const TOAST_MS = 4_000
const MAX_WAIT_MS = 12_000
let freeAt = 0

export function toast($: EngineInterface, mod: string, text: string, options?: ToastOptions) {
  void (async () => {
    if (!isOn(mod)) return
    const now = await $.clock.now()
    const wait = Math.max(0, freeAt - now)
    const show = () => void $.ui.toast(text, options)
    if (wait === 0 || wait > MAX_WAIT_MS) {
      freeAt = now + (options?.timeoutMs ?? TOAST_MS)
      show()
      return
    }
    freeAt += options?.timeoutMs ?? TOAST_MS
    $.clock.after(wait, show)
  })().catch(() => {})
}

// Timers that pause while their mod is turned off.
export function every($: EngineInterface, mod: string, ms: number, fn: () => unknown) {
  return $.clock.every(ms, () => {
    if (isOn(mod)) void fn()
  })
}

export { offCommand, offTool, stepsAside } from './gate'
export { senderOf, submit } from './sent'
