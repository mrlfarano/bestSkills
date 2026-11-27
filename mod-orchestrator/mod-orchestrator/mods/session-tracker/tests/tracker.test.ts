import { expect, test } from 'claude-code/testing'
import { fillGaps } from '../../../tests/world'

const DIR = '/home/me/.claude/session-tracker/-work-app'
const NOW = 1_000_000_000_000

test('tracks prompt, todos and files; shows other sessions in pane and band', async ($, on) => {
  const files = new Map<string, string>()
  const record = (id: string, extra: object) =>
    files.set(`${DIR}/${id}.json`, JSON.stringify({ id, root: '/work/app', startedAt: 0, tasks: [], ...extra }))
  record('ended', { beatAt: 0, lastPrompt: 'old work', title: 'Old work' })
  record('live', {
    beatAt: NOW,
    isBusy: true,
    lastPrompt: 'fix auth',
    title: 'Auth fix',
    doing: 'patching middleware',
    next: 'run tests',
    files: ['src/auth.ts'],
    edits: { 'src/auth.ts': NOW - 2 * 60_000 },
  })
  // mod-orchestrator: with session-monitor on, the two mods share one row above the prompt; this
  // test checks session-tracker's own row, so session-monitor starts off.
  files.set('/home/me/.claude/mod-orchestrator/mods.json', JSON.stringify({ mods: { 'session-monitor': { enabled: false } } }))
  const toasts: string[] = []

  on('clock.now', () => ({ value: NOW }))
  on('env.get', () => ({ value: '/home/me' }))
  on('session.id', () => ({ value: 'mine' }))
  on('session.root', () => ({ value: '/work/app' }))
  on('fs.exists', (_$, e) => ({
    value: files.has(e.path) || [...files.keys()].some(k => k.startsWith(`${e.path}/`)),
  }))
  on('fs.read', (_$, e) => ({ value: files.get(e.path) ?? '' }))
  on('fs.write', (_$, e) => {
    files.set(e.path, e.text)
    return { value: undefined }
  })
  on('fs.list', (_$, e) => ({
    value: [...files.keys()]
      .filter(k => k.startsWith(`${e.path}/`))
      .map(k => ({ name: k.slice(e.path!.length + 1), kind: 'file' as const, size: 1, mtimeMs: NOW, isLink: false })),
  }))
  on('prompt.submit', (_$, e) => ({ text: e.text }))
  on('ui.status', () => ({ value: undefined }))
  on('ui.toast', (_$, e) => {
    toasts.push(e.text)
    return { value: undefined }
  })
  on('tool.call', () => ({ result: {} }) as never)
  on('ui.open', () => ({ value: undefined }) as never)
  // Stands in for the engine's own (empty) band beneath the plugin.
  on('ui.render', () => ({ type: 'Box', props: {}, children: [] }) as never)

  fillGaps(on, { skip: ['clock.now', 'env.get', 'fs.exists', 'fs.list', 'fs.read', 'fs.write', 'prompt.submit', 'session.id', 'session.root', 'tool.call', 'ui.open', 'ui.render', 'ui.status', 'ui.toast'] })
  await $.prompt.submit({ text: 'Add login page' } as never)
  await $.tool.call({
    tool: 'TodoWrite',
    todos: [
      { content: 'Build form', status: 'in_progress', activeForm: 'Building form' },
      { content: 'Wire API', status: 'pending', activeForm: 'Wiring API' },
    ],
  } as never)
  const edit = { tool: 'Edit', file_path: '/work/app/src/auth.ts', old_string: 'a', new_string: 'b' } as never
  const first = await $.tool.call(edit)

  const saved = JSON.parse(files.get(`${DIR}/mine.json`)!)
  expect(saved.lastPrompt).toBe('Add login page')
  expect(saved.isBusy).toBe(true)
  expect(saved.files).toEqual(['src/auth.ts'])
  expect(saved.edits).toEqual({ 'src/auth.ts': NOW })
  expect(saved.tasks.map((t: { status: string }) => t.status)).toEqual(['in_progress', 'pending'])

  // clash: the live session edited src/auth.ts 2m ago → toast + note for Claude, edit still runs
  expect(first.deny).toBeUndefined()
  expect(toasts.some(t => t.includes('src/auth.ts') && t.includes('Auth fix') && t.includes('2m ago'))).toBe(true)
  const note = (first.context ?? []).join('\n')
  expect(note).toContain('re-read src/auth.ts')
  expect(note).toContain('Auth fix')
  expect(note).toContain('patching middleware')

  // our edit is now newer than theirs: no repeat warning
  const toastCount = toasts.length
  const second = await $.tool.call(edit)
  expect(second.context).toBeUndefined()
  expect(toasts.length).toBe(toastCount)

  // a file nobody else touched: no warning
  const other = await $.tool.call({ tool: 'Write', file_path: '/work/app/src/login.tsx', content: 'x' } as never)
  expect(other.context).toBeUndefined()
  expect(toasts.length).toBe(toastCount)

  for (const surface of ['terminal', 'desktop'] as const) {
    const pane = await $.ui.mount({
      plugin: 'mod-orchestrator',
      surface,
      component: 'Pane',
      requestId: 'session-tracker',
      props: {} as never,
    })
    expect(await pane.find({ type: 'Text', text: /Build form/ })).toBeDefined()
    expect(await pane.find({ type: 'Text', text: /Wire API/ })).toBeDefined()
    expect(await pane.find({ type: 'Text', text: /1\/2|0\/2/ })).toBeDefined()
    expect(await pane.find({ type: 'Text', text: /claude --resume ended/ })).toBeDefined()
    expect(await pane.find({ type: 'Text', text: /File clashes/ })).toBeDefined()
    expect(await pane.find({ type: 'Text', text: /src\/auth\.ts · also edited by "Auth fix"/ })).toBeDefined()

    const band = await $.ui.mount({
      plugin: 'mod-orchestrator',
      surface,
      component: 'AbovePrompt',
      props: { hasSurvey: false, isWorking: false, maxRows: 30, bodyColumns: 120 } as never,
    })
    expect(await band.find({ type: 'Text', text: /Auth fix/ })).toBeDefined()
    expect(await band.find({ type: 'Text', text: /patching middleware/ })).toBeDefined()
    expect(await band.find({ type: 'Text', text: /same files as you/ })).toBeDefined()
    expect(await band.find({ type: 'Text', text: /Clash: src\/auth\.ts .*patching middleware/ })).toBeDefined()
    expect(await band.find({ type: 'Text', text: /\/tracker for details/ })).toBeDefined()
  }

  const ran = await $.command.run({ command: 'tracker', args: '' } as never)
  expect(JSON.stringify(ran)).toContain('Sessions pane opened')
})
