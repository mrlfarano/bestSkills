import type { EngineInterface } from 'claude-code'

// Plugins installed outside the bundle are Claude Code's to manage: this file only drives the
// built-in `claude plugin` commands (list, install, uninstall, enable, disable, details,
// marketplace add) and reads what they print.

export type Installed = {
  id: string
  version: string
  scope: string
  enabled: boolean
  installPath: string
  projectPath?: string
  projectEnabled?: boolean
}
export type Available = {
  pluginId: string
  name: string
  description?: string
  marketplaceName: string
  installCount?: number
}

let bin = ''
let cache: { installed: Installed[]; available: Available[] } | null = null

export const forgetPlugins = () => {
  cache = null
}

// Runs `claude <args>`: `claude` on PATH, else the default install location.
export async function claude($: EngineInterface, args: readonly string[], timeoutMs = 120_000) {
  const home = await $.env.get('HOME')
  for (const candidate of bin ? [bin] : ['claude', `${home}/.local/bin/claude`]) {
    try {
      const run = await $.process.run([candidate, ...args], { timeoutMs })
      bin = candidate
      return run
    } catch (err) {
      if (bin) throw err
    }
  }
  throw new Error('the claude command was not found on PATH or in ~/.local/bin')
}

// Installed plugins that apply here (user scope, or this project), one row per id.
export async function plugins($: EngineInterface) {
  if (cache) return cache
  const run = await claude($, ['plugin', 'list', '--available', '--json'])
  if (run.exitCode !== 0) throw new Error(`claude plugin list failed: ${run.stderr.trim().slice(-300)}`)
  const parsed = JSON.parse(run.stdout) as { installed?: Installed[]; available?: Available[] }
  const cwd = await $.session.cwd()
  const rows = new Map<string, Installed>()
  for (const p of parsed.installed ?? []) {
    const here = p.scope === 'user' || p.projectPath === cwd
    if (!here) continue
    const cur = rows.get(p.id)
    if (!cur || (p.scope !== 'user' && cur.scope === 'user')) rows.set(p.id, p)
  }
  cache = { installed: [...rows.values()], available: parsed.available ?? [] }

  return cache
}

export const isEnabledHere = (p: Installed) => (p.scope === 'user' ? p.enabled : p.projectEnabled ?? p.enabled)

async function readJson($: EngineInterface, path: string): Promise<Record<string, unknown> | null> {
  try {
    return (await $.fs.exists(path)) ? (JSON.parse(await $.fs.read(path)) as Record<string, unknown>) : null
  } catch {
    return null
  }
}

export function manifestOf($: EngineInterface, folder: string) {
  return readJson($, `${folder}/.claude-plugin/plugin.json`)
}

export function marketplaceOf($: EngineInterface, folder: string) {
  return readJson($, `${folder}/.claude-plugin/marketplace.json`)
}

// What a plugin folder adds, read off its files: command and skill names, classic hook events,
// and whether it has a hooks module (whose events only a load reveals).
export async function inspect($: EngineInterface, folder: string) {
  const names = async (dir: string, pick: (n: string, kind: string) => string | null) => {
    if (!(await $.fs.exists(dir))) return []
    return (await $.fs.list(dir)).flatMap(entry => pick(entry.name, entry.kind) ?? [])
  }
  const commands = await names(`${folder}/commands`, n => (n.endsWith('.md') ? n.slice(0, -3) : null))
  const skills = await names(`${folder}/skills`, (n, kind) => (kind === 'dir' ? n : null))
  const hooks = (await readJson($, `${folder}/hooks/hooks.json`)) ?? {}
  const classic = hooks.hooks && typeof hooks.hooks === 'object' ? Object.keys(hooks.hooks) : []

  return { commands, skills, classic, hasModule: Array.isArray(hooks.modules) && hooks.modules.length > 0 }
}
