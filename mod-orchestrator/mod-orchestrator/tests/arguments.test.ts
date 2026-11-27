import { expect, mock, test, type Engine } from 'claude-code/testing'
import type { On } from 'claude-code'

import { MODS } from '../hooks/mods.generated'

// Every typed form of /mods, right and wrong. A home folder, the mod folders, Claude Code's plugin
// list and the catalogue are held in memory: the `claude plugin …` commands answer as Claude Code
// does and change the list they print, and `mv` and `cp` move folders in it. Nothing here reaches
// the real computer.

const HOME = '/home/test'
const STATE = `${HOME}/.claude/mod-orchestrator/mods.json`
const REMOVED = `${HOME}/.claude/mod-orchestrator/removed`

type Plugin = { id: string; version: string; scope: string; enabled: boolean; installPath: string }
type Offer = { pluginId: string; name: string; marketplaceName: string; description?: string }

type Setup = {
  // Plugins installed outside the bundle, and what the known marketplaces offer.
  installed?: Plugin[]
  available?: Offer[]
  // What `claude plugin marketplace add <source>` adds, by source.
  markets?: Record<string, Offer[]>
  // `claude plugin …` commands that fail, by how they start ("install bad@market").
  failing?: string[]
  // Bundled mods moved aside by an earlier /mods remove.
  parked?: string[]
  // Folders in mods/ beside the bundled ones: true when ready to bundle (mod.ts and its types).
  extra?: Record<string, boolean>
  // Other files: mods.json as left by an earlier session, mod folders a person has.
  files?: Record<string, string>
  // The instructions check's answer.
  contradictions?: { between: string[]; what: string; severity: string }[]
  // The commands a plugin adds, by its id (its commands/ folder).
  commands?: Record<string, string[]>
}

// The commands the plugin ran (`claude` left out of its own) and what it logged, in the current test.
const runs: string[] = []
const logs: string[] = []

const plugin = (id: string, enabled = true): Plugin => ({ id, version: '1.0.0', scope: 'user', enabled, installPath: `/plugins/${id}` })
const offer = (pluginId: string, description = ''): Offer => ({ pluginId, name: pluginId.split('@')[0]!, marketplaceName: pluginId.split('@')[1]!, description })

// The community catalogue: one mod in Anthropic's directory, one with a marketplace in its
// repository, a copy of a bundled mod, and two mods that share a name.
const entry = (owner: string, name: string, more: Record<string, unknown> = {}) => ({
  id: `${owner}/${name}:.`,
  repo: `${owner}/${name}`,
  name,
  description: `${name} does a thing`,
  author: owner,
  url: `https://github.com/${owner}/${name}`,
  kind: 'mod',
  archived: false,
  stars: 10,
  reach: { level: 1, name: 'reads', labels: ['reads files'] },
  validate: { status: 'passed' },
  directory: null,
  marketplaces: [{ path: '.claude-plugin/marketplace.json', name: `${name}-market`, status: 'passed' }],
  ...more,
})
const CATALOGUE = {
  generated: '2026-10-15T06:15:28.072Z',
  mods: [
    entry('someone', 'token-weather', { directory: { plugin: 'token-weather@anthropic-plugin-directory' }, marketplaces: [] }),
    entry('someone', 'blast-radius', { stars: 900 }),
    entry('someone', 'clawd-pet', { stars: 50 }),
    entry('ana', 'pomodoro', { stars: 30 }),
    entry('ben', 'pomodoro', { stars: 3 }),
  ],
}

function world(on: On, setup: Setup = {}) {
  runs.length = 0
  logs.length = 0
  const files = new Map<string, string>(Object.entries(setup.files ?? {}))
  const installed = [...(setup.installed ?? [])]
  let available = [...(setup.available ?? [])]
  const bundle = new Set([...MODS.map(m => m.meta.name), ...Object.keys(setup.extra ?? {})])
  const parked = new Set(setup.parked ?? [])
  const unready = new Set(Object.entries(setup.extra ?? {}).filter(([, ready]) => !ready).map(([name]) => name))

  // A path inside a folder in the plugin's mods/ (the plugin's folder is not under HOME), or in removed/.
  const inMods = (path: string) => (path.startsWith(HOME) ? undefined : /\/mods\/([\w.-]+)(\/.*)?$/.exec(path) ?? undefined)
  const inRemoved = (path: string) => (path.startsWith(`${REMOVED}/`) ? path.slice(REMOVED.length + 1).split('/') : undefined)
  const pluginCommands = (path: string) => Object.entries(setup.commands ?? {}).find(([id]) => path === `/plugins/${id}/commands`)?.[1]
  const exists = (path: string) => {
    if (files.has(path) || [...files.keys()].some(k => k.startsWith(`${path}/`)) || pluginCommands(path)) return true
    if (path === REMOVED) return parked.size > 0
    const parkedPart = inRemoved(path)
    if (parkedPart) return parked.has(parkedPart[0]!)
    const m = inMods(path)
    if (!m || !bundle.has(m[1]!)) return false
    return !(unready.has(m[1]!) && (m[2] === '/mod.ts' || m[2] === '/types/state.d.ts'))
  }
  // What a mod's own files hold, as far as the generated list and the checks read them: clawd-pet
  // answers /clawd, two mods draw their own panes, and two draw on Claude's question dialog.
  const HOOKS: Record<string, string> = {
    'clawd-pet': "on('command.run', { command: 'clawd' }, h)\non('ui.render', { component: 'AskUserQuestion' }, h)",
    'design-direction': "on('ui.render', { component: 'AskUserQuestion' }, h)",
    'idea-shelf': "on('ui.render', { component: 'Pane', requestId: 'idea-shelf' }, h)",
    'session-monitor': "on('ui.render', { component: 'Pane', requestId: 'session-monitor' }, h)",
  }
  const modFile = (path: string) =>
    path.endsWith('/types/state.d.ts')
      ? 'export interface State {}\n'
      : path.endsWith('.d.ts')
        ? 'export {}\n'
        : path.endsWith('/hooks/register.tsx')
          ? (HOOKS[inMods(path)?.[1] ?? ''] ?? '')
          : ''
  const folderOf = (path: string) => (path.startsWith(`${REMOVED}/`) ? { set: parked, name: inRemoved(path)![0]! } : { set: bundle, name: inMods(path)?.[1] ?? '' })

  mock.clock(on)
  mock.store(on)
  mock.env(on, { HOME })
  on('fs.exists', ($, e) => ({ value: exists(e.path) }) as never)
  on('fs.read', ($, e) => (files.has(e.path) ? { value: files.get(e.path) } : exists(e.path) ? { value: modFile(e.path) } : { deny: `${e.path}: not found` }) as never)
  on('fs.write', ($, e) => {
    files.set(e.path, e.text)
    return { value: undefined } as never
  })
  on('fs.list', ($, e) => {
    const dir = (name: string) => ({ name, kind: 'dir' })
    if (e.path === REMOVED) return { value: [...parked].map(dir) } as never
    if (e.path === `${HOME}/.claude/mods`) {
      const names = [...files.keys()].filter(k => k.startsWith(`${e.path}/`)).map(k => k.slice(e.path.length + 1).split('/')[0]!)
      return { value: [...new Set(names)].map(dir) } as never
    }
    const m = inMods(`${e.path}/`.replace(/\/$/, ''))
    if (!m && e.path.endsWith('/mods') && !e.path.startsWith(HOME)) return { value: [...bundle].map(dir) } as never
    if (m && m[2] === '/hooks') return { value: [{ name: 'register.tsx', kind: 'file' }] } as never
    const added = pluginCommands(e.path)
    if (added) return { value: added.map(c => ({ name: `${c}.md`, kind: 'file' })) } as never
    return { value: [] } as never
  })
  on('process.run', ($, e) => {
    const [bin = '', ...args] = e.argv
    const line = args.join(' ')
    const ok = (stdout = '') => ({ value: { exitCode: 0, stdout, stderr: '' } }) as never
    if (bin === 'mv') {
      runs.push(e.argv.join(' '))
      const from = folderOf(args[0]!)
      const to = folderOf(args[1]!)
      from.set.delete(from.name)
      to.set.add(to.name)
      return ok()
    }
    if (bin === 'cp' || bin === 'mkdir') {
      runs.push(e.argv.join(' '))
      if (bin === 'cp') bundle.add(folderOf(args.at(-1)!).name)
      return ok()
    }
    runs.push(line)
    const [, verb, ...rest] = args
    if ((setup.failing ?? []).some(f => `${verb} ${rest.join(' ')}`.startsWith(f))) {
      return { value: { exitCode: 1, stdout: '', stderr: `✘ Failed: ${line}` } } as never
    }
    const id = rest[0] ?? ''
    const found = installed.find(p => p.id === id || p.id.split('@')[0] === id)
    switch (verb) {
      case 'list':
        return ok(JSON.stringify({ installed, available }))
      case 'marketplace':
        available = [...available, ...(setup.markets?.[rest[1] ?? ''] ?? [])]
        return ok('✔ Successfully added marketplace')
      case 'install':
        if (!found) installed.push(plugin(id))
        return ok(`✔ Successfully installed plugin: ${id} (scope: user)`)
      case 'enable':
      case 'disable':
        if (found) found.enabled = verb === 'enable'
        return ok(`✔ Successfully ${verb}d plugin`)
      case 'uninstall':
        if (found) installed.splice(installed.indexOf(found), 1)
        return ok('✔ Successfully uninstalled plugin')
      case 'details':
        return ok(`${id}: 1 command, 2 hooks`)
      case 'configure':
        return ok('language = auto (not set)')
      default:
        return ok()
    }
  })
  on('http.fetch', () => ({ value: { status: 200, ok: true, headers: {}, text: JSON.stringify(CATALOGUE) } }) as never)
  on('model.complete', () => ({ value: { isAnswered: true, text: JSON.stringify({ conflicts: setup.contradictions ?? [] }) } }) as never)
  on('command.list', () => ({ value: [] }) as never)
  on('command.register', ($, e) => ({ value: { command: e.name } }) as never)
  on('tool.register', () => ({ value: {} }) as never)
  on('session.start', ($, e) => ({ cwd: e.cwd }) as never)
  on('session.cwd', () => ({ value: '/work' }) as never)
  on('session.root', () => ({ value: '/work' }) as never)
  on('session.id', () => ({ value: 'test-session' }) as never)
  // Where nothing can draw the menu, as under `claude -p`.
  on('ui.open', () => ({ value: { isPlaced: false } }) as never)
  on('ui.status', () => ({ value: undefined }) as never)
  on('ui.toast', () => ({ value: undefined }) as never)
  on('ui.close', () => ({ value: undefined }) as never)
  on('ui.panes', () => ({ value: [] }) as never)
  on('audio.play', () => ({ value: undefined }) as never)
  on('ui.render', () => ({ type: 'Text', props: {}, children: ['engine band'] }) as never)
  on('ui.log', ($, e) => {
    logs.push(e.text)
    return { value: undefined } as never
  })
  return { files, installed, bundle, parked }
}

const start = ($: Engine) => $.session.start({ cwd: '/work' } as never)
const mods = async ($: Engine, args: string, command = 'mods') => (await $.command.run({ command, args } as never)).text ?? ''
const state = (files: Map<string, string>) => JSON.parse(files.get(STATE) ?? '{}') as { mods: Record<string, { enabled: boolean; config: Record<string, unknown> }> }
const generated = (files: Map<string, string>) => [...files].find(([path]) => path.endsWith('/hooks/mods.generated.ts'))?.[1] ?? ''
const noFailures = () => expect(logs.filter(l => l.includes('hook failed'))).toEqual([])
// A mods.json from an earlier session, with these bundled mods turned off.
const off = (...names: string[]) => ({ [STATE]: JSON.stringify({ mods: Object.fromEntries(names.map(n => [n, { enabled: false }])) }) })

test('help, -h and --help print every form; a word /mods does not know says so', async ($, on) => {
  world(on)
  await start($)
  for (const args of ['help', 'HELP', '-h', '--help', 'install --help']) {
    expect(await mods($, args)).toContain('/mods install <owner>/<repo>:<path>')
  }
  const unknown = await mods($, 'frobnicate clawd-pet')
  expect(unknown).toContain('There is no "/mods frobnicate"')
  expect(unknown).toContain('/mods enable <mod> [--force]')
  expect(await mods($, 'help', 'modman')).toContain('/mods: the Mod Manager')
  noFailures()
})

test('/mods alone prints the list where no menu can open; list shows each mod on or off, and the other plugins', async ($, on) => {
  world(on, { installed: [plugin('warp@claude-code-warp'), plugin('scroll-world@scroll-world', false)], files: off('clawd-pet') })
  await start($)
  const listed = await mods($, 'list')
  expect(await mods($, '')).toBe(listed)
  expect(await mods($, 'LIST')).toBe(listed)
  expect(listed).toContain('Mod Orchestrator')
  expect(listed).toMatch(/off {2}clawd-pet/)
  expect(listed).toMatch(/on {3}plain-talk/)
  expect(listed).toMatch(/on {3}warp@claude-code-warp/)
  expect(listed).toMatch(/off {2}scroll-world@scroll-world/)
  expect(listed).toContain('settings: ~/.claude/mod-orchestrator/mods.json')
  noFailures()
})

test('discover lists removed mods, mod folders on the computer and the catalogue, and marks what you have', async ($, on) => {
  world(on, {
    parked: ['old-helper'],
    installed: [plugin('token-weather@anthropic-plugin-directory', false)],
    files: { [`${HOME}/.claude/mods/my-mod/.claude-plugin/plugin.json`]: JSON.stringify({ name: 'my-mod', version: '0.3.0', description: 'My own mod' }) },
  })
  await start($)
  const all = await mods($, 'discover')
  expect(all).toContain('Removed from the bundle')
  expect(all).toContain('old-helper')
  expect(all).toContain('~/.claude/mods/my-mod  0.3.0  My own mod')
  expect(all).toContain('someone/blast-radius:.')
  expect(all).toContain('someone/clawd-pet:. (already bundled)')
  expect(all).toContain('someone/token-weather:. (installed, off)')
  // Anthropic's directory first, then by stars.
  expect(all.indexOf('token-weather:.')).toBeLessThan(all.indexOf('blast-radius:.'))

  const some = await mods($, 'discover POMODORO')
  expect(some).toContain('ana/pomodoro:.')
  expect(some).toContain('ben/pomodoro:.')
  expect(some).not.toContain('blast-radius')
  expect(await mods($, 'discover nothing-like-this')).toContain('nothing matches')
  noFailures()
})

test('info shows a bundled mod, an installed plugin, several at once, and says when there is no such mod', async ($, on) => {
  world(on, { installed: [plugin('warp@claude-code-warp'), plugin('lint@market-a'), plugin('lint@market-b')] })
  await start($)
  const pet = await mods($, 'info clawd-pet')
  expect(pet).toContain('clawd-pet 0.1.0 · on · bundled')
  expect(pet).toContain('Settings (/mods config clawd-pet <key>=<value>):')
  expect(pet).toContain('hat = random')
  expect(pet).toContain('Changed for the bundle:')

  const warp = await mods($, 'info warp')
  expect(warp).toContain('warp@claude-code-warp · on · installed as its own plugin (user scope)')
  expect(warp).toContain('1 command, 2 hooks')
  expect(runs).toContain('plugin details warp@claude-code-warp')

  const both = await mods($, 'info clawd-pet idea-shelf')
  expect(both).toContain('clawd-pet 0.1.0')
  expect(both).toContain('idea-shelf 0.2.0')

  expect(await mods($, 'info nope')).toContain('No mod called "nope"')
  expect(await mods($, 'info lint')).toContain('2 plugins are called lint: lint@market-a, lint@market-b')
  expect(await mods($, 'info')).toBe('Which mod? /mods info <mod>')
  noFailures()
})

test('enable and disable turn bundled mods on and off, several at once, and say when nothing changes', async ($, on) => {
  const { files } = world(on)
  await start($)
  expect(await mods($, 'enable clawd-pet')).toBe('clawd-pet is already on.')
  expect(await mods($, 'disable clawd-pet idea-shelf')).toBe(
    'clawd-pet is off. /mods enable clawd-pet turns it back on.\n\nidea-shelf is off. /mods enable idea-shelf turns it back on.',
  )
  expect(state(files).mods['clawd-pet']?.enabled).toBe(false)
  expect(state(files).mods['idea-shelf']?.enabled).toBe(false)
  expect(await mods($, 'disable clawd-pet')).toBe('clawd-pet is already off.')
  expect(await mods($, 'Enable clawd-pet')).toContain('clawd-pet is on')
  expect(state(files).mods['clawd-pet']?.enabled).toBe(true)
  expect(await mods($, 'enable nope')).toContain('No mod called "nope"')
  expect(await mods($, 'enable')).toBe('Which mod? /mods enable <mod>')
  expect(await mods($, 'disable')).toBe('Which mod? /mods disable <mod>')
  noFailures()
})

test('enable refuses a mod whose instructions contradict yours, and --force turns it on anyway', async ($, on) => {
  const contradiction = { between: ['plain-talk', 'your ~/.claude/CLAUDE.md'], what: 'One says explain every term, the other says never explain.', severity: 'contradiction' }
  const { files } = world(on, { files: off('plain-talk'), contradictions: [contradiction] })
  await start($)
  const refused = await mods($, 'enable plain-talk')
  expect(refused).toContain('plain-talk stays off: 1 conflict.')
  expect(refused).toContain('One says explain every term')
  expect(refused).toContain('/mods enable plain-talk --force turns it on anyway.')
  expect(state(files).mods['plain-talk']?.enabled).toBe(false)

  // The flag counts wherever it is.
  expect(await mods($, 'enable --force plain-talk')).toContain('plain-talk is on: 1 conflict.')
  expect(state(files).mods['plain-talk']?.enabled).toBe(true)
  noFailures()
})

test('enable and disable reach installed plugins through Claude Code, by id or by name', async ($, on) => {
  const { installed } = world(on, {
    installed: [plugin('warp@claude-code-warp'), plugin('clawd-pet@claude-mods', false)],
    failing: ['enable broken@market'],
  })
  installed.push(plugin('broken@market', false))
  await start($)
  expect(await mods($, 'disable warp')).toBe('warp@claude-code-warp is off. Run /reload-plugins to load the change.')
  expect(await mods($, 'disable warp')).toBe('warp@claude-code-warp is already off.')
  expect(runs.filter(r => r === 'plugin disable warp@claude-code-warp')).toHaveLength(1)
  expect(await mods($, 'enable warp@claude-code-warp')).toContain('warp@claude-code-warp is on')
  expect(await mods($, 'enable warp')).toBe('warp@claude-code-warp is already on.')

  // A separate copy of a bundled mod that is on would run twice.
  const twin = await mods($, 'enable clawd-pet@claude-mods')
  expect(twin).toContain('clawd-pet@claude-mods stays off: 1 conflict.')
  expect(twin).toContain('already bundled and on')
  expect(runs).not.toContain('plugin enable clawd-pet@claude-mods')
  expect(await mods($, 'enable clawd-pet@claude-mods --force')).toContain('clawd-pet@claude-mods is on: 1 conflict.')
  expect(runs).toContain('plugin enable clawd-pet@claude-mods')

  expect(await mods($, 'enable broken@market')).toContain('Claude Code could not enable broken@market')
  noFailures()
})

test('remove moves a bundled mod aside and install puts it back; remove uninstalls an installed plugin', async ($, on) => {
  const { files, bundle, parked } = world(on, { installed: [plugin('warp@claude-code-warp'), plugin('stuck@market')], failing: ['uninstall stuck@market'] })
  await start($)
  const removed = await mods($, 'remove clawd-pet')
  expect(removed).toContain('Removed clawd-pet: it stopped now, and its folder is in ~/.claude/mod-orchestrator/removed/clawd-pet')
  expect(bundle.has('clawd-pet')).toBe(false)
  expect(parked.has('clawd-pet')).toBe(true)
  expect(state(files).mods['clawd-pet']?.enabled).toBe(false)
  expect(generated(files)).not.toContain("'../mods/clawd-pet/mod'")
  expect(generated(files)).toContain("'../mods/idea-shelf/mod'")
  expect(await mods($, 'discover')).toContain('Removed from the bundle (/mods install <name> puts one back):\n  clawd-pet')

  expect(await mods($, 'install clawd-pet')).toBe('Put clawd-pet back in the bundle. Run /reload-plugins to load the change.')
  expect(bundle.has('clawd-pet')).toBe(true)
  expect(parked.has('clawd-pet')).toBe(false)
  expect(state(files).mods['clawd-pet']?.enabled).toBe(true)
  // Back in its place, between plain-talk and design-direction.
  const back = generated(files)
  const at = (name: string) => back.indexOf(`'../mods/${name}/mod'`)
  expect(at('plain-talk')).toBeGreaterThan(-1)
  expect(at('plain-talk')).toBeLessThan(at('clawd-pet'))
  expect(at('clawd-pet')).toBeLessThan(at('design-direction'))

  expect(await mods($, 'remove warp')).toBe('Uninstalled warp@claude-code-warp. Run /reload-plugins to load the change.')
  expect(runs).toContain('plugin uninstall warp@claude-code-warp')
  expect(await mods($, 'remove stuck')).toContain('Claude Code could not uninstall stuck@market')
  expect(await mods($, 'remove nope')).toContain('No mod called "nope"')
  expect(await mods($, 'remove')).toBe('Which mod? /mods remove <mod>')
  noFailures()
})

test('install by plugin id installs it off, checks it, then turns it on; a clash or a copy of a bundled mod needs --force', async ($, on) => {
  world(on, { failing: ['install bad@market'], commands: { 'pet-tricks@tools': ['clawd'] } })
  await start($)
  const done = await mods($, 'install lint@tools')
  expect(done).toContain('Installed lint@tools and turned it on: no conflicts.')
  expect(runs.filter(r => r.includes('lint@tools'))).toEqual(['plugin install lint@tools', 'plugin disable lint@tools', 'plugin enable lint@tools'])
  expect(await mods($, 'install lint@tools')).toBe('lint@tools is already installed and on.')
  expect(runs.filter(r => r === 'plugin install lint@tools')).toHaveLength(1)

  expect(await mods($, 'install bad@market')).toContain('Claude Code could not install bad@market')

  const twin = await mods($, 'install clawd-pet@claude-mods')
  expect(twin).toContain('is clawd-pet, which is already bundled here')
  expect(runs).not.toContain('plugin install clawd-pet@claude-mods')
  expect(await mods($, 'install clawd-pet@claude-mods --force')).toContain('Installed clawd-pet@claude-mods and turned it on: 1 conflict.')

  // Its /clawd would clash with clawd-pet's: installed, and left off until --force.
  const clash = await mods($, 'install pet-tricks@tools')
  expect(clash).toContain('Installed pet-tricks@tools, but did not turn it on: 1 conflict.')
  expect(clash).toContain("/clawd from pet-tricks@tools has the same name as clawd-pet's command.")
  expect(clash).toContain('/mods enable pet-tricks@tools --force turns it on anyway.')
  expect(runs).not.toContain('plugin enable pet-tricks@tools')
  expect(await mods($, 'enable pet-tricks@tools --force')).toContain('pet-tricks@tools is on: 1 conflict.')
  expect(runs).toContain('plugin enable pet-tricks@tools')
  noFailures()
})

test('install <owner>/<repo> adds the marketplace, then installs its one plugin or lists several', async ($, on) => {
  world(on, {
    markets: {
      'someone/one-tool': [offer('hammer@one-tool')],
      'someone/toolbox': [offer('saw@toolbox', 'Cuts things'), offer('drill@toolbox', 'Makes holes')],
    },
    failing: ['marketplace add someone/missing'],
  })
  await start($)
  expect(await mods($, 'install someone/one-tool')).toContain('Installed hammer@one-tool and turned it on')
  expect(runs).toContain('plugin marketplace add someone/one-tool')

  const box = await mods($, 'install someone/toolbox')
  expect(box).toContain('Added the marketplace someone/toolbox. It has 2 plugins; install the ones you want:')
  expect(box).toContain('/mods install saw@toolbox  Cuts things')
  expect(runs).not.toContain('plugin install saw@toolbox')

  expect(await mods($, 'install someone/empty')).toContain('Added the marketplace someone/empty; it lists nothing new.')
  expect(await mods($, 'install someone/missing')).toContain('Claude Code could not add the marketplace someone/missing')
  noFailures()
})

test('install by catalogue id, or by a plain name, finds the mod in the catalogue', async ($, on) => {
  world(on, { installed: [plugin('warp@claude-code-warp')], markets: { 'someone/blast-radius': [offer('blast-radius@blast-radius-market')] } })
  await start($)
  expect(await mods($, 'install someone/token-weather:.')).toContain('Installed token-weather@anthropic-plugin-directory and turned it on')
  expect(runs).not.toContain('plugin marketplace add someone/token-weather')

  // Not in Anthropic's directory: its repository's marketplace is added first.
  expect(await mods($, 'install blast-radius')).toContain('Installed blast-radius@blast-radius-market and turned it on')
  expect(runs).toContain('plugin marketplace add someone/blast-radius')

  const two = await mods($, 'install pomodoro')
  expect(two).toContain('2 mods are called pomodoro. Install one by its id:')
  expect(two.indexOf('ana/pomodoro:.')).toBeLessThan(two.indexOf('ben/pomodoro:.'))

  expect(await mods($, 'install clawd-pet')).toBe('clawd-pet is already bundled and on.')
  expect(await mods($, 'install warp')).toBe('warp@claude-code-warp is already installed and on.')
  expect(await mods($, 'install nothing-like-this')).toBe('Nothing called nothing-like-this to install. /mods discover nothing-like-this searches the catalogue of mods.')
  expect(await mods($, 'install nobody/nothing:.')).toContain('No mod with the id nobody/nothing:. in the catalogue')
  expect(runs.filter(r => r.startsWith('plugin marketplace add') && !r.endsWith('blast-radius'))).toEqual([])
  expect(await mods($, 'install')).toBe('What to install? /mods help shows the forms.')
  noFailures()
})

test('install <folder> --bundle copies a mod in for Claude to adapt; a folder without --bundle is explained', async ($, on) => {
  const manifest = (name: string) => JSON.stringify({ name, version: '0.1.0' })
  world(on, {
    files: {
      [`${HOME}/My Mods/timer/.claude-plugin/plugin.json`]: manifest('timer'),
      [`${HOME}/pet/.claude-plugin/plugin.json`]: manifest('clawd-pet'),
      [`${HOME}/market/.claude-plugin/marketplace.json`]: JSON.stringify({ name: 'market', plugins: [] }),
    },
    markets: { [`${HOME}/market`]: [offer('ruler@market')] },
  })
  await start($)
  // A path may hold spaces.
  const copied = await mods($, 'install ~/My Mods/timer --bundle')
  expect(copied).toContain('Copied ~/My Mods/timer to mods/timer. Claude adapts it next (docs/BUNDLING.md)')
  expect(runs.find(r => r.startsWith('cp -R'))).toMatch(/^cp -R \/home\/test\/My Mods\/timer .*\/mods\/timer$/)

  expect(await mods($, 'install ~/pet --bundle')).toBe('A bundled mod is already called clawd-pet.')
  expect(await mods($, 'install ~/nowhere --bundle')).toBe('~/nowhere is not a mod folder: it has no .claude-plugin/plugin.json.')
  expect(await mods($, 'install ~/My Mods/timer')).toContain('is a single mod without a marketplace file. /mods install ~/My Mods/timer --bundle adds it')
  expect(await mods($, 'install ~/nowhere')).toBe('~/nowhere holds neither a mod nor a marketplace.')

  // A folder holding a marketplace is added like a GitHub one.
  expect(await mods($, 'install ~/market')).toContain('Installed ruler@market and turned it on')
  expect(runs).toContain(`plugin marketplace add ${HOME}/market`)
  noFailures()
})

test('config shows every setting, one mod, or one value, and saves only values that fit', async ($, on) => {
  const { files } = world(on, { installed: [plugin('token-weather@anthropic-plugin-directory')] })
  await start($)
  const all = await mods($, 'config')
  expect(all).toContain('Settings live in ~/.claude/mod-orchestrator/mods.json')
  expect(all).toContain('clawd-pet: hat=random  shades=false  hidden=false')
  expect(all).toContain('assumption-tracker: no settings')

  const one = await mods($, 'config plain-talk')
  expect(one).toContain('level = beginner (beginner | expert | off)')
  expect(one).not.toContain('Changed for the bundle')
  expect(await mods($, 'config plain-talk level')).toBe('plain-talk.level is beginner. To change it: /mods config plain-talk level=<value> (beginner, expert, off).')
  expect(await mods($, 'config clawd-pet shades')).toBe('clawd-pet.shades is false. To change it: /mods config clawd-pet shades=<value> (on, off).')

  expect(await mods($, 'config plain-talk alertAfterSeconds=45 sound=no level=expert')).toContain('plain-talk: level=expert  alertAfterSeconds=45  sound=false')
  expect(state(files).mods['plain-talk']?.config).toEqual({ level: 'expert', alertAfterSeconds: 45, sound: false })
  for (const [value, saved] of [['on', true], ['0', false], ['YES', true], ['false', false]] as const) {
    await mods($, `config clawd-pet shades=${value}`)
    expect(state(files).mods['clawd-pet']?.config.shades).toBe(saved)
  }

  // One value that does not fit, and none of the others is saved.
  expect(await mods($, 'config plain-talk level=beginner alertAfterSeconds=soon')).toBe('plain-talk.alertAfterSeconds expects a number, not "soon".')
  expect(state(files).mods['plain-talk']?.config.level).toBe('expert')
  expect(await mods($, 'config plain-talk level=wizard')).toBe('plain-talk.level must be one of beginner, expert, off, not "wizard".')
  expect(await mods($, 'config assumption-tracker colour=red')).toContain('assumption-tracker has no setting "colour". Its settings: none.')

  expect(await mods($, 'config token-weather')).toContain('token-weather@anthropic-plugin-directory is its own plugin; Claude Code keeps its options')
  expect(runs).toContain('plugin configure token-weather@anthropic-plugin-directory')
  expect(await mods($, 'config nope x=1')).toContain('No mod called "nope"')
  noFailures()
})

test('check looks at every mod that is on, at one mod, or at several, and says what is not a clash once', async ($, on) => {
  const classic = JSON.stringify({ hooks: { SessionStart: [], Stop: [], PostToolUse: [] } })
  world(on, { installed: [plugin('warp@claude-code-warp')], files: { '/plugins/warp@claude-code-warp/hooks/hooks.json': classic } })
  await start($)
  const all = await mods($, 'check')
  expect(all).toContain('Every mod that is on: no conflicts.')
  // Two mods on one dialog overlap; two mods each drawing a pane of its own, or a plugin's classic
  // hooks on the same moment as the mods', do not.
  expect(all).toMatch(/(clawd-pet and design-direction|design-direction and clawd-pet) both hook ui\.render \(AskUserQuestion\)\./)
  expect(all).not.toContain('(Pane)')
  expect(all).not.toContain('warp@claude-code-warp hooks')
  expect(all.split('Rows above the prompt stack').length).toBe(2)
  expect(await mods($, 'check clawd-pet')).toContain('clawd-pet: no conflicts.')
  expect(await mods($, 'check warp')).toContain('warp@claude-code-warp: no conflicts.')
  const both = await mods($, 'check clawd-pet warp')
  expect(both).toContain('clawd-pet: no conflicts.')
  expect(both).toContain('warp@claude-code-warp: no conflicts.')
  expect(await mods($, 'check nope')).toContain('No mod called "nope"')
  noFailures()
})

test('check reports instructions that contradict each other', async ($, on) => {
  world(on, { contradictions: [{ between: ['plain-talk', 'idea-shelf'], what: 'One says act now, the other says shelve it.', severity: 'contradiction' }] })
  await start($)
  const found = await mods($, 'check')
  expect(found).toContain('Every mod that is on: 1 conflict.')
  expect(found).toContain('Instructions — plain-talk vs idea-shelf: One says act now, the other says shelve it.')
  noFailures()
})

test('rebuild lists the bundle from the folders in mods/, keeping its order and adding ready new ones', async ($, on) => {
  const { files } = world(on, { extra: { 'zeta-mod': true, 'half-mod': false } })
  await start($)
  const said = await mods($, 'rebuild')
  expect(said).toBe(`Rebuilt the bundle from mods/: ${[...MODS.map(m => m.meta.name), 'zeta-mod'].join(', ')}. Run /reload-plugins to load the change.`)
  expect(generated(files)).toContain("'../mods/zeta-mod/mod'")
  expect(generated(files)).not.toContain('half-mod')
  noFailures()
})
