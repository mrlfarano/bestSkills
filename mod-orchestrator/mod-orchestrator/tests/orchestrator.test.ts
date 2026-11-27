import { expect, mock, test, type Engine, type Mounted } from 'claude-code/testing'
import type { On } from 'claude-code'

import { setGateMetas, stepsAside } from '../core/gate'
import { setStatusOrder, status } from '../core/shared'
import { noteTurnStart } from '../core/turns'
import { MODS } from '../hooks/mods.generated'

const HOME = '/home/test'
const STATE = `${HOME}/.claude/mod-orchestrator/mods.json`
const BAND = { hasSurvey: false, isWorking: false, maxRows: 30, bodyColumns: 120 } as never

// A home folder in memory (mods.json lives there), a plugin list (empty unless a test gives one),
// and a model that finds no conflicts: everything the plugin reaches outside itself.
function world(on: On, installed: readonly object[] = []) {
  const files = new Map<string, string>()
  logs.length = 0
  mock.clock(on)
  mock.store(on)
  mock.env(on, { HOME })
  on('fs.exists', ($, e) => ({ value: files.has(e.path) }) as never)
  on('fs.read', ($, e) => (files.has(e.path) ? { value: files.get(e.path) } : { deny: `${e.path}: not found` }) as never)
  on('fs.write', ($, e) => {
    files.set(e.path, e.text)
    return { value: undefined } as never
  })
  on('fs.list', () => ({ value: [] }) as never)
  runs.length = 0
  on('process.run', ($, e) => {
    runs.push(e.argv.slice(1).join(' '))
    return { value: { exitCode: 0, stdout: JSON.stringify({ installed, available: [] }), stderr: '' } } as never
  })
  on('http.fetch', () => ({ value: { status: 200, ok: true, headers: {}, text: JSON.stringify(CATALOGUE) } }) as never)
  on('model.complete', () => ({ value: { isAnswered: true, text: '{"conflicts": []}' } }) as never)
  on('command.list', () => ({ value: [] }) as never)
  on('command.register', ($, e) => ({ value: { command: e.name } }) as never)
  on('tool.register', () => ({ value: {} }) as never)
  on('session.start', ($, e) => ({ cwd: e.cwd }) as never)
  on('session.cwd', () => ({ value: '/work' }) as never)
  on('session.root', () => ({ value: '/work' }) as never)
  on('session.id', () => ({ value: 'test-session' }) as never)
  on('ui.status', () => ({ value: undefined }) as never)
  on('ui.toast', () => ({ value: undefined }) as never)
  on('ui.close', () => ({ value: undefined }) as never)
  // The engine's own row above the prompt, beneath the mods' rows.
  on('ui.render', () => ({ type: 'Text', props: {}, children: ['engine band'] }) as never)
  on('ui.log', ($, e) => {
    logs.push(e.text)
    return { value: undefined } as never
  })
  return files
}

// What the plugin logged in the current test (a failing mod hook says why here), and the
// `claude` commands it ran.
const logs: string[] = []
const runs: string[] = []

// The community catalogue of mods, as its data file has it: one in Anthropic's directory, one
// with a marketplace in its repository, one a copy of a bundled mod, and three Discover leaves out.
const entry = (name: string, more: Record<string, unknown>) => ({
  id: `someone/${name}:.`,
  repo: `someone/${name}`,
  name,
  description: `${name} does a thing`,
  author: 'someone',
  url: `https://github.com/someone/${name}`,
  kind: 'mod',
  archived: false,
  stars: 10,
  reach: { level: 1, name: 'reads', labels: ['reads files', 'draws'] },
  validate: { status: 'passed' },
  directory: null,
  marketplaces: [{ path: '.claude-plugin/marketplace.json', name: `${name}-market`, status: 'passed' }],
  ...more,
})
const CATALOGUE = {
  generated: '2026-10-15T06:15:28.072Z',
  mods: [
    entry('token-weather', { directory: { plugin: 'token-weather@anthropic-plugin-directory' }, marketplaces: [], stars: 5 }),
    entry('blast-radius', { stars: 900, reach: { level: 2, name: 'writes or runs', labels: ['runs processes'] } }),
    entry('clawd-pet', { stars: 50 }),
    entry('broken-mod', { validate: { status: 'failed' } }),
    entry('old-mod', { archived: true }),
    entry('loose-mod', { marketplaces: [] }),
  ],
}

const text = (r: unknown) => JSON.stringify(r)
const state = (files: Map<string, string>) => JSON.parse(files.get(STATE) ?? '{}') as { mods: Record<string, { enabled: boolean; config: Record<string, unknown> }> }

test('every bundled mod answers at once, and mods.json is written with all of them on', async ($, on) => {
  const files = world(on)
  await $.session.start({ cwd: '/work' } as never)

  expect(text(await $.command.run({ command: 'clawd', args: 'hats' } as never))).toContain('Hats:')
  expect(text(await $.command.run({ command: 'plain', args: '' } as never))).toContain('plain-talk level: beginner')
  expect(text(await $.command.run({ command: 'idea', args: 'cache the session list' } as never))).toContain('Shelved')
  expect(text(await $.command.run({ command: 'design-decisions', args: '' } as never))).toContain('No design decisions')

  const listed = text(await $.command.run({ command: 'mods', args: 'list' } as never))
  for (const m of MODS) expect(listed).toContain(m.meta.name)
  for (const m of MODS) expect(state(files).mods[m.meta.name]?.enabled).toBe(true)
  expect(logs.filter(l => l.includes('hook failed'))).toEqual([])
})

test('a mod turned off steps out of every hook, and turning it on brings it back', async ($, on) => {
  const files = world(on)
  await $.session.start({ cwd: '/work' } as never)
  const band = await $.ui.mount({ plugin: 'mod-orchestrator', surface: 'terminal', component: 'AbovePrompt', props: BAND, requestId: 'band' })
  expect(await band.find({ type: 'Raster' })).toBeDefined()

  expect(text(await $.command.run({ command: 'mods', args: 'disable clawd-pet' } as never))).toContain('clawd-pet is off')
  expect(state(files).mods['clawd-pet']?.enabled).toBe(false)
  expect(text(await $.command.run({ command: 'clawd', args: 'hats' } as never))).toContain('clawd-pet is turned off')
  const without = await $.ui.mount({ plugin: 'mod-orchestrator', surface: 'terminal', component: 'AbovePrompt', props: BAND, requestId: 'band2' })
  expect(await without.find({ type: 'Raster' })).toBeUndefined()

  expect(text(await $.command.run({ command: 'mods', args: 'enable clawd-pet' } as never))).toContain('clawd-pet is on')
  expect(text(await $.command.run({ command: 'clawd', args: 'hats' } as never))).toContain('Hats:')
  expect(logs.filter(l => l.includes('hook failed'))).toEqual([])
})

test("the mods' instructions reach the system prompt as one merged section", async ($, on) => {
  world(on)
  on('prompt.compose', () => ({ sections: [{ id: 'base', text: 'You are Claude.', scope: 'shared' }] }) as never)
  await $.session.start({ cwd: '/work' } as never)
  const compose = () =>
    $.prompt.compose({ model: 'm', promptModel: 'm', surfaces: ['terminal'], tools: ['AskUserQuestion', 'mcp__mod-orchestrator__shelve_idea'], outputStyle: null, traits: [], sections: [] } as never)

  const out = await compose()
  expect(out.sections.map(s => s.id)).toEqual(['base', 'mod-orchestrator:mods'])
  const merged = out.sections[1]!.text
  for (const heading of ['## Assumption tracker', '## Plain talk', '## Visual design direction', '## Idea shelf', 'Where they meet:']) {
    expect(merged).toContain(heading)
  }
  expect(merged).toContain('unless the user\'s message asks you to confirm something first')

  await $.command.run({ command: 'mods', args: 'disable plain-talk' } as never)
  const without = (await compose()).sections[1]!.text
  expect(without).not.toContain('## Plain talk')
  expect(without).not.toContain('[plain-talk] one asks only for a rewrite')
})

test('mods that shared nothing as separate plugins share the status line in bundle order', async () => {
  const lines: (string | undefined)[] = []
  const $ = { ui: { status: (t: string | undefined) => void lines.push(t) } } as never
  setStatusOrder(['plain-talk', 'idea-shelf', 'session-tracker'])
  status($, 'idea-shelf', '💡 2 shelved')
  status($, 'plain-talk', '● needs you')
  status($, 'session-tracker', '👥 1 other session')
  expect(lines.at(-1)).toBe('● needs you  │  💡 2 shelved  │  👥 1 other session')
  status($, 'plain-talk', undefined)
  expect(lines.at(-1)).toBe('💡 2 shelved  │  👥 1 other session')
})

test("plain-talk's rewrite turn is sat out by the mods that ask to", async () => {
  setGateMetas(MODS.map(m => m.meta))
  noteTurnStart({ text: '[plain-talk] Your last message may confuse the user: jargon.' })
  expect(stepsAside('clawd-pet', 'turn.complete', {})).toBe(true)
  expect(stepsAside('session-tracker', 'turn.complete', {})).toBe(true)
  expect(stepsAside('plain-talk', 'turn.complete', {})).toBe(false)
  noteTurnStart({ text: 'Fix the login bug' })
  expect(stepsAside('clawd-pet', 'turn.complete', {})).toBe(false)
})

test('/mods config checks a value against the setting before saving it', async ($, on) => {
  const files = world(on)
  await $.session.start({ cwd: '/work' } as never)
  expect(text(await $.command.run({ command: 'mods', args: 'config clawd-pet hat=wizard shades=on' } as never))).toContain('hat=wizard')
  expect(state(files).mods['clawd-pet']?.config).toEqual({ hat: 'wizard', shades: true, hidden: false })
  expect(text(await $.command.run({ command: 'mods', args: 'config clawd-pet shades=maybe' } as never))).toContain('expects true or false')
  expect(text(await $.command.run({ command: 'mods', args: 'config plain-talk level=wizard' } as never))).toContain('must be one of beginner, expert, off')
  expect(text(await $.command.run({ command: 'mods', args: 'config clawd-pet colour=red' } as never))).toContain('has no setting')
})

// The /mods menu as a terminal pane draws it.
const MENU = {
  component: 'Pane',
  requestId: 'mods',
  props: { title: 'Mods', isFocused: true, bodyColumns: 100, placement: 'inline', scroll: { offset: 0, bodyRows: 40 }, view: {} },
} as const

type Menu = Mounted<'terminal', 'Pane'>

// The person's keys, as the menu reads them: typing and Enter in its search box (whose key
// changes each time the menu empties it), and ↑ or ↓, a move of the focus to the row above the
// box or the line below it, which the menu turns into a move of its pointer.
async function type(menu: Menu, text: string) {
  await menu.input({ key: (await menu.find({ type: 'Input' }))!.key!, text, kind: 'change' })
}
async function enter(menu: Menu, text = '') {
  await menu.input({ key: (await menu.find({ type: 'Input' }))!.key!, text, kind: 'submit' })
}
async function arrow($: Engine, key: 'above' | 'below', times = 1) {
  for (let i = 0; i < times; i++) {
    const moved = (await $.ui.focus({ requestId: 'mods', key } as never).catch((err: unknown) => ({ deny: String(err) }))) as { deny?: string }
    expect(moved.deny).toBeDefined()
  }
}
// The line the ❯ pointer is on: its name is drawn bold.
const at = async (menu: Menu, name: string) => (await menu.findAll({ text: name })).some(f => f.text === name && f.props.bold === true)

test('/mods opens a menu where a mod is found by typing, opened, turned off and on, and its settings changed', async ($, on) => {
  const files = world(on)
  on('ui.open', () => ({ value: { isPlaced: true } }) as never)
  on('ui.focus', () => ({ value: {} }) as never)
  await $.session.start({ cwd: '/work' } as never)
  expect(text(await $.command.run({ command: 'mods', args: '' } as never))).toContain('Opened the Mod Manager')

  const menu = await $.ui.mount({ plugin: 'mod-orchestrator', surface: 'terminal', ...MENU })
  for (const m of MODS) expect(await menu.find({ text: m.meta.name })).toBeDefined()
  expect(await menu.find({ text: '8 of 8 mods on' })).toBeDefined()
  expect(await at(menu, 'assumption-tracker')).toBe(true)

  await type(menu, 'clawd')
  expect(await menu.find({ text: 'plain-talk' })).toBeUndefined()
  expect(await at(menu, 'clawd-pet')).toBe(true)
  await enter(menu, 'clawd')
  expect(await at(menu, 'Turn off')).toBe(true)
  await enter(menu)
  expect(state(files).mods['clawd-pet']?.enabled).toBe(false)
  expect(await menu.find({ text: 'clawd-pet is off' })).toBeDefined()
  expect(await at(menu, 'Turn on')).toBe(true)

  // Lines: Turn on, Check for conflicts, Remove, hat, shades, hidden, Back.
  await arrow($, 'below', 4)
  expect(await at(menu, 'shades: off')).toBe(true)
  await enter(menu)
  await arrow($, 'above')
  expect(await at(menu, 'hat: random')).toBe(true)
  await enter(menu)
  expect(await menu.find({ text: 'Type the new value' })).toBeDefined()
  await enter(menu, 'wizard')
  expect(state(files).mods['clawd-pet']?.config).toEqual({ hat: 'wizard', shades: true, hidden: false })
  expect(await menu.find({ text: 'Saved: hat is now wizard.' })).toBeDefined()

  await arrow($, 'above', 3)
  await enter(menu)
  expect(state(files).mods['clawd-pet']?.enabled).toBe(true)
  await arrow($, 'below', 2)
  await enter(menu)
  expect(await menu.find({ text: 'Press Enter again to confirm.' })).toBeDefined()
  await menu.press({ key: 'above' })
  expect(await at(menu, 'clawd-pet')).toBe(true)

  await type(menu, '2')
  expect(await menu.find({ text: 'Community mods' })).toBeDefined()
  await type(menu, '3')
  await enter(menu)
  expect(await menu.find({ text: 'No conflicts: everything can run together.' })).toBeDefined()
  expect(logs.filter(l => l.includes('hook failed'))).toEqual([])
})

test('Space in the empty search box turns the pointed mod off and on', async ($, on) => {
  const files = world(on)
  on('ui.open', () => ({ value: { isPlaced: true } }) as never)
  on('ui.focus', () => ({ value: {} }) as never)
  await $.session.start({ cwd: '/work' } as never)
  await $.command.run({ command: 'mods', args: '' } as never)
  const menu = await $.ui.mount({ plugin: 'mod-orchestrator', surface: 'terminal', ...MENU })
  await arrow($, 'below')
  expect(await at(menu, 'plain-talk')).toBe(true)
  await type(menu, ' ')
  expect(state(files).mods['plain-talk']?.enabled).toBe(false)
  expect(await menu.find({ type: 'Input' })).toMatchObject({ props: { value: '' } })
  await type(menu, ' ')
  expect(state(files).mods['plain-talk']?.enabled).toBe(true)
})

test('in a short pane the /mods list is a window that follows the pointer', async ($, on) => {
  world(on)
  on('ui.open', () => ({ value: { isPlaced: true } }) as never)
  on('ui.focus', () => ({ value: {} }) as never)
  await $.session.start({ cwd: '/work' } as never)
  await $.command.run({ command: 'mods', args: '' } as never)
  const short = { ...MENU, props: { ...MENU.props, scroll: { offset: 0, bodyRows: 12 } } }
  const menu = await $.ui.mount({ plugin: 'mod-orchestrator', surface: 'terminal', ...short })

  expect(await menu.find({ text: 'assumption-tracker' })).toBeDefined()
  expect(await menu.find({ text: 'session-tracker' })).toBeUndefined()
  expect(await menu.find({ text: /↓ \d+ more/ })).toBeDefined()

  await arrow($, 'below', 7)
  expect(await at(menu, 'session-tracker')).toBe(true)
  expect(await menu.find({ text: 'assumption-tracker' })).toBeUndefined()
  expect(await menu.find({ text: /↑ \d+ more/ })).toBeDefined()
  expect(await menu.find({ text: 'Tracks every Claude session' })).toBeDefined()
})

// Rows a drawn tree takes, as the terminal lays it out at the menu's width (no line here wraps).
type Drawn = { type: string; props?: { flexDirection?: string }; children?: unknown[] }
function rowsIn(el: unknown): number {
  if (typeof el === 'string' || !el) return 0
  const d = el as Drawn
  const kids = (d.children ?? []).filter(c => c && typeof c === 'object') as Drawn[]
  if (d.type !== 'Box') return 1
  const each = kids.map(rowsIn)
  return d.props?.flexDirection === 'row' ? Math.max(0, ...each) : each.reduce((n, r) => n + r, 0)
}

test('in a very short pane every part of the menu fits, and the search box is its only stop', async ($, on) => {
  world(on)
  on('ui.open', () => ({ value: { isPlaced: true } }) as never)
  on('ui.focus', () => ({ value: {} }) as never)
  await $.session.start({ cwd: '/work' } as never)
  await $.command.run({ command: 'mods', args: '' } as never)
  for (const bodyRows of [6, 7, 9, 12]) {
    const short = { ...MENU, props: { ...MENU.props, scroll: { offset: 0, bodyRows } } }
    const menu = await $.ui.mount({ plugin: 'mod-orchestrator', surface: 'terminal', ...short })
    expect(rowsIn(await menu.drawn())).toBeLessThanOrEqual(bodyRows)
    // Besides the box, only the row above it and the line below it can take the focus.
    expect((await menu.findAll({ type: 'Button' })).map(b => b.key).sort()).toEqual(['above', 'below'])
    expect(await menu.find({ text: /↓ \d+ more/ })).toBeDefined()
    await type(menu, 'clawd')
    await enter(menu, 'clawd')
    expect(rowsIn(await menu.drawn())).toBeLessThanOrEqual(bodyRows)
    expect(await at(menu, 'Turn off')).toBe(true)
    await menu.press({ key: 'above' })
    await menu.unmount()
  }
})

test('the menu says how to get the keys back when it does not have them', async ($, on) => {
  world(on)
  on('ui.open', () => ({ value: { isPlaced: true } }) as never)
  on('ui.focus', () => ({ value: {} }) as never)
  await $.session.start({ cwd: '/work' } as never)
  expect(text(await $.command.run({ command: 'mods', args: '' } as never))).toContain('ctrl+x then Tab')
  const away = { ...MENU, props: { ...MENU.props, isFocused: false } }
  const menu = await $.ui.mount({ plugin: 'mod-orchestrator', surface: 'terminal', ...away })
  expect(await menu.find({ text: 'To use this menu, press ctrl+x then Tab' })).toBeDefined()
  await menu.redraw({ ...MENU.props } as never)
  expect(await menu.find({ text: 'To use this menu' })).toBeUndefined()
  expect(await menu.find({ text: '↑↓ move · Enter open' })).toBeDefined()
})

test('Discover lists mods from the community catalogue and installs one only on a second Enter', async ($, on) => {
  world(on)
  on('ui.open', () => ({ value: { isPlaced: true } }) as never)
  on('ui.focus', () => ({ value: {} }) as never)
  on('ui.copy', () => ({ value: { isCopied: true } }) as never)
  await $.session.start({ cwd: '/work' } as never)
  await $.command.run({ command: 'mods', args: '' } as never)
  const menu = await $.ui.mount({ plugin: 'mod-orchestrator', surface: 'terminal', ...MENU })
  await type(menu, '2')
  expect(await menu.find({ text: "In Anthropic's plugin directory" })).toBeDefined()
  expect(await menu.find({ text: 'Community mods' })).toBeDefined()
  for (const shown of ['token-weather', 'blast-radius', 'clawd-pet']) expect(await menu.find({ text: shown })).toBeDefined()
  for (const left of ['broken-mod', 'old-mod', 'loose-mod']) expect(await menu.find({ text: left })).toBeUndefined()
  // Anthropic's directory comes first, whatever the stars say.
  expect(await at(menu, 'token-weather')).toBe(true)
  expect(await menu.find({ text: /already bundled/ })).toBeDefined()

  await type(menu, 'blast')
  await enter(menu, 'blast')
  expect(await menu.find({ text: 'Community-made' })).toBeDefined()
  await enter(menu)
  expect(await menu.find({ text: /It can run programs\..*Press Enter again to install it\./ })).toBeDefined()
  expect(runs.filter(r => r.startsWith('plugin install') || r.startsWith('plugin marketplace'))).toEqual([])
  await enter(menu)
  expect(runs).toContain('plugin marketplace add someone/blast-radius')

  await arrow($, 'below', 2)
  await enter(menu)
  expect(await menu.find({ text: /Copied https:\/\/github.com\/someone\/blast-radius/ })).toBeDefined()
  expect(logs.filter(l => l.includes('hook failed'))).toEqual([])
})

test('/mods discover and install reach the catalogue too', async ($, on) => {
  world(on)
  await $.session.start({ cwd: '/work' } as never)
  const found = text(await $.command.run({ command: 'mods', args: 'discover weather' } as never))
  expect(found).toContain('someone/token-weather:.')
  expect(found).toContain("in Anthropic's directory")
  expect(found).not.toContain('blast-radius')
  await $.command.run({ command: 'mods', args: 'install someone/token-weather:.' } as never)
  expect(runs).toContain('plugin install token-weather@anthropic-plugin-directory')
})

test('Discover keeps a mod you already have, marked installed, and opens it where it is turned on', async ($, on) => {
  world(on, [{ id: 'token-weather@anthropic-plugin-directory', version: '1.0.0', scope: 'user', enabled: false, installPath: '/plugins/token-weather' }])
  on('ui.open', () => ({ value: { isPlaced: true } }) as never)
  on('ui.focus', () => ({ value: {} }) as never)
  await $.session.start({ cwd: '/work' } as never)
  await $.command.run({ command: 'mods', args: '' } as never)
  const menu = await $.ui.mount({ plugin: 'mod-orchestrator', surface: 'terminal', ...MENU })
  await type(menu, '2')
  expect(await at(menu, 'token-weather')).toBe(true)
  expect(await menu.find({ text: /installed, off/ })).toBeDefined()
  expect(await menu.find({ text: /turned off/ })).toBeDefined()
  await enter(menu)
  expect(await menu.find({ text: /token-weather@anthropic-plugin-directory · 1\.0\.0 · off/ })).toBeDefined()
  expect(await at(menu, 'Turn on')).toBe(true)
  expect(runs.filter(r => r.startsWith('plugin install'))).toEqual([])

  const found = text(await $.command.run({ command: 'mods', args: 'discover weather' } as never))
  expect(found).toContain('someone/token-weather:. (installed, off)')
  expect(logs.filter(l => l.includes('hook failed'))).toEqual([])
})
