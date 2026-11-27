import { expect, mock, test } from 'claude-code/testing'

import { fillGaps } from '../../../tests/world'

// mod-orchestrator: saved data is prefixed with the mod's name; the guidance reaches the system
// prompt inside the merged section; prompt-enhancer's row has a Send button too, so the nudge's
// buttons are found by key.
const SHELF = 'idea-shelf/ideas:/proj/a'
const merged = (r: { sections: readonly { id: string; text: string }[] }) => r.sections.find(s => s.id === 'mod-orchestrator:mods')?.text ?? ''

for (const surface of ['terminal', 'desktop'] as const) {
  test(`shelve via /idea, send from pane (${surface})`, async ($, on) => {
    const sent: string[] = []
    mock.clock(on)
    const store: Record<string, unknown> = {}
    on('store.get', ($, e) => ({ value: store[e.key] }))
    on('store.set', ($, e) => { store[e.key] = e.value; return { value: undefined } })
    on('session.cwd', () => ({ value: '/proj/a' }))
    on('prompt.submit', ($, e) => {
      sent.push(e.text)
      return { text: e.text }
    })
    fillGaps(on, { skip: ['clock', 'store', 'session.cwd', 'prompt.submit'] })

    // the kit fills origin/presentation and pane props; casts keep tsc quiet
    await $.command.run({ command: 'idea', args: 'try a cache later' } as never)
    const ui = await $.ui.mount({ plugin: 'mod-orchestrator', surface, component: 'Pane', props: {} as never, requestId: 'idea-shelf' })
    expect(await ui.find({ text: 'try a cache later' })).toBeDefined()
    expect(store[SHELF]).toMatchObject([{ text: 'try a cache later' }])

    const send = await ui.find({ type: 'Button', text: 'Send' })
    await ui.press({ key: send!.props!.key as string })

    expect(sent).toEqual(['try a cache later'])
    expect(await ui.find({ text: 'try a cache later' })).toBeUndefined()
  })

  test(`Claude shelves via its tool, nudge sends fitting ideas (${surface})`, async ($, on) => {
    const sent: string[] = []
    mock.clock(on)
    const store: Record<string, unknown> = {}
    on('store.get', ($, e) => ({ value: store[e.key] }))
    on('store.set', ($, e) => { store[e.key] = e.value; return { value: undefined } })
    on('session.cwd', () => ({ value: '/proj/a' }))
    on('prompt.submit', ($, e) => { sent.push(e.text); return { text: e.text } })
    on('prompt.compose', () => ({ sections: [] }))
    on('turn.start', ($, e) => ({ turnId: e.turnId }))
    on('turn.complete', () => ({ text: '' }))
    on('tool.call', () => ({ result: {} as never }))
    // stands for the engine's own (empty) band when the mod yields
    on('ui.render', ($, e) => $.ui.resolve(e).Box({}))
    fillGaps(on, { skip: ['clock', 'store', 'session.cwd', 'prompt', 'turn', 'tool.call', 'ui.render'] })
    const turn = async (id: string, prompt: string, edited?: string, shelve?: string) => {
      await $.turn.start({ text: prompt, turnId: id })
      if (edited) await $.tool.call({ tool: 'Edit', file_path: edited, old_string: 'a', new_string: 'b' } as never)
      if (shelve) await $.tool.call({ tool: 'mcp__mod-orchestrator__shelve_idea', text: shelve })
      await $.turn.complete({ answer: '', durationMs: 1, isAborted: false, turnId: id, reason: 'answer' })
    }

    // the guidance rides along wherever the tool is offered, and nowhere else
    const COMPOSE = { model: 'm', promptModel: 'm', surfaces: [surface], outputStyle: null, traits: [] }
    const offered = await $.prompt.compose({ ...COMPOSE, tools: ['mcp__mod-orchestrator__shelve_idea'] })
    expect(merged(offered)).toContain('## Idea shelf')
    expect(merged(await $.prompt.compose({ ...COMPOSE, tools: [] }))).not.toContain('## Idea shelf')

    await $.command.run({ command: 'idea', args: 'cache the parser output' } as never)
    await $.command.run({ command: 'idea', args: 'rename the logo asset' } as never)

    // Claude's idea about the parser, shelved this very turn, is not nudged back at once
    await turn('t1', 'speed up parsing', '/proj/a/src/parser.ts', 'split parser.ts into lexer and grammar')
    expect(store[SHELF]).toMatchObject([{ source: 'you' }, { source: 'you' }, { source: 'claude' }])
    const pane = await $.ui.mount({ plugin: 'mod-orchestrator', surface, component: 'Pane', props: {} as never, requestId: 'idea-shelf' })
    expect(await pane.find({ text: 'Claude' })).toBeDefined()

    const BAND = { hasSurvey: false, isWorking: false, maxRows: 10, bodyColumns: 100 } as never
    const band = await $.ui.mount({ plugin: 'mod-orchestrator', surface, component: 'AbovePrompt', props: BAND })
    expect(await band.find({ text: '1 shelved idea fits' })).toBeDefined()
    expect(await band.find({ text: 'rename the logo' })).toBeUndefined()

    // dismissed ideas stay quiet on later turns
    await band.press({ key: 'nudge-dismiss' })
    expect(await band.find({ key: 'nudge-send' })).toBeUndefined()
    await turn('t2', 'more parser work', '/proj/a/src/parser.ts')
    expect(await band.find({ text: '1 shelved idea fits' })).toBeDefined() // Claude's idea, now from an earlier turn

    await band.press({ key: 'nudge-send' })
    expect(sent).toEqual(['split parser.ts into lexer and grammar'])
    expect(await band.find({ key: 'nudge-send' })).toBeUndefined()

    // a turn on unrelated ground nudges nothing
    await turn('t3', 'tidy the readme', '/proj/a/README.md')
    expect(await band.find({ key: 'nudge-send' })).toBeUndefined()
  })
}
