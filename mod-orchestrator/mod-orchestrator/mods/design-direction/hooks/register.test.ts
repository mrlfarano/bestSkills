import { expect, mock, test } from 'claude-code/testing'

import { fillGaps } from '../../../tests/world'
import type { Picker, Question } from '../types'
import {
  answersOf,
  decisionsOf,
  decisionsPrompt,
  galleryHtml,
  isSvg,
  mergeDecisions,
  mixAnswer,
  remember,
  toggle,
  toggleMix,
} from './register'

test('spots SVG previews only', () => {
  expect(isSvg('  <svg viewBox="0 0 1 1"></svg>')).toBe(true)
  expect(isSvg('```\nascii mockup\n```')).toBe(false)
  expect(isSvg(undefined)).toBe(false)
})

test('answers: picks comma-joined, typed text wins', () => {
  const q = (question: string) => ({ question, header: 'h', multiSelect: true, options: [] })
  const answers = answersOf({
    id: 't',
    questions: [q('Style?'), q('Palette?')],
    picks: [['Editorial', 'Brutalist'], ['Warm']],
    others: [null, 'Forest greens'],
    answerFile: '/tmp/x',
  })
  expect(answers).toEqual({ 'Style?': 'Editorial, Brutalist', 'Palette?': 'Forest greens' })
})

test('gallery numbers options across questions and escapes labels', () => {
  const html = galleryHtml([
    { question: 'A?', header: 'A', multiSelect: false, options: [{ label: '<b>x' }, { label: 'y' }] },
    { question: 'B?', header: 'B', multiSelect: false, options: [{ label: 'z', svg: '<svg></svg>' }] },
  ], 'tok')
  expect(html).toContain('<kbd>3</kbd> z')
  expect(html).toContain('&lt;b&gt;x')
  expect(html).toContain('<svg></svg>')
})

const style: Question = {
  question: 'Style?',
  header: 'Style',
  multiSelect: false,
  options: [
    { label: 'Editorial', description: 'Serif, airy' },
    { label: 'Brutalist', description: 'Mono, raw' },
    { label: 'Soft' },
  ],
}
const picker = (): Picker => ({ id: 't', questions: [style], picks: [[]], others: [null], answerFile: '/tmp/x' })

test('mix: two picks of a single-select question become one blended answer', () => {
  let p = toggleMix(picker(), 0)
  p = toggle(p, 0, 'Editorial')
  expect(answersOf(p)['Style?']).toBe('Editorial')
  p = toggle(toggle(p, 0, 'Brutalist'), 0, 'Soft') // a third pick drops the oldest
  expect(p.picks[0]).toEqual(['Brutalist', 'Soft'])
  expect(answersOf(p)['Style?']).toBe(mixAnswer(['Brutalist', 'Soft']))
  expect(answersOf(p)['Style?']).toContain('Mix of "Brutalist" and "Soft"')
  // Leaving mix mode keeps one pick and plain picking replaces it again.
  p = toggleMix(p, 0)
  expect(p.picks[0]).toEqual(['Brutalist'])
  expect(toggle(p, 0, 'Soft').picks[0]).toEqual(['Soft'])
})

test('gallery offers "Mix two" on single-select questions only', () => {
  const html = galleryHtml([style, { ...style, question: 'Any?', multiSelect: true }], 'tok')
  expect(html.match(/class="mix"/g)?.length).toBe(1)
  expect(html).toContain('": blend both directions into one design')
})

test('decisions keep the picked descriptions, mixes included', () => {
  const answers = { 'Style?': mixAnswer(['Editorial', 'Brutalist']) }
  expect(decisionsOf([style], answers, 1)).toEqual([
    { question: 'Style?', choice: answers['Style?'], description: 'Serif, airy + Mono, raw', at: 1 },
  ])
  expect(decisionsOf([style], { 'Style?': 'Editorial' }, 2)[0]?.description).toBe('Serif, airy')
  expect(decisionsOf([style], { 'Style?': 'Neon chaos' }, 3)).toEqual([{ question: 'Style?', choice: 'Neon chaos', at: 3 }])
  // Asking the same question again replaces the old answer.
  const merged = mergeDecisions(decisionsOf([style], { 'Style?': 'Soft' }, 1), decisionsOf([style], { 'Style?': 'Editorial' }, 2))
  expect(merged.map(d => d.choice)).toEqual(['Editorial'])
})

test('/design-decisions lists and clears this project, and decisions reach the system prompt', async ($, on) => {
  const decision = { question: 'Style?', choice: 'Editorial', description: 'Serif, airy', at: 1 }
  // mod-orchestrator: saved data is prefixed with the mod's name, and the decisions reach the
  // system prompt inside the merged section.
  mock.store(on, { 'design-direction/decisions:/proj': [decision], 'design-direction/decisions:/other': [{ ...decision, choice: 'Soft' }] })
  on('session.cwd', () => ({ value: '/proj' }))
  on('prompt.compose', () => ({ sections: [] }))
  fillGaps(on, { skip: ['store', 'session.cwd', 'prompt.compose'] })
  const compose = async () =>
    (await $.prompt.compose({ model: 'm', promptModel: 'm', surfaces: [], tools: [], outputStyle: null, traits: [] })).sections.find(
      s => s.id === 'mod-orchestrator:mods',
    )?.text ?? ''
  const design = (args: string) =>
    $.command.run({
      command: 'design-decisions',
      args,
      origin: { kind: 'composer' },
      presentation: { isFullscreen: false, columns: 80 },
    } as Parameters<typeof $.command.run>[0])

  expect(await compose()).toContain(decisionsPrompt([decision]).replace(/^# /, '## '))
  expect(decisionsPrompt([decision])).toContain("Design decisions already made in this project — follow them and don't re-ask")

  const listed = await design('')
  expect(listed.text).toContain('1. Style? → Editorial (Serif, airy)')
  expect(listed.text).not.toContain('Soft')

  expect((await design('clear')).text).toContain('Forgot 1 design decision')
  expect((await design('')).text).toContain('No design decisions')
  expect(await compose()).not.toContain('Design decisions already made')
})

test('a submitted pick is remembered for the project', async () => {
  const store = new Map<string, unknown>()
  await remember(
    {
      session: { cwd: async () => '/proj' },
      clock: { now: async () => 5 },
      store: { get: async k => store.get(k), set: async (k, v) => void store.set(k, v) },
    },
    [style],
    { 'Style?': mixAnswer(['Editorial', 'Soft']) },
  )
  expect(store.get('design-direction/decisions:/proj')).toEqual([
    { question: 'Style?', choice: mixAnswer(['Editorial', 'Soft']), description: 'Serif, airy', at: 5 },
  ])
})
