import type { On } from 'claude-code'
import { test, expect, mock } from 'claude-code/testing'
import { fillGaps } from '../../../tests/world'

const FACTS = { model: 'claude-opus-5-5', promptModel: 'claude-opus-5-5', surfaces: ['terminal'], tools: [], outputStyle: null, traits: [] } as const
const BASE = { sections: [{ id: 'intro', text: 'base', scope: 'shared' }] } as const
const USAGE = { input_tokens: 1, output_tokens: 1 }

test('adds rules section; /plain off removes it', async ($, on) => {
  mock.store(on)
  on('prompt.compose', () => BASE)
  fillGaps(on, { skip: ['prompt.compose', 'store'] })
  // mod-orchestrator: the rules ride in the merged section, beside the other mods' instructions.
  const before = await $.prompt.compose(FACTS)
  expect(before.sections.map(s => s.id)).toEqual(['intro', 'mod-orchestrator:mods'])
  expect(before.sections[1]?.text).toContain('## Plain talk')
  expect(before.sections[1]?.text).toContain('Your next step')

  await $.command.run({ command: 'plain', args: 'off' } as never)
  const after = await $.prompt.compose(FACTS)
  expect(after.sections[1]?.text).not.toContain('## Plain talk')
})

const FAIL = '{"status":"Fixing login bug: needs your OK","pass":false,"problems":["says see above"],"explained":["api","git branch"]}'
const BAND = { hasSurvey: false, isWorking: false, maxRows: 10, bodyColumns: 100 } as never

// The review runs after the turn ends; it sets the "needs you" status last.
// Also stands in for the engine's own (empty) band beneath the plugin.
const reviewDone = (on: On) => {
  const waiters: (() => void)[] = []
  on('ui.status', ($, e) => {
    if (e.text?.startsWith('● needs you')) for (const w of waiters.splice(0)) w()
    return { value: undefined } as never
  })
  on('ui.render', () => ({ type: 'Box', props: {}, children: [] }) as never)
  return () => new Promise<void>(r => waiters.push(r))
}

test('failed review shows the grade, asks for one rewrite, offers explained terms', async ($, on) => {
  mock.store(on)
  on('model.complete', () => ({ value: { isAnswered: true, text: FAIL, usage: USAGE } }) as never)
  const submitted: string[] = []
  let gotRewrite: () => void = () => {}
  const rewrite = new Promise<void>(r => (gotRewrite = r))
  on('prompt.submit', ($, e) => {
    submitted.push(e.text)
    gotRewrite()
    return { text: e.text } as never
  })
  on('turn.complete', ($, e) => ({ text: e.answer }))
  // The engine's own (empty) band beneath the plugin.
  on('ui.render', () => ({ type: 'Box', props: {}, children: [] }) as never)

  fillGaps(on, { skip: ['model.complete', 'prompt.submit', 'store', 'turn.complete', 'ui.render'] })
  await $.turn.complete({ answer: 'Done, see above.', durationMs: 1000, isAborted: false, turnId: 't1', reason: 'answer' })
  await rewrite
  expect(submitted).toHaveLength(1)
  expect(submitted[0]).toContain('see above')

  // Explained terms are offered, not assumed known.
  expect((await $.command.run({ command: 'plain', args: '' } as never)).text).toContain('Terms you know: 0')

  const ui = await $.ui.mount({ plugin: 'mod-orchestrator', surface: 'terminal', component: 'AbovePrompt', props: BAND })
  expect(await ui.find({ text: /✗ 1 problem: says see above · rewriting/ })).toBeDefined()
  expect(await ui.find({ key: 'know:api' })).toBeDefined()
  await ui.press({ key: 'know:api' })
  expect(await ui.find({ key: 'know:api' })).toBeUndefined()
  expect(await ui.find({ key: 'know:git branch' })).toBeDefined()
  expect((await $.command.run({ command: 'plain', args: 'know' } as never)).text).toContain('api')
})

test('a rewrite that fails again is not rewritten a second time', async ($, on) => {
  mock.store(on)
  on('model.complete', () => ({ value: { isAnswered: true, text: FAIL, usage: USAGE } }) as never)
  const submitted: string[] = []
  on('prompt.submit', ($, e) => {
    submitted.push(e.text)
    return { text: e.text } as never
  })
  on('turn.start', ($, e) => ({ turnId: e.turnId }))
  on('turn.complete', ($, e) => ({ text: e.answer }))
  const reviewed = reviewDone(on)

  fillGaps(on, { skip: ['model.complete', 'prompt.submit', 'store', 'turn.complete', 'turn.start', 'ui.render', 'ui.status'] })
  await $.turn.start({ text: '[plain-talk] Your last message broke the plain-talk rules', turnId: 't2' })
  const done = reviewed()
  await $.turn.complete({ answer: 'Still see above.', durationMs: 1000, isAborted: false, turnId: 't2', reason: 'answer' })
  await done
  const ui = await $.ui.mount({ plugin: 'mod-orchestrator', surface: 'terminal', component: 'AbovePrompt', props: BAND })
  expect(await ui.find({ text: /✗ 1 problem: says see above$/ })).toBeDefined()
  expect(submitted).toHaveLength(0)
})

test('level off: no review, no rewrite', async ($, on) => {
  mock.store(on)
  let reviews = 0
  on('model.complete', () => {
    reviews++
    return { value: { isAnswered: true, text: FAIL, usage: USAGE } } as never
  })
  const submitted: string[] = []
  on('prompt.submit', ($, e) => {
    submitted.push(e.text)
    return { text: e.text } as never
  })
  on('turn.complete', ($, e) => ({ text: e.answer }))

  // mod-orchestrator: session-tracker's per-turn summary would be a model call too.
  fillGaps(on, { off: ['session-tracker'], skip: ['model.complete', 'prompt.submit', 'store', 'turn.complete'] })
  await $.command.run({ command: 'plain', args: 'off' } as never)
  await $.turn.complete({ answer: 'Done, see above.', durationMs: 1000, isAborted: false, turnId: 't5', reason: 'answer' })
  expect(reviews).toBe(0)
  expect(submitted).toHaveLength(0)
})

test('passing review shows a check; a failed model call changes nothing', async ($, on) => {
  mock.store(on)
  let ok = true
  on('model.complete', () =>
    ok
      ? ({ value: { isAnswered: true, text: '{"status":"Answered","pass":true,"problems":[],"explained":[]}', usage: USAGE } } as never)
      : ({ value: { isAnswered: false, reason: 'empty-reply', usage: USAGE } } as never),
  )
  on('turn.start', ($, e) => ({ turnId: e.turnId }))
  on('turn.complete', ($, e) => ({ text: e.answer }))
  const reviewed = reviewDone(on)

  let done = reviewed()
  fillGaps(on, { skip: ['model.complete', 'store', 'turn.complete', 'turn.start', 'ui.render', 'ui.status'] })
  await $.turn.complete({ answer: 'Yes.', durationMs: 1000, isAborted: false, turnId: 't3', reason: 'answer' })
  await done
  const ui = await $.ui.mount({ plugin: 'mod-orchestrator', surface: 'terminal', component: 'AbovePrompt', props: BAND })
  expect(await ui.find({ text: '✓ plain' })).toBeDefined()

  ok = false
  await $.turn.start({ text: 'what next?', turnId: 't4' })
  done = reviewed()
  await $.turn.complete({ answer: 'This.', durationMs: 1000, isAborted: false, turnId: 't4', reason: 'answer' })
  await done
  await ui.redraw()
  expect(await ui.find({ text: '✓ plain' })).toBeUndefined()
  expect(await ui.find({ text: /what next\?/ })).toBeDefined()
})

test('the reviewer is told which terms the reader already knows', async ($, on) => {
  mock.store(on)
  const prompts: string[] = []
  on('model.complete', ($, e) => {
    prompts.push(e.prompt)
    return { value: { isAnswered: true, text: '{"status":"Answered","pass":true,"problems":[],"explained":[]}', usage: USAGE } } as never
  })
  on('turn.complete', ($, e) => ({ text: e.answer }))
  const reviewed = reviewDone(on)

  // mod-orchestrator: session-tracker's per-turn summary would be a model call too.
  fillGaps(on, { off: ['session-tracker'], skip: ['model.complete', 'store', 'turn.complete', 'ui.render', 'ui.status'] })
  await $.command.run({ command: 'plain', args: 'know plugin, git' } as never)
  const done = reviewed()
  await $.turn.complete({ answer: 'The plugin is on.', durationMs: 1000, isAborted: false, turnId: 't6', reason: 'answer' })
  await done
  expect(prompts[0]).toContain('already knows (not jargon): plugin, git')
})

test('the reviewer gets the turn prompt and a lenient rule; style nits pass without a rewrite', async ($, on) => {
  mock.store(on)
  const asks: { system: string; prompt: string }[] = []
  on('model.complete', ($, e) => {
    asks.push({ system: String(e.system), prompt: String(e.prompt) })
    const text = '{"status":"Explained CRDTs","pass":true,"problems":["no Done/Not done ending"],"explained":[]}'
    return { value: { isAnswered: true, text, usage: USAGE } } as never
  })
  const submitted: string[] = []
  on('prompt.submit', ($, e) => {
    submitted.push(e.text)
    return { text: e.text } as never
  })
  on('turn.start', ($, e) => ({ turnId: e.turnId }))
  on('turn.complete', ($, e) => ({ text: e.answer }))
  const reviewed = reviewDone(on)

  // mod-orchestrator: session-tracker's per-turn summary would be a model call too.
  fillGaps(on, { off: ['session-tracker'], skip: ['model.complete', 'prompt.submit', 'store', 'turn.complete', 'turn.start', 'ui.render', 'ui.status'] })
  await $.turn.start({ text: 'Explain CRDTs using the proper technical terms', turnId: 't7' })
  // A continuation with no typed prompt keeps the user's request.
  await $.turn.start({ text: '', turnId: 't8' })
  const done = reviewed()
  await $.turn.complete({ answer: 'A CRDT is a replicated data type with a commutative merge.', durationMs: 1000, isAborted: false, turnId: 't8', reason: 'answer' })
  await done
  expect(asks[0]?.prompt).toContain('Explain CRDTs using the proper technical terms')
  expect(asks[0]?.system).toContain('explicitly asks for technical terms')
  expect(asks[0]?.system).toContain('Style nits NEVER fail')
  expect(submitted).toHaveLength(0)
  const ui = await $.ui.mount({ plugin: 'mod-orchestrator', surface: 'terminal', component: 'AbovePrompt', props: BAND })
  expect(await ui.find({ text: /^✓ plain · nit: no Done\/Not done ending$/ })).toBeDefined()
})

test('meta words and non-terms are never offered as "I know this"', async ($, on) => {
  mock.store(on)
  const explained = ['plain-talk', 'Jargon', 'Your next step', 'merge conflict: when two edits clash', 'a sentence that is far too long', 'api']
  on('model.complete', () => {
    const text = JSON.stringify({ status: 'Answered', pass: true, problems: [], explained })
    return { value: { isAnswered: true, text, usage: USAGE } } as never
  })
  on('turn.complete', ($, e) => ({ text: e.answer }))
  const reviewed = reviewDone(on)

  const done = reviewed()
  fillGaps(on, { skip: ['model.complete', 'store', 'turn.complete', 'ui.render', 'ui.status'] })
  await $.turn.complete({ answer: 'An api is a way for programs to talk.', durationMs: 1000, isAborted: false, turnId: 't9', reason: 'answer' })
  await done
  const ui = await $.ui.mount({ plugin: 'mod-orchestrator', surface: 'terminal', component: 'AbovePrompt', props: BAND })
  expect(await ui.find({ key: 'know:api' })).toBeDefined()
  expect(await ui.find({ key: 'know:merge conflict' })).toBeDefined()
  for (const t of ['plain-talk', 'jargon', 'your next step', 'a sentence that is far too long']) expect(await ui.find({ key: `know:${t}` })).toBeUndefined()
})

test('old sentence-style saved terms are cleaned on read and written back', async ($, on) => {
  // A hand-rolled store, so the test sees every write.
  const store = new Map<string, unknown>([
    // mod-orchestrator: saved data is prefixed with the mod's name.
    ['plain-talk/terms', ['next.js: a popular tool for building web apps', 'next.js', 'order status is simulated on a timer, not set by staff', 'Git', 'built-in file-editing tool']],
  ])
  const writes: unknown[] = []
  on('store.get', ($, e) => ({ value: store.get(e.key) }) as never)
  on('store.set', ($, e) => {
    writes.push(e.value)
    store.set(e.key, e.value)
    return { value: undefined } as never
  })
  fillGaps(on, { skip: ['store.get', 'store.set'] })
  const { text } = await $.command.run({ command: 'plain', args: 'know' } as never)
  expect(text).toBe('Terms you know: next.js, git, built-in file-editing tool')
  expect(writes).toEqual([['next.js', 'git', 'built-in file-editing tool']])
  // Already tidy: a second read writes nothing.
  await $.command.run({ command: 'plain', args: 'know' } as never)
  expect(writes).toHaveLength(1)
})

test('/plain know adds comma-separated terms', async ($, on) => {
  mock.store(on)
  fillGaps(on, { skip: ['store'] })
  const { text } = await $.command.run({ command: 'plain', args: 'know API, Pull Request' } as never)
  expect(text).toContain('api, pull request')
  expect((await $.command.run({ command: 'plain', args: 'know api' } as never)).text).toContain('already knew')
  expect((await $.command.run({ command: 'plain', args: '' } as never)).text).toContain('Terms you know: 2')
})
