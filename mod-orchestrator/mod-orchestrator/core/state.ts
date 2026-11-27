import type { EngineInterface } from 'claude-code'

import type { ModMeta, SettingValue } from './mod'

// The one place mod state lives: ~/.claude/mod-orchestrator/mods.json, plain JSON a person can edit.
// It sits outside the plugin folder, so reinstalling or updating the plugin keeps it.

export type ModState = { enabled: boolean; config: Record<string, SettingValue> }
export type StateFile = { about: string; mods: Record<string, ModState> }

const ABOUT =
  'Mod Orchestrator state. "enabled" turns a bundled mod on or off; "config" holds its settings ' +
  '(/mods info <mod> describes each). Edit here or with /mods; hand edits apply from your next prompt.'

let metas: readonly ModMeta[] = []
let file: StateFile | null = null
let path = ''
// Why the last read of mods.json was not used, '' when it was.
let problem = ''

export const setMetas = (list: readonly ModMeta[]) => {
  metas = list
}
export const statePath = () => path
export const stateProblem = () => problem
export const stateDir = () => path.replace(/\/mods\.json$/, '')

export const defaultsOf = (meta: ModMeta): ModState => ({
  enabled: true,
  config: Object.fromEntries(Object.entries(meta.settings).map(([key, s]) => [key, s.default])),
})

const isRecord = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)

// Fills in the mods and settings the file lacks. Entries for mods no longer bundled are kept,
// so a removed mod's settings come back with it.
export const complete = (raw: unknown, list: readonly ModMeta[]): StateFile => {
  const mods: Record<string, ModState> = {}
  const given = isRecord(raw) && isRecord(raw.mods) ? raw.mods : {}
  for (const [name, v] of Object.entries(given)) {
    if (isRecord(v)) {
      mods[name] = {
        enabled: v.enabled !== false,
        config: isRecord(v.config) ? (v.config as Record<string, SettingValue>) : {},
      }
    }
  }
  for (const meta of list) {
    const d = defaultsOf(meta)
    const cur = mods[meta.name]
    mods[meta.name] = { enabled: cur ? cur.enabled : d.enabled, config: { ...d.config, ...cur?.config } }
  }

  return { about: ABOUT, mods }
}

// Reads mods.json (writing it with defaults the first time). `fresh` re-reads a file already read,
// to pick up hand edits; an unreadable file keeps the last good state and says why in stateProblem().
export async function load($: EngineInterface, fresh = false): Promise<StateFile> {
  if (file && !fresh) return file
  if (!path) path = `${await $.env.get('HOME')}/.claude/mod-orchestrator/mods.json`
  let raw: unknown
  if (await $.fs.exists(path)) {
    try {
      raw = JSON.parse(await $.fs.read(path))
      problem = ''
    } catch (err) {
      problem = `${path} is not valid JSON (${String(err)}); using the last good settings until it is fixed.`
      if (file) return file
    }
  }
  const next = complete(raw, metas)
  if (!problem && JSON.stringify(next) !== JSON.stringify(raw)) await write($, next)
  file = next

  return file
}

async function write($: EngineInterface, next: StateFile) {
  await $.fs.write(path, `${JSON.stringify(next, null, 2)}\n`)
}

// Changes the state and writes the file.
export async function save($: EngineInterface, change: (state: StateFile) => void) {
  const cur = await load($, true)
  const next: StateFile = JSON.parse(JSON.stringify(cur))
  change(next)
  await write($, next)
  file = next
}

// Synchronous reads for code that cannot wait (timers): before the first load, every mod is on.
export const isOn = (mod: string) => file?.mods[mod]?.enabled !== false

export const settingsOf = (mod: string): Record<string, SettingValue> => {
  const meta = metas.find(m => m.name === mod)
  return { ...(meta ? defaultsOf(meta).config : {}), ...file?.mods[mod]?.config }
}

// A mod's settings, read after mods.json is loaded.
export async function config($: EngineInterface, mod: string) {
  await load($)
  return settingsOf(mod)
}

export async function setConfig($: EngineInterface, mod: string, values: Record<string, SettingValue>) {
  await save($, state => {
    const entry = (state.mods[mod] ??= { enabled: true, config: {} })
    entry.config = { ...entry.config, ...values }
  })
}
