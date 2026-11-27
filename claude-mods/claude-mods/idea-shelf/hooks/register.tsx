import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Idea } from '../types'

const PANE = 'idea-shelf'
const TOOL = 'mcp__idea-shelf__shelve_idea'
const ideas = atom({ plugin: 'idea-shelf', key: 'ideas' } as const, [])
const nudge = atom({ plugin: 'idea-shelf', key: 'nudge' } as const, [])

const GUIDANCE = `# Idea shelf
When you notice a tangent or side improvement that is not part of the current task (a refactor, a missing test, a cleanup, a follow-up feature), do not act on it mid-task. Call the \`${TOOL}\` tool with a one-line description that names the files or area it concerns, then carry on with the task. The user reviews shelved ideas later.`

// Common words that would match almost anything; left out of relevance matching.
const STOP = new Set(('this that with from into have will would could should about after before then than them they ' +
  'there their what when where which while also just like make more most some such only very each other these those ' +
  'file files code idea ideas maybe later todo want need using used use add adds added fix fixes update changes change').split(' '))

// Lowercased keywords of a text: camelCase, snake_case and paths split apart.
function words(text: string) {
  return text
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .map(w => w.replace(/s$/, ''))
    .filter(w => w.length >= 4 && !STOP.has(w))
}

// Words naming a file: its base name and its folder (not the whole absolute path).
function pathWords(path: string) {
  return words(path.split('/').slice(-2).join(' '))
}

// One shelf per project, keyed by the session's working directory.
async function storeKey($: EngineInterface) {
  return `ideas:${await $.session.cwd()}`
}

// Writes the shelf to the atom (redraws) and the store (survives sessions).
async function save($: EngineInterface, fn: (list: Idea[]) => Idea[]) {
  const list = await update($, ideas, fn)
  await $.store.set(await storeKey($), list)
  $.ui.status(list.length ? `💡 ${list.length} shelved` : undefined)
}

async function add($: EngineInterface, text: string, source: Idea['source'] = 'you') {
  const id = `${await $.clock.now()}-${Math.random().toString(36).slice(2, 6)}`
  await save($, list => [...list, { id, text, source }])
  return id
}

// Removes the ideas from the shelf and hands them to Claude as one prompt.
async function send($: EngineInterface, picked: Idea[]) {
  if (!picked.length) return
  const ids = new Set(picked.map(idea => idea.id))
  await save($, list => list.filter(one => !ids.has(one.id)))
  await update($, nudge, list => list.filter(id => !ids.has(id)))
  const text = picked.length === 1
    ? picked[0]!.text
    : `Shelved ideas to pick up:\n${picked.map(idea => `- ${idea.text}`).join('\n')}`
  // Queued by the engine; runs once Claude is idle.
  void $.prompt.submit({ text, asUser: true })
  $.ui.toast(picked.length === 1 ? 'Idea queued for Claude' : `${picked.length} ideas queued for Claude`)
}

export const register: Register = on => {
  // What the current main-loop turn touched; reset at each turn.start.
  let topics = new Set<string>()
  let shelvedThisTurn = new Set<string>()
  // Ideas whose nudge was dismissed: never nudged again this session.
  const dismissed = new Set<string>()

  on('session.start', async ($, e, next) => {
    await $.command.register({
      name: 'idea',
      description: 'Shelve an idea for later (no args: open the shelf)',
      argumentHint: '[idea]',
      immediate: true,
    })
    await $.tool.register({
      name: 'shelve_idea',
      description: 'Shelve a side idea or tangent for the user to review later, instead of acting on it now. ' +
        'Use for improvements noticed mid-task that are outside its scope. Name the files or area it concerns.',
      inputSchema: {
        type: 'object',
        properties: { text: { type: 'string', description: 'The idea, one line' } },
        required: ['text'],
      },
      isDeferred: false,
    })
    const stored = ((await $.store.get(await storeKey($))) ?? []) as Idea[]
    await save($, () => stored)

    return next(e)
  })

  // Tell the model about the tool, wherever it is offered.
  on('prompt.compose', async ($, e, next) => {
    const composed = await next(e)
    if (!e.tools.includes(TOOL)) return composed
    return { sections: [...composed.sections, { id: 'idea-shelf:guidance', text: GUIDANCE, scope: 'session' as const }] }
  })

  on('tool.call', { tool: TOOL }, async ($, e) => {
    const text = typeof e.text === 'string' ? e.text.trim() : ''
    if (!text) return { deny: 'shelve_idea needs a non-empty `text`.' }
    shelvedThisTurn.add(await add($, text, 'claude'))
    $.ui.toast(`Claude shelved: ${text}`)
    return { result: `Shelved for the user: ${text}` }
  }).catch(() => ({ deny: 'idea-shelf: could not shelve that idea.' }))

  on('command.run', { command: 'idea' }, async ($, e) => {
    const text = e.args.trim()
    if (!text) {
      await $.ui.open({ id: PANE, title: 'Idea shelf', focus: true })
      return { text: 'Idea shelf opened.' }
    }
    await add($, text)
    return { text: `Shelved: ${text}` }
  })

  // Relevance tracking: the prompt's words and the files written this turn.
  on('turn.start', async ($, e, next) => {
    topics = new Set(words(e.text))
    shelvedThisTurn = new Set()
    await update($, nudge, () => [])
    return next(e)
  })

  on('tool.call', { tool: ['Edit', 'Write', 'NotebookEdit'] }, async ($, e, next) => {
    const ran = await next(e)
    const input = e as { file_path?: unknown; notebook_path?: unknown }
    const path = input.file_path ?? input.notebook_path
    if (ran.deny === undefined && !ran.isError && typeof path === 'string') {
      for (const word of pathWords(path)) topics.add(word)
    }
    return ran
  }).catch(($, e, next) => next(e)) // a tracking slip never blocks the edit

  // At most one nudge per main-loop turn, for ideas sharing a keyword with it.
  on('turn.complete', async ($, e, next) => {
    if (e.agentId === undefined && !e.isAborted && topics.size) {
      const fits = (await read($, ideas)).filter(idea =>
        !shelvedThisTurn.has(idea.id) && !dismissed.has(idea.id) && words(idea.text).some(w => topics.has(w)))
      await update($, nudge, () => fits.map(idea => idea.id))
    }
    return next(e)
  })

  // Stacked over whatever else draws there (another mod's band).
  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const below = await next(e)
    const ids = await read($, nudge)
    if (e.props.hasSurvey || e.props.isWorking || !ids.length) return below
    const fits = (await read($, ideas)).filter(idea => ids.includes(idea.id))
    if (!fits.length) return below

    const { Box, Button, Text } = $.ui.resolve(e)
    const label = fits.length === 1 ? '1 shelved idea fits' : `${fits.length} shelved ideas fit`
    return (
      <Box flexDirection="column">
        <Box>
          <Text>💡 {label} what you just did: </Text>
          <Text dimColor wrap="truncate-end">{fits.map(idea => idea.text).join(' · ')} </Text>
          <Button key="nudge-send" label="Send" variant="primary" onPress={() => send($, fits)} />
          <Button key="nudge-dismiss" label="Dismiss" role="dismiss" onPress={async () => {
            for (const idea of fits) dismissed.add(idea.id)
            await update($, nudge, () => [])
          }} />
        </Box>
        {below}
      </Box>
    )
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const elements = $.ui.resolve(e)
    const { Box, Text, Button } = elements
    // mobile has no Input; there the shelf is fed by /idea alone
    const Input = 'Input' in elements ? elements.Input : undefined
    const list = await read($, ideas)

    return (
      <Box flexDirection="column">
        {Input && (
          <Input key="new" label="+ " placeholder="New idea…" submitLabel="shelve" autoFocus
            onSubmit={value => { if (value.trim()) void add($, value.trim()) }} />
        )}
        {list.length === 0 && <Text dimColor>Shelf empty. Add with /idea &lt;text&gt;.</Text>}
        {list.map(idea => (
          <Box key={idea.id}>
            <Button key={`send-${idea.id}`} label="Send" onPress={() => send($, [idea])} />
            <Button key={`del-${idea.id}`} label="✕" onPress={() => save($, l => l.filter(o => o.id !== idea.id))} />
            <Text dimColor> {idea.source === 'claude' ? 'Claude' : 'you'}</Text>
            <Text> {idea.text}</Text>
          </Box>
        ))}
      </Box>
    )
  })
}
