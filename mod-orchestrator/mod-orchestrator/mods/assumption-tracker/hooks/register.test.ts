import type { On } from 'claude-code'
import { expect, test } from 'claude-code/testing'
import type { Engine } from 'claude-code/testing'

import { fillGaps } from '../../../tests/world'
import { feedbackText, hasUnsentWrong, rulesText, statsText, withRule } from './register'

const a = (id: number, verdict: 'open' | 'right' | 'wrong', isSent = false, note?: string) =>
  ({ id, text: `guess ${id}`, verdict, isSent, note })

test('feedback lists only reviewed, unsent verdicts', () => {
  const text = feedbackText([a(1, 'open'), a(2, 'right'), a(3, 'wrong', false, 'use SQLite'), a(4, 'wrong', true)])
  expect(text).toContain('#2 "guess 2": correct.')
  expect(text).toContain('#3 "guess 3": WRONG. The user says: use SQLite')
  expect(text?.includes('#1')).toBe(false)
  expect(text?.includes('#4')).toBe(false)
})

test('nothing to send → null', () => {
  expect(feedbackText([a(1, 'open'), a(2, 'right', true)])).toBe(null)
})

test('only an unsent wrong verdict interrupts', () => {
  expect(hasUnsentWrong([a(1, 'right'), a(2, 'wrong', true)])).toBe(false)
  expect(hasUnsentWrong([a(1, 'wrong')])).toBe(true)
})

test('a correction becomes a rule; an empty one does not', () => {
  expect(withRule([], 'uses npm', '  ')).toEqual([])
  expect(withRule([], 'uses npm')).toEqual([])
  const one = withRule([], 'uses npm', ' use pnpm ')
  expect(one).toEqual([{ id: 1, assumption: 'uses npm', correction: 'use pnpm' }])
  // The same assumption corrected again updates its rule instead of adding one.
  expect(withRule(one, 'uses npm', 'use bun')).toEqual([{ id: 1, assumption: 'uses npm', correction: 'use bun' }])
  expect(withRule(one, 'tabs', 'two spaces').map(r => r.id)).toEqual([1, 2])
})

test('rules text and stats', () => {
  expect(rulesText([])).toBe(null)
  const text = rulesText([{ id: 1, assumption: 'uses npm', correction: 'use pnpm' }])
  expect(text).toContain('Project rules learned from corrected assumptions')
  expect(text).toContain('- use pnpm (not: "uses npm")')
  const rule = { id: 1, assumption: 'x', correction: 'y' }
  expect(statsText([a(1, 'open'), a(2, 'wrong'), a(3, 'wrong')], [rule, { ...rule, id: 2 }])).toBe(
    '3 assumptions · 2 wrong · 2 rules',
  )
  expect(statsText([a(1, 'right')], [rule])).toBe('1 assumption · 0 wrong · 1 rule')
})

const PANE = {
  component: 'Pane',
  requestId: 'assumptions',
  props: {
    title: 'Assumptions',
    isFocused: true,
    bodyColumns: 56,
    placement: 'dock',
    scroll: { offset: 0, bodyRows: 40 },
    view: {},
  },
} as const

// mod-orchestrator: the rules reach the system prompt inside the merged section, and saved data
// is prefixed with the mod's name.
const MERGED = 'mod-orchestrator:mods'
const KEY = 'assumption-tracker/rules:/work/shop'
const NPM = { id: 1, assumption: 'uses npm', correction: 'use pnpm' }

// The world beneath the plugin: a store we can read back and an idle session's prompt; then a session starts in `cwd`.
const world = async ($: Engine, on: On, cwd: string, entries: Record<string, unknown> = {}) => {
  const store = { ...entries }
  const submitted: string[] = []
  on('store.get', async ($, e) => ({ value: store[e.key] }))
  on('store.set', async ($, e) => ((store[e.key] = e.value), { value: undefined }))
  on('store.delete', async ($, e) => (delete store[e.key], { value: undefined }))
  on('store.keys', async () => ({ value: Object.keys(store) }))
  on('prompt.submit', async ($, e) => (submitted.push(e.text), { text: e.text }))
  on('tool.register', async ($, e) => ({ value: { tool: `mcp__mod-orchestrator__${e.name}` } }))
  on('command.register', async ($, e) => ({ value: { command: e.name } }))
  on('session.start', async ($, e) => ({ cwd: e.cwd }))
  on('prompt.compose', async () => ({ sections: [] }))
  on('classic.CwdChanged', async () => ({}))
  fillGaps(on, { skip: ['store', 'prompt.submit', 'tool.register', 'command.register', 'session.start', 'prompt.compose', 'classic.CwdChanged'] })
  await $.session.start({ cwd, surface: 'terminal', isInteractive: true })
  const ui = await $.ui.mount({ plugin: 'mod-orchestrator', surface: 'terminal', ...PANE })
  const facts = {
    model: 'claude-opus-5-5',
    promptModel: 'claude-opus-5-5',
    surfaces: ['terminal'],
    tools: [],
    outputStyle: null,
    traits: [],
  } as const
  const rulesSection = async () => {
    const merged = (await $.prompt.compose(facts)).sections.find(s => s.id === MERGED)
    return merged?.text.includes('Project rules learned from corrected assumptions') ? merged : undefined
  }
  const stats = async () => (await ui.find({ type: 'Text', text: / wrong · / }))?.text

  return { store, submitted, ui, rulesSection, stats }
}

const logNpm = ($: Engine) => $.tool.call({ tool: 'mcp__mod-orchestrator__log_assumption', assumption: 'uses npm' })

test('a correction in the panel becomes a stored project rule in the system prompt, and can be deleted', async ($, on) => {
  const { store, submitted, ui, rulesSection, stats } = await world($, on, '/work/shop')
  await logNpm($)
  await ui.input({ key: 'fix-1', text: 'use pnpm' })

  expect(submitted.length).toBe(1)
  expect(store[KEY]).toEqual([NPM])
  const section = await rulesSection()
  expect(section?.scope).toBe('session')
  expect(section?.text).toContain('- use pnpm (not: "uses npm")')
  expect(await stats()).toBe('1 assumption · 1 wrong · 1 rule')

  await ui.press({ key: 'delete-rule-1' })
  expect(KEY in store).toBe(false)
  expect(await rulesSection()).toBe(undefined)
  expect(await stats()).toBe('1 assumption · 1 wrong · 0 rules')
  await ui.unmount()
})

test('marking wrong with no correction makes no rule', async ($, on) => {
  const { store, ui, rulesSection, stats } = await world($, on, '/work/shop')
  await logNpm($)
  await ui.press({ key: 'wrong-1' })

  expect(Object.keys(store).filter(k => k.startsWith('assumption-tracker/'))).toEqual([])
  expect(await rulesSection()).toBe(undefined)
  expect(await stats()).toBe('1 assumption · 1 wrong · 0 rules')
  await ui.unmount()
})

test('marking the assumption right after all drops its rule', async ($, on) => {
  const { store, ui, rulesSection } = await world($, on, '/work/shop')
  await logNpm($)
  await ui.input({ key: 'fix-1', text: 'use pnpm' })
  await ui.press({ key: 'right-1' })

  expect(KEY in store).toBe(false)
  expect(await rulesSection()).toBe(undefined)
  await ui.unmount()
})

test('rules from an earlier session load per project, and another directory gets none', async ($, on) => {
  const { ui, rulesSection, stats } = await world($, on, '/work/shop', { [KEY]: [NPM] })

  expect((await rulesSection())?.text).toContain('- use pnpm (not: "uses npm")')
  expect(await stats()).toBe('0 assumptions · 0 wrong · 1 rule')

  await $.classic.CwdChanged({ old_cwd: '/work/shop', new_cwd: '/work/other' })
  expect(await rulesSection()).toBe(undefined)
  await ui.unmount()
})
