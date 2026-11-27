import type { EngineInterface, On } from 'claude-code'

import { applyChanges, enabledMap } from '../core/hooks'
import { PLUGIN, type BundledMod, type HookIn, type HookNext, type SettingValue } from '../core/mod'
import { inventoryOf, scanSource } from '../core/inventory'
import { isOn, load, save, setConfig, settingsOf, stateDir, statePath, stateProblem } from '../core/state'
import { CATALOGUE_HOME, catalogue, catalogueProblem, loadCatalogue, pluginIdOf, ranked, stars, type CatalogueMod } from './catalogue'
import { checkBundled, checkInstructions, checkPlugin, merge, reportText } from './checks'
import { generatedSource, generatedTypes } from './generate'
import { claude, forgetPlugins, isEnabledHere, manifestOf, marketplaceOf, plugins, type Installed } from './plugins'

// /mods: one place to see, add, remove, turn on and off, configure and check every mod. Bundled
// mods are managed here (state in mods.json); other plugins go through Claude Code's own
// `claude plugin` commands, so their state stays in Claude Code's settings.

const HELP = `/mods: the Mod Manager
  /mods                              open the Mod Manager menu (arrow keys and Enter; Esc closes it)
  /mods list                         every mod, bundled and installed, with version and status
  /mods discover [words]             mods you could add: removed ones, local mod folders, and the community
                                     catalogue of mods (awesome-claude-code-mods)
  /mods info <mod>                   what a mod does and adds, its settings, what the bundle changed
  /mods install <name>               put back a bundled mod you removed, or install the catalogue's mod of that name
  /mods install <plugin>@<market>    install a plugin with Claude Code's installer, checked before it is turned on
  /mods install <owner>/<repo>       add a GitHub marketplace (or a folder holding one), then install from it
  /mods install <owner>/<repo>:<path>  install a mod from the catalogue, by the id /mods discover shows
  /mods install <folder> --bundle    copy a mod into this bundle; Claude adapts it (docs/BUNDLING.md)
  /mods remove <mod>                 take a mod out (bundled ones are moved aside, not deleted)
  /mods enable <mod> [--force]       turn on after a conflict check; --force turns on despite conflicts
  /mods disable <mod>                turn off without uninstalling
  /mods config [<mod> [key=value…]]  show or change settings, kept in ${'~'}/.claude/mod-orchestrator/mods.json
  /mods check [<mod>]                conflicts (duplicate names, the same mod twice, contradicting
                                     instructions) and overlaps (two mods on one dialog, tool or pane)
  /mods rebuild                      regenerate the bundle from the folders in mods/ (after bundling one)
info, remove, enable, disable and check take several mods at once: /mods disable clawd-pet idea-shelf`

const RELOAD = 'Run /reload-plugins to load the change.'

export const short = (text: string, max: number) => {
  const flat = text.replace(/\s+/g, ' ').trim()
  return flat.length > max ? `${flat.slice(0, max - 1)}…` : flat
}

const parseValue = (raw: string, current: SettingValue, choices?: readonly string[]): SettingValue | Error => {
  if (typeof current === 'boolean') {
    if (/^(true|on|yes|1)$/i.test(raw)) return true
    if (/^(false|off|no|0)$/i.test(raw)) return false
    return new Error(`expects true or false, not "${raw}"`)
  }
  if (typeof current === 'number') {
    const n = Number(raw)
    return Number.isFinite(n) ? n : new Error(`expects a number, not "${raw}"`)
  }
  if (choices && !choices.includes(raw)) return new Error(`must be one of ${choices.join(', ')}, not "${raw}"`)

  return raw
}

let mods: readonly BundledMod[] = []
let home = ''

// The menu /mods opens (drawn by manager/panel.tsx).
export const PANE = 'mods'
export const bundledMods = () => mods

// First registers /mods (or /modman, where Claude Code already has a /mods).
export async function onSessionStart($: EngineInterface, e: HookIn<'session.start'>, next: HookNext<'session.start'>) {
  home = (await $.env.get('HOME')) ?? ''
  const spec = {
    description: 'Mod Manager: opens a menu to turn mods on and off, change their settings, and find new ones',
    argumentHint: '[discover|info|install|remove|enable|disable|config|check|help] …',
  }
  await $.command.register({ name: 'mods', ...spec }).catch(() => $.command.register({ name: 'modman', ...spec }))
  return next(e)
}

const names = () => mods.map(m => m.meta.name)
const bundled = (name: string) => mods.find(m => m.meta.name === name)
export const tilde = (path: string) => (home && path.startsWith(home) ? `~${path.slice(home.length)}` : path)

async function pluginVersion($: EngineInterface) {
  return String((await manifestOf($, $.plugin.root))?.version ?? '?')
}

// An installed plugin by its id or, when only one has it, its name.
async function findPlugin($: EngineInterface, name: string): Promise<Installed | undefined> {
  const { installed } = await plugins($)
  const exact = installed.find(p => p.id === name)
  if (exact) return exact
  const byName = installed.filter(p => p.id.split('@')[0] === name)
  return byName.length === 1 ? byName[0] : undefined
}

// What to say when no one mod has that name: none has it, or several installed plugins do.
async function missing($: EngineInterface, name: string) {
  const ids = (await plugins($)).installed.filter(p => p.id.split('@')[0] === name).map(p => p.id)
  if (ids.length > 1) return `${ids.length} plugins are called ${name}: ${ids.join(', ')}. Name the one you mean in full.`

  return `No mod called "${name}". /mods lists yours; /mods discover finds new ones.`
}

const removedDir = () => `${stateDir()}/removed`

// Bundled mods that were removed and can be put back.
export async function removedMods($: EngineInterface) {
  if (!(await $.fs.exists(removedDir()))) return []
  // A folder back in mods/ is bundled again, whether or not the session has reloaded since.
  const gone = []
  for (const e of await $.fs.list(removedDir())) {
    if (e.kind === 'dir' && !(await $.fs.exists(`${$.plugin.root}/mods/${e.name}`))) gone.push(e.name)
  }
  return gone
}

async function run($: EngineInterface, argv: string[]) {
  const r = await $.process.run(argv)
  if (r.exitCode !== 0) throw new Error(`${argv[0]} failed: ${r.stderr.trim().slice(-300)}`)
}

// Rewrites the generated list of bundled mods (and their state contract) after one is added or removed.
async function writeGenerated($: EngineInterface, list: readonly string[]) {
  const files = []
  const hooked: Record<string, ReturnType<typeof scanSource>> = {}
  for (const name of list) {
    const dir = `${$.plugin.root}/mods/${name}`
    files.push({ name, types: await $.fs.read(`${dir}/types/index.d.ts`), state: await $.fs.read(`${dir}/types/state.d.ts`) })
    hooked[name] = []
    for (const entry of await $.fs.list(`${dir}/hooks`)) {
      if (entry.kind === 'file' && /\.(tsx?|jsx?|mjs|cjs|mts|cts)$/.test(entry.name) && !entry.name.includes('.test.')) {
        hooked[name].push(...scanSource(await $.fs.read(`${dir}/hooks/${entry.name}`)))
      }
    }
  }
  await $.fs.write(`${$.plugin.root}/hooks/mods.generated.ts`, generatedSource(list, hooked))
  await $.fs.write(`${$.plugin.root}/types/index.d.ts`, generatedTypes(files))
}

export async function list($: EngineInterface) {
  await load($, true)
  const w = Math.max(...names().map(n => n.length))
  const lines = [
    `Mod Orchestrator ${await pluginVersion($)} · ${mods.length} bundled mods · settings: ${tilde(statePath())}`,
    ...(stateProblem() ? [`⚠ ${stateProblem()}`] : []),
    '',
    'Bundled (all in this plugin):',
    ...mods.map(m => `  ${isOn(m.meta.name) ? 'on ' : 'off'}  ${m.meta.name.padEnd(w)}  ${m.meta.version.padEnd(7)}${short(m.meta.description, 72)}`),
  ]
  try {
    const others = (await plugins($)).installed.filter(p => !p.id.startsWith(`${PLUGIN}@`))
    const pw = Math.max(0, ...others.map(p => p.id.length))
    lines.push('', 'Other installed plugins (state in Claude Code\'s own settings):')
    for (const p of others) {
      const about = String((await manifestOf($, p.installPath))?.description ?? '')
      const where = p.scope === 'user' ? '' : ` (${p.scope})`
      lines.push(`  ${isEnabledHere(p) ? 'on ' : 'off'}  ${p.id.padEnd(pw)}  ${p.version.slice(0, 12).padEnd(13)}${short(about, 60)}${where}`)
    }
    if (!others.length) lines.push('  none')
  } catch (err) {
    lines.push('', `Other installed plugins could not be listed: ${String(err)}`)
  }
  lines.push('', '/mods help lists every command.')

  return lines.join('\n')
}

async function discover($: EngineInterface, words: string[]) {
  const lines: string[] = []
  const gone = await removedMods($)
  if (gone.length) lines.push('Removed from the bundle (/mods install <name> puts one back):', ...gone.map(name => `  ${name}`))
  const modsDir = `${home}/.claude/mods`
  if (await $.fs.exists(modsDir)) {
    const local: string[] = []
    for (const e of await $.fs.list(modsDir)) {
      const m = e.kind === 'dir' ? await manifestOf($, `${modsDir}/${e.name}`) : null
      if (m) local.push(`  ${tilde(`${modsDir}/${e.name}`)}  ${String(m.version ?? '')}  ${short(String(m.description ?? ''), 70)}`)
    }
    if (local.length) lines.push('', 'Mod folders on this computer (/mods install <folder> --bundle):', ...local)
  }
  await loadCatalogue($)
  const have = new Map((await plugins($).catch(() => ({ installed: [] as Installed[] }))).installed.map(p => [p.id, p]))
  const origins = new Set(mods.map(m => m.meta.origin.plugin))
  const match = (m: CatalogueMod) => words.every(w => `${m.name} ${m.description} ${m.author}`.toLowerCase().includes(w.toLowerCase()))
  const pool = ranked(catalogue().filter(match))
  lines.push(
    '',
    `Mods from the community catalogue${words.length ? ` matching "${words.join(' ')}"` : ''} (${CATALOGUE_HOME}; /mods install <id>):`,
  )
  if (catalogueProblem()) lines.push(`  The catalogue: ${catalogueProblem()}`)
  for (const m of pool.slice(0, 15)) {
    const p = have.get(pluginIdOf(m))
    const mark = p ? ` (installed, ${isEnabledHere(p) ? 'on' : 'off'})` : origins.has(m.name) ? ' (already bundled)' : ''
    lines.push(`  ${m.id}${mark}  ${stars(m.stars)}${m.directory ? ' · in Anthropic\'s directory' : ''}  ${short(m.description, 60)}`)
  }
  if (!pool.length) lines.push('  nothing matches')
  if (pool.length > 15) lines.push(`  …and ${pool.length - 15} more: /mods discover <words> narrows them; the /mods menu browses them all.`)

  return lines.join('\n').trim()
}

export async function info($: EngineInterface, name: string) {
  const mod = bundled(name)
  if (mod) {
    const m = mod.meta
    const adds = await inventoryOf($, name)
    const settings = settingsOf(name)
    const lines = [
      `${m.name} ${m.version} · ${isOn(name) ? 'on' : 'off'} · bundled`,
      m.description,
      `From: ${m.origin.plugin}${m.origin.marketplace ? ` (${m.origin.marketplace} marketplace)` : ''}, ${m.origin.source}`,
      `Adds: ${[
        adds.commands.length ? `commands ${adds.commands.map(c => `/${c}`).join(', ')}` : '',
        adds.tools.length ? `tools for Claude ${adds.tools.join(', ')}` : '',
        adds.panes.length ? `panes ${adds.panes.join(', ')}` : '',
      ].filter(Boolean).join(' · ') || 'hooks only'}`,
      `Hooks: ${adds.hooks.join(', ')}`,
    ]
    const keys = Object.keys(m.settings)
    lines.push('', keys.length ? `Settings (/mods config ${name} <key>=<value>):` : 'Settings: none')
    for (const k of keys) {
      const s = m.settings[k]!
      lines.push(`  ${k} = ${String(settings[k])}${s.choices ? ` (${s.choices.join(' | ')})` : ''}  ${s.description}`)
    }
    lines.push('', 'Changed for the bundle:', ...m.changes.map(c => `  - ${c}`), '', `Its own docs: ${tilde(`${$.plugin.root}/mods/${name}/README.md`)}`)

    return lines.join('\n')
  }
  const p = await findPlugin($, name)
  if (!p) return missing($, name)
  const details = await claude($, ['plugin', 'details', p.id])

  return `${p.id} · ${isEnabledHere(p) ? 'on' : 'off'} · installed as its own plugin (${p.scope} scope)\n${details.stdout.trim()}`
}

// Installs a marketplace plugin, keeps it off while it is checked, then turns it on.
async function installPlugin($: EngineInterface, id: string, force: boolean) {
  const twin = mods.find(m => m.meta.origin.plugin === id.split('@')[0])
  if (twin && !force) {
    return `${id} is ${twin.meta.name}, which is already bundled here. Installing it too would run it twice. (--force installs it anyway.)`
  }
  const have = (await plugins($)).installed.find(p => p.id === id)
  if (have) return `${id} is already installed${isEnabledHere(have) ? ' and on' : `; it is off, and /mods enable ${id} turns it on`}.`
  const inst = await claude($, ['plugin', 'install', id], 300_000)
  if (inst.exitCode !== 0) return `Claude Code could not install ${id}:\n${(inst.stderr || inst.stdout).trim()}`
  await claude($, ['plugin', 'disable', id])
  forgetPlugins()
  const p = await findPlugin($, id)
  if (!p) return `Installed ${id}, but it does not show in the plugin list. ${RELOAD}`
  const report = await checkPlugin($, mods, p)
  if (report.conflicts.length && !force) {
    return `${reportText(`Installed ${id}, but did not turn it on`, report)}\n\n/mods enable ${id} --force turns it on anyway.`
  }
  await claude($, ['plugin', 'enable', id])
  forgetPlugins()

  return `${reportText(`Installed ${id} and turned it on`, report)}\n${RELOAD}`
}

// Installs a mod from the community catalogue: from Anthropic's plugin directory when it is there,
// else from the marketplace file in its GitHub repository (added to Claude Code first, as
// /plugin marketplace add does). Either way it is checked before it is turned on.
export async function installMod($: EngineInterface, m: CatalogueMod, force: boolean) {
  if (m.directory) return installPlugin($, m.directory, force)
  if (!m.marketplace) return `${m.name} has no marketplace to install it from. Its code: ${m.url}`
  const named = (a: { name: string; marketplaceName: string }) => a.name === m.name && a.marketplaceName === m.marketplace
  const listed = (await plugins($)).available.find(named)
  if (listed) return installPlugin($, listed.pluginId, force)
  const add = await claude($, ['plugin', 'marketplace', 'add', m.repo], 300_000)
  if (add.exitCode !== 0) return `Claude Code could not add ${m.author}'s marketplace (${m.repo}):\n${(add.stderr || add.stdout).trim()}`
  forgetPlugins()
  const found = (await plugins($)).available.find(a => a.name === m.name && (a.marketplaceName === m.marketplace || a.pluginId.endsWith(`@${m.marketplace}`)))
  if (found) return installPlugin($, found.pluginId, force)

  return `Added ${m.author}'s marketplace (${m.repo}), but it lists no plugin called ${m.name}. /mods discover ${m.name} shows what it has.`
}

// A plain name: a bundled mod or a plugin you already have, else the catalogue's mod of that name.
async function installByName($: EngineInterface, name: string, force: boolean) {
  if (bundled(name) && !force) {
    return `${name} is already bundled${isOn(name) ? ' and on' : `; it is off, and /mods enable ${name} turns it on`}.`
  }
  const have = await findPlugin($, name)
  if (have) return `${have.id} is already installed${isEnabledHere(have) ? ' and on' : `; it is off, and /mods enable ${have.id} turns it on`}.`
  await loadCatalogue($)
  const found = ranked(catalogue().filter(m => m.name.toLowerCase() === name.toLowerCase()))
  if (found.length === 1) return installMod($, found[0]!, force)
  if (!found.length) {
    const why = catalogueProblem() ? ` (the catalogue: ${catalogueProblem()})` : ''
    return `Nothing called ${name} to install${why}. /mods discover ${name} searches the catalogue of mods.`
  }
  return [
    `${found.length} mods are called ${name}. Install one by its id:`,
    ...found.slice(0, 8).map(m => `  /mods install ${m.id}  ${stars(m.stars)} · by ${m.author}${m.directory ? " · in Anthropic's directory" : ''}`),
    ...(found.length > 8 ? [`  …and ${found.length - 8} more: /mods discover ${name}`] : []),
  ].join('\n')
}

export async function install($: EngineInterface, target: string, flags: Set<string>) {
  const force = flags.has('--force')
  // A bundled mod that was removed: move it back.
  const parked = `${removedDir()}/${target}`
  if (!target.includes('/') && !target.includes('@') && (await $.fs.exists(parked))) {
    if (bundled(target) && (await $.fs.exists(`${$.plugin.root}/mods/${target}`))) return `${target} is already bundled.`
    const order = names().filter(n => n !== target)
    const was = (await $.fs.exists(`${parked}.order`)) ? (await $.fs.read(`${parked}.order`)).split('\n') : []
    // After the nearest mod that came before it and is still bundled; last when nothing says.
    const after = was.slice(0, Math.max(0, was.indexOf(target))).filter(n => order.includes(n)).at(-1)
    order.splice(was.includes(target) ? (after ? order.indexOf(after) + 1 : 0) : order.length, 0, target)
    await run($, ['mv', parked, `${$.plugin.root}/mods/${target}`])
    await writeGenerated($, order)
    const before = enabledMap()
    await save($, s => {
      s.mods[target] = { enabled: true, config: s.mods[target]?.config ?? {} }
    })
    if (bundled(target)) await applyChanges($, before)
    return `Put ${target} back in the bundle. ${RELOAD}`
  }
  if (target.includes('@') && !target.includes('/')) return installPlugin($, target, force)
  if (/^[\w.-]+\/[\w.-]+:/.test(target)) {
    await loadCatalogue($)
    const m = catalogue().find(c => c.id === target)
    return m ? installMod($, m, force) : `No mod with the id ${target} in the catalogue. /mods discover <words> finds one.`
  }
  if (/^[\w.-]+$/.test(target)) return installByName($, target, force)

  const isPath = /^[~./]/.test(target)
  const folder = isPath ? target.replace(/^~(?=\/)/, home) : ''
  if (isPath && flags.has('--bundle')) {
    const m = await manifestOf($, folder)
    if (!m || typeof m.name !== 'string') return `${target} is not a mod folder: it has no .claude-plugin/plugin.json.`
    if (await $.fs.exists(`${$.plugin.root}/mods/${m.name}`)) return `A bundled mod is already called ${m.name}.`
    await run($, ['cp', '-R', folder, `${$.plugin.root}/mods/${m.name}`])
    void $.prompt
      .submit({
        text:
          `[mod-orchestrator] Bundle the mod just copied to ${$.plugin.root}/mods/${m.name}: follow ${$.plugin.root}/docs/BUNDLING.md ` +
          'step by step, run its checks, and tell me what you changed.',
      })
      .catch(() => {})
    return `Copied ${tilde(folder)} to mods/${m.name}. Claude adapts it next (docs/BUNDLING.md); when it is done, ${RELOAD.toLowerCase()}`
  }
  if (isPath && !(await marketplaceOf($, folder))) {
    return (await manifestOf($, folder))
      ? `${target} is a single mod without a marketplace file. /mods install ${target} --bundle adds it to this bundle; claude --plugin-dir ${target} tries it for one session.`
      : `${target} holds neither a mod nor a marketplace.`
  }

  // A marketplace: a folder holding one, or a GitHub repository.
  const source = isPath ? folder : target.replace(/^github:/, '')
  const before = new Set((await plugins($)).available.map(a => a.pluginId))
  const add = await claude($, ['plugin', 'marketplace', 'add', source], 300_000)
  if (add.exitCode !== 0) return `Claude Code could not add the marketplace ${target}:\n${(add.stderr || add.stdout).trim()}`
  forgetPlugins()
  const fresh = (await plugins($)).available.filter(a => !before.has(a.pluginId))
  if (fresh.length === 1) return installPlugin($, fresh[0]!.pluginId, force)
  if (!fresh.length) return `Added the marketplace ${target}; it lists nothing new. /mods discover <words> finds its plugins.`

  return [
    `Added the marketplace ${target}. It has ${fresh.length} plugins; install the ones you want:`,
    ...fresh.map(a => `  /mods install ${a.pluginId}  ${short(a.description ?? '', 70)}`),
  ].join('\n')
}

export async function remove($: EngineInterface, name: string) {
  if (bundled(name)) {
    const before = enabledMap()
    await save($, s => {
      s.mods[name] = { enabled: false, config: s.mods[name]?.config ?? {} }
    })
    await applyChanges($, before)
    await run($, ['mkdir', '-p', removedDir()])
    const parked = `${removedDir()}/${name}`
    if (await $.fs.exists(parked)) await run($, ['mv', parked, `${parked}.${await $.clock.now()}`])
    await run($, ['mv', `${$.plugin.root}/mods/${name}`, parked])
    // The bundle's order, so putting it back puts it back in its place.
    await $.fs.write(`${parked}.order`, names().join('\n'))
    await writeGenerated($, names().filter(n => n !== name))
    return `Removed ${name}: it stopped now, and its folder is in ${tilde(parked)} (/mods install ${name} puts it back). ${RELOAD}`
  }
  const p = await findPlugin($, name)
  if (!p) return missing($, name)
  const r = await claude($, ['plugin', 'uninstall', p.id])
  forgetPlugins()

  return r.exitCode === 0 ? `Uninstalled ${p.id}. ${RELOAD}` : `Claude Code could not uninstall ${p.id}:\n${(r.stderr || r.stdout).trim()}`
}

export async function enable($: EngineInterface, name: string, force: boolean) {
  const external = await plugins($).then(r => r.installed).catch(() => [])
  if (bundled(name)) {
    if (isOn(name)) return `${name} is already on.`
    const report = merge(await checkBundled($, mods, name, external), await checkInstructions($, mods, name))
    if (report.conflicts.length && !force) {
      return `${reportText(`${name} stays off`, report)}\n\n/mods enable ${name} --force turns it on anyway.`
    }
    const before = enabledMap()
    await save($, s => {
      s.mods[name] = { enabled: true, config: s.mods[name]?.config ?? {} }
    })
    await applyChanges($, before)
    return report.conflicts.length || report.overlaps.length ? reportText(`${name} is on`, report) : `${name} is on.`
  }
  const p = await findPlugin($, name)
  if (!p) return missing($, name)
  if (isEnabledHere(p)) return `${p.id} is already on.`
  const report = await checkPlugin($, mods, p)
  if (report.conflicts.length && !force) {
    return `${reportText(`${p.id} stays off`, report)}\n\n/mods enable ${p.id} --force turns it on anyway.`
  }
  const r = await claude($, ['plugin', 'enable', p.id])
  forgetPlugins()

  return r.exitCode === 0 ? `${reportText(`${p.id} is on`, report)}\n${RELOAD}` : `Claude Code could not enable ${p.id}:\n${r.stderr.trim()}`
}

export async function disable($: EngineInterface, name: string) {
  if (bundled(name)) {
    if (!isOn(name)) return `${name} is already off.`
    const before = enabledMap()
    await save($, s => {
      s.mods[name] = { enabled: false, config: s.mods[name]?.config ?? {} }
    })
    await applyChanges($, before)
    return `${name} is off. /mods enable ${name} turns it back on.`
  }
  const p = await findPlugin($, name)
  if (!p) return missing($, name)
  if (!isEnabledHere(p)) return `${p.id} is already off.`
  const r = await claude($, ['plugin', 'disable', p.id])
  forgetPlugins()

  return r.exitCode === 0 ? `${p.id} is off. ${RELOAD}` : `Claude Code could not disable ${p.id}:\n${r.stderr.trim()}`
}

export async function configure($: EngineInterface, name: string | undefined, pairs: string[]) {
  await load($, true)
  const show = (n: string) => {
    const m = bundled(n)!.meta
    const s = settingsOf(n)
    const keys = Object.keys(m.settings)
    return keys.length ? `${n}: ${keys.map(k => `${k}=${String(s[k])}`).join('  ')}` : `${n}: no settings`
  }
  if (!name) return [`Settings live in ${tilde(statePath())} (edit it directly, or /mods config <mod> key=value):`, ...names().map(show)].join('\n')
  const mod = bundled(name)
  if (!mod) {
    const p = await findPlugin($, name)
    if (!p) return missing($, name)
    const r = await claude($, ['plugin', 'configure', p.id])
    return `${p.id} is its own plugin; Claude Code keeps its options (also under /config).\n${r.stdout.trim() || r.stderr.trim()}`
  }
  if (!pairs.length) return (await info($, name)).split('\n\nChanged for the bundle:')[0]!
  const values: Record<string, SettingValue> = {}
  const current = settingsOf(name)
  for (const pair of pairs) {
    const at = pair.indexOf('=')
    const key = at > 0 ? pair.slice(0, at) : pair
    const setting = mod.meta.settings[key]
    if (!setting) {
      return `${name} has no setting "${key}". Its settings: ${Object.keys(mod.meta.settings).join(', ') || 'none'}. Use key=value.`
    }
    if (at < 0) {
      const options = setting.choices ?? (typeof setting.default === 'boolean' ? ['on', 'off'] : [])
      return `${name}.${key} is ${String(current[key] ?? setting.default)}. To change it: /mods config ${name} ${key}=<value>${options.length ? ` (${options.join(', ')})` : ''}.`
    }
    const value = parseValue(pair.slice(at + 1), current[key] ?? setting.default, setting.choices)
    if (value instanceof Error) return `${name}.${key} ${value.message}.`
    values[key] = value
  }
  await setConfig($, name, values)
  await applyChanges($, enabledMap())

  return `${show(name)}  (saved to ${tilde(statePath())})`
}

export async function check($: EngineInterface, name: string | undefined) {
  const external = await plugins($).then(r => r.installed).catch(() => [] as Installed[])
  if (name && bundled(name)) {
    return reportText(name, merge(await checkBundled($, mods, name, external), await checkInstructions($, mods, name)))
  }
  if (name) {
    const p = await findPlugin($, name)
    return p ? reportText(p.id, await checkPlugin($, mods, p)) : missing($, name)
  }
  const reports = []
  for (const m of mods.filter(m => isOn(m.meta.name))) reports.push(await checkBundled($, mods, m.meta.name, external))
  for (const p of external.filter(p => isEnabledHere(p) && !p.id.startsWith(`${PLUGIN}@`))) reports.push(await checkPlugin($, mods, p))
  reports.push(await checkInstructions($, mods))
  const all = merge(...reports)
  // Each pair was checked from both sides.
  const dedupe = (lines: string[]) => [...new Map(lines.map(l => [l.split(' ').sort().join(' '), l])).values()]

  return reportText('Every mod that is on', { conflicts: dedupe(all.conflicts), overlaps: dedupe(all.overlaps), notes: all.notes })
}

// Rewrites the generated files from the mod folders present: the bundle's order, then new ones.
async function rebuild($: EngineInterface) {
  const dir = `${$.plugin.root}/mods`
  const ready: string[] = []
  for (const entry of await $.fs.list(dir)) {
    const ok = entry.kind === 'dir' && (await $.fs.exists(`${dir}/${entry.name}/mod.ts`)) && (await $.fs.exists(`${dir}/${entry.name}/types/state.d.ts`))
    if (ok) ready.push(entry.name)
  }
  const order = [...names().filter(n => ready.includes(n)), ...ready.filter(n => !names().includes(n)).sort()]
  await writeGenerated($, order)
  return `Rebuilt the bundle from mods/: ${order.join(', ')}. ${RELOAD}`
}

async function answer($: EngineInterface, args: string) {
  const words = args.trim().split(/\s+/).filter(Boolean)
  const flags = new Set(words.filter(w => w.startsWith('--')))
  const [said = 'list', ...targets] = words.filter(w => !w.startsWith('--'))
  const verb = said.toLowerCase()
  const [target, ...rest] = targets
  // Each mod named, in turn: /mods disable clawd-pet idea-shelf.
  const each = async (ask: string, one: (name: string) => Promise<string>) => {
    if (!targets.length) return ask
    const out: string[] = []
    for (const name of targets) out.push(await one(name))
    return out.join('\n\n')
  }
  try {
    // /mods alone opens the menu; where nothing can draw it (claude -p), it prints the list.
    if (!words.length) {
      const opened = await $.ui
        .open({ id: PANE, title: 'Mods', focus: true, closeOnEscape: true, holdToasts: true, rows: 30 })
        .catch(() => ({ isPlaced: false }))
      if (opened.isPlaced) return 'Opened the Mod Manager: ↑↓ move, Enter opens, type to search, 1 2 3 switch tabs, Esc goes back or closes. If the arrows do not move the ❯ pointer, press ctrl+x then Tab. (/mods help lists the typed commands.)'
    }
    if (flags.has('--help') || verb === '-h') return HELP
    switch (verb) {
      case 'help':
        return HELP
      case 'list':
        return await list($)
      case 'discover':
        return await discover($, targets)
      case 'info':
        return await each('Which mod? /mods info <mod>', name => info($, name))
      case 'install':
        // A folder's path may hold spaces; anything else is one thing to install per word.
        if (target && /^[~./]/.test(target)) return await install($, targets.join(' '), flags)
        return await each('What to install? /mods help shows the forms.', name => install($, name, flags))
      case 'remove':
        return await each('Which mod? /mods remove <mod>', name => remove($, name))
      case 'enable':
        return await each('Which mod? /mods enable <mod>', name => enable($, name, flags.has('--force')))
      case 'disable':
        return await each('Which mod? /mods disable <mod>', name => disable($, name))
      case 'config':
        return await configure($, target, rest)
      case 'check':
        return targets.length ? await each('', name => check($, name)) : await check($, undefined)
      case 'rebuild':
        return await rebuild($)
      default:
        return `There is no "/mods ${said}".\n\n${HELP}`
    }
  } catch (err) {
    return `/mods ${verb} failed: ${String(err)}`
  }
}

// The /mods command, answered by the functions above.
export function registerManager(on: On, all: readonly BundledMod[]) {
  mods = all
  on('command.run', { command: 'mods' }, async ($, e) => ({ text: await answer($, e.args) }))
  on('command.run', { command: 'modman' }, async ($, e) => ({ text: await answer($, e.args) }))
}
