import { expect, mock, test } from 'claude-code/testing'
import { fillGaps } from '../../../tests/world'

const usage = { input_tokens: 1, output_tokens: 1, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 }
// Stands in for the engine's own (empty) band beneath the plugin.
const EMPTY_BAND = () => ({ type: 'Box', props: {}, children: [] }) as never

test('Enhance replaces the draft, Send submits it', async ($, on) => {
  let box = 'fix login'
  const sent: string[] = []

  on('ui.render', EMPTY_BAND)
  on('prompt.read', () => ({ value: { text: box, cursor: box.length } }))
  on('model.fork', (_$, e) => ({ value: { isAnswered: true, text: `Enhanced: ${e.prompt.includes('fix login')}`, usage } }))
  on('prompt.fill', (_$, e) => {
    box = e.text
    return { isFilled: true, text: box }
  })
  on('prompt.submit', (_$, e) => {
    sent.push(e.text)
    return { text: e.text }
  })
  fillGaps(on, { skip: ['model.fork', 'prompt.fill', 'prompt.read', 'prompt.submit', 'ui.render'] })

  for (const surface of ['terminal', 'desktop'] as const) {
    box = 'fix login'
    sent.length = 0
    const ui = await $.ui.mount({ plugin: 'mod-orchestrator', surface, component: 'AbovePrompt', props: { hasSurvey: false, bodyColumns: 80 } as never })

    await ui.press({ key: 'enhance' })
    expect(box).toBe('Enhanced: true')

    await ui.press({ key: 'send' })
    expect(sent).toEqual(['Enhanced: true'])
    expect(box).toBe('')
    await ui.unmount()
  }

  box = ''
  await $.command.run({ command: 'enhance', args: 'fix login' } as never)
  expect(box).toBe('Enhanced: true')
})

const REPLY = 'Fix the login bug in src/auth.ts\n<<<CHANGES>>>\n- references src/auth.ts\n- adds "tests pass" as done\n- uses /code-review\n- a fourth note is dropped'

test('Enhance shows what changed, at most 3 lines, cleared on send', async ($, on) => {
  let box = 'fix login'
  on('ui.render', EMPTY_BAND)
  on('prompt.read', () => ({ value: { text: box, cursor: box.length } }))
  on('model.fork', () => ({ value: { isAnswered: true, text: REPLY, usage } }))
  on('prompt.fill', (_$, e) => {
    box = e.text
    return { isFilled: true, text: box }
  })
  on('prompt.submit', (_$, e) => ({ text: e.text }))
  fillGaps(on, { skip: ['model.fork', 'prompt.fill', 'prompt.read', 'prompt.submit', 'ui.render'] })

  for (const surface of ['terminal', 'desktop'] as const) {
    box = 'fix login'
    const ui = await $.ui.mount({ plugin: 'mod-orchestrator', surface, component: 'AbovePrompt', props: { hasSurvey: false, bodyColumns: 20 } as never })

    await ui.press({ key: 'enhance' })
    expect(box).toBe('Fix the login bug in src/auth.ts')
    const notes = await ui.find({ key: 'changes' })
    expect(notes?.children).toHaveLength(3)
    expect(notes?.text).toContain('+ references src/a+') // cut to bodyColumns - 2
    expect(notes?.text).not.toContain('src/au')
    expect(notes?.text).not.toContain('fourth')

    await ui.press({ key: 'send' })
    expect(await ui.find({ key: 'changes' })).toBeUndefined()
    await ui.unmount()
  }
})

test('Sends are remembered per project and steer the next rewrite', async ($, on) => {
  mock.store(on, {
    'prompt-enhancer/taste:/other': [{ edited: true, delta: -500, rewrite: 'other project', sent: 'x' }],
  })
  on('session.root', () => ({ value: '/proj' }))
  on('ui.render', EMPTY_BAND)
  let box = 'fix login'
  const asks: string[] = []
  on('prompt.read', () => ({ value: { text: box, cursor: box.length } }))
  on('model.fork', (_$, e) => {
    asks.push(e.prompt)
    return { value: { isAnswered: true, text: REPLY, usage } }
  })
  on('prompt.fill', (_$, e) => {
    box = e.text
    return { isFilled: true, text: box }
  })
  on('prompt.submit', (_$, e) => ({ text: e.text }))
  fillGaps(on, { skip: ['model.fork', 'prompt.fill', 'prompt.read', 'prompt.submit', 'session.root', 'store', 'ui.render'] })
  const ui = await $.ui.mount({ plugin: 'mod-orchestrator', surface: 'terminal', component: 'AbovePrompt', props: { hasSurvey: false, bodyColumns: 80 } as never })

  // No history yet in this project (the other project's record is not read).
  await ui.press({ key: 'enhance' })
  expect(asks[0]).not.toContain('<user_taste>')

  // A submit that is not the user's (here the test's own, not the composer's) teaches nothing.
  await $.prompt.submit({ text: 'from elsewhere' } as never)

  // Sent unchanged.
  await ui.press({ key: 'send' })
  box = 'fix login'
  await ui.press({ key: 'enhance' })
  expect(asks[1]).toContain('the user sent 1 unchanged and edited 0')

  // The user trims the rewrite before sending.
  box = 'Fix login in src/auth.ts'
  await ui.press({ key: 'send' })
  box = 'fix login'
  await ui.press({ key: 'enhance' })
  expect(asks[2]).toContain('the user sent 1 unchanged and edited 1')
  expect(asks[2]).toContain('<rewrite>Fix the login bug in src/auth.ts</rewrite>\n<sent>Fix login in src/auth.ts</sent>')

  // A long edit is clipped, and only the last 10 records are kept.
  for (let i = 0; i < 12; i++) {
    box = 'y'.repeat(1000)
    await ui.press({ key: 'send' })
    box = 'fix login'
    await ui.press({ key: 'enhance' })
  }
  const last = asks[asks.length - 1]
  expect(last).toContain('Of your last 10 rewrites')
  expect(last).toContain('be more thorough')
  expect(last).not.toContain('y'.repeat(300))
  expect(last).toContain(`${'y'.repeat(299)}…`)
  expect(last).not.toContain('other project')
  await ui.unmount()
})
