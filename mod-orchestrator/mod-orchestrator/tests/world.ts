import { mock } from 'claude-code/testing'
import type { On } from 'claude-code'

// Bundled, every mod loads in every test, so each one's session start and timers reach for the
// home folder, the session list, the clock and the rest. A test calls fillGaps(on) after its own
// mocks, and these answer whatever the test does not answer itself.

export const HOME = '/home/test'
export const STATE = `${HOME}/.claude/mod-orchestrator/mods.json`

// The fields of the events answered here that the answers read.
type Fields = { path: string; text: string; name: string; cwd: string }
type Answer = (e: Fields) => unknown

// What fillGaps answers, by event.
const answers = (files: Map<string, string>): Record<string, Answer> => ({
  'fs.exists': e => ({ value: files.has(e.path) }),
  'fs.read': e => (files.has(e.path) ? { value: files.get(e.path) } : { deny: `${e.path}: not found` }),
  'fs.write': e => (files.set(e.path, e.text), { value: undefined }),
  'fs.list': () => ({ value: [] }),
  'process.run': () => ({ value: { exitCode: 0, stdout: '{"installed":[],"available":[]}', stderr: '' } }),
  'command.list': () => ({ value: [] }),
  'command.register': e => ({ value: { command: e.name } }),
  'tool.register': () => ({ value: {} }),
  'session.start': e => ({ cwd: e.cwd }),
  'session.cwd': () => ({ value: '/work' }),
  'session.root': () => ({ value: '/work' }),
  'session.id': () => ({ value: 'test-session' }),
  'ui.status': () => ({ value: undefined }),
  'ui.toast': () => ({ value: undefined }),
  'ui.open': () => ({ value: { isPlaced: true } }),
  'ui.close': () => ({ value: undefined }),
  'ui.panes': () => ({ value: [] }),
  'ui.log': () => ({ value: undefined }),
  'audio.play': () => ({ value: undefined }),
})

// A test hooks each event once, as a plugin does, so `skip` names what the test answers itself:
// an event (`session.start`) or a whole noun (`store`, `clock`, `fs`). `off`: bundled mods that
// start turned off (written to mods.json). Answers files from `files`, and returns it.
export function fillGaps(on: On, options: { skip?: readonly string[]; off?: readonly string[]; files?: Map<string, string> } = {}) {
  const files = options.files ?? new Map<string, string>()
  if (options.off?.length) {
    files.set(STATE, JSON.stringify({ mods: Object.fromEntries(options.off.map(name => [name, { enabled: false }])) }))
  }
  const wants = (event: string) => !(options.skip ?? []).some(s => s === event || event.startsWith(`${s}.`))
  if (wants('clock.now')) mock.clock(on)
  if (wants('store.get')) mock.store(on)
  if (wants('env.get')) mock.env(on, { HOME })
  for (const [event, answer] of Object.entries(answers(files))) {
    if (wants(event)) on(event as never, (($: unknown, e: Fields) => answer(e)) as never)
  }

  return files
}

// A bundled mod's settings as mods.json holds them after the test.
export const settingsIn = (files: Map<string, string>, mod: string) =>
  (JSON.parse(files.get(STATE) ?? '{}') as { mods?: Record<string, { config?: Record<string, unknown> }> }).mods?.[mod]?.config
