import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { SessionRecord, Task } from '../types'
import { every as modEvery, offCommand, status as modStatus, stepsAside, toast as modToast } from '../../../core/shared'
import { isSessionsRowMerged } from '../../../core/sessions-row'
import { config } from '../../../core/state'
import type { HookIn, HookNext } from '../../../core/mod'

const PANE = 'session-tracker'
const BEAT_MS = 15_000
const STALE_MS = 60_000
const KEEP_MS = 7 * 24 * 3600_000
const CLASH_MS = 30 * 60_000 // edits older than this no longer count as a clash
export const sessions = atom({ plugin: 'mod-orchestrator', key: 'session-tracker.sessions' } as const, [])
const isCollapsed = atom({ plugin: 'mod-orchestrator', key: 'session-tracker.isCollapsed' } as const, false)

const clip = (text: string, max: number) => {
  const flat = text.replace(/\s+/g, ' ').trim()
  return flat.length > max ? `${flat.slice(0, max - 1)}…` : flat
}

// Last paragraph of the answer: fallback until the first summary lands.
const tail = (answer: string) =>
  clip(answer.trim().split(/\n\s*\n/).at(-1) ?? '', 300)

export const isAlive = (s: SessionRecord, now: number) =>
  s.endedAt === undefined && now - s.beatAt < STALE_MS

const ago = (ms: number) => {
  const m = Math.round(ms / 60_000)
  return m < 1 ? 'now' : m < 60 ? `${m}m` : m < 1440 ? `${Math.round(m / 60)}h` : `${Math.round(m / 1440)}d`
}

const nameOf = (s: SessionRecord) => s.title ?? (s.lastPrompt ? clip(s.lastPrompt, 40) : s.id.slice(0, 8))

const doingOf = (s: SessionRecord) =>
  s.tasks.find(t => t.status === 'in_progress')?.text ?? s.doing

const nextOf = (s: SessionRecord) =>
  s.tasks.find(t => t.status === 'pending')?.text ?? s.next

const bar = (tasks: Task[]) => {
  const done = tasks.filter(t => t.status === 'completed').length
  const cells = Math.min(10, tasks.length)
  const filled = Math.round((done / tasks.length) * cells)
  return `${'▰'.repeat(filled)}${'▱'.repeat(cells - filled)} ${done}/${tasks.length}`
}

const shared = (a: SessionRecord, b: SessionRecord) =>
  (a.files ?? []).filter(f => (b.files ?? []).includes(f))

const isRecent = (at: number | undefined, now: number) => at !== undefined && now - at < CLASH_MS

type Clash = { file: string; other: SessionRecord; at: number }

// Files both this session and another live one edited within CLASH_MS.
export const clashesOf = (mine: SessionRecord | undefined, list: SessionRecord[], now: number): Clash[] =>
  !mine
    ? []
    : list
        .filter(o => o.id !== mine.id && isAlive(o, now))
        .flatMap(o =>
          Object.entries(o.edits ?? {})
            .filter(([f, at]) => isRecent(at, now) && isRecent(mine.edits?.[f], now))
            .map(([file, at]) => ({ file, other: o, at })),
        )
        .sort((a, b) => b.at - a.at)

const agoText = (ms: number) => (ago(ms) === 'now' ? 'just now' : `${ago(ms)} ago`)

const clashLine = (c: Clash, now: number) => {
  const task = doingOf(c.other) ?? c.other.lastPrompt
  return `${c.file} · also edited by "${nameOf(c.other)}" ${agoText(now - c.at)}${task ? ` · ${clip(task, 60)}` : ''}`
}

// Module variables reset on hot reload; ensure() reloads `me` from disk.
let me: SessionRecord | undefined
let dir = ''
// mod-orchestrator: read by core/sessions-band.tsx.
export const currentSession = () => me

async function ensure($: EngineInterface) {
  const id = await $.session.id()
  if (me?.id === id) return me
  const root = await $.session.root()
  const home = (await $.env.get('HOME')) ?? '/tmp'
  dir = `${home}/.claude/session-tracker/${root.replace(/[^a-zA-Z0-9]/g, '-')}`
  const path = `${dir}/${id}.json`
  const now = await $.clock.now()
  const saved = (await $.fs.exists(path))
    ? (JSON.parse(await $.fs.read(path)) as SessionRecord)
    : undefined
  me = saved
    ? { ...saved, endedAt: undefined, isBusy: false }
    : { id, root, startedAt: now, beatAt: now, tasks: [] }
  return me
}

async function refresh($: EngineInterface) {
  if (!dir || !(await $.fs.exists(dir))) return
  const now = await $.clock.now()
  const found: SessionRecord[] = []
  for (const entry of await $.fs.list(dir)) {
    if (entry.kind !== 'file' || !entry.name.endsWith('.json')) continue
    if (now - entry.mtimeMs > KEEP_MS) continue
    try {
      const s = JSON.parse(await $.fs.read(`${dir}/${entry.name}`)) as SessionRecord
      // a session that never got a prompt has nothing to show
      if (s.id === me?.id || s.lastPrompt) found.push(s)
    } catch {
      // half-written by another session; next refresh picks it up
    }
  }
  const rank = (s: SessionRecord) => (s.id === me?.id ? 0 : isAlive(s, now) ? 1 : 2)
  found.sort((a, b) => rank(a) - rank(b) || b.beatAt - a.beatAt)
  await update($, sessions, () => found)
  const others = found.filter(s => s.id !== me?.id && isAlive(s, now))
  const overlap = me ? others.filter(s => shared(me!, s).length > 0).length : 0
  modStatus($, 'session-tracker', 
    others.length
      ? `👥 ${others.length} other session${others.length > 1 ? 's' : ''}${overlap ? ` · ⚠ ${overlap} touching your files` : ''}`
      : undefined,
  )
}

async function save($: EngineInterface, change?: (s: SessionRecord) => void) {
  const s = await ensure($)
  change?.(s)
  s.beatAt = await $.clock.now()
  await $.fs.write(`${dir}/${s.id}.json`, JSON.stringify(s, null, 2))
  await refresh($)
}

// One cheap haiku call per turn → TITLE / DONE / DOING / NEXT.
async function summarize($: EngineInterface, answer: string) {
  const s = await ensure($)
  const prompt = [
    'Summarize where this Claude Code session stands, for a teammate glancing at it.',
    'Reply with exactly four lines, no markdown:',
    'TITLE: <2-5 word name for the overall work; keep the previous title unless the work clearly changed>',
    'DONE: <what has been accomplished so far, under 100 chars>',
    'DOING: <what is in progress or unfinished right now, or "waiting for user", under 100 chars>',
    'NEXT: <the concrete next step, under 100 chars>',
    '',
    `Previous: TITLE: ${s.title ?? '-'} | DONE: ${s.done ?? '-'} | DOING: ${s.doing ?? '-'} | NEXT: ${s.next ?? '-'}`,
    `Tasks: ${s.tasks.map(t => `[${t.status}] ${t.text}`).join('; ') || 'none'}`,
    `Files edited: ${(s.files ?? []).join(', ') || 'none'}`,
    `Latest user request: ${s.lastPrompt ?? '-'}`,
    `Assistant's latest reply:\n${answer.slice(-6000)}`,
  ].join('\n')
  const r = await $.model.complete({ model: 'haiku', prompt, maxTokens: 300, timeoutMs: 30_000 })
  if (!r.isAnswered) {
    $.ui.log(`session-tracker: summary skipped (${r.reason})`)
    return
  }
  const pick = (label: string) => r.text.match(new RegExp(`^\\s*${label}:\\s*(.+)$`, 'mi'))?.[1]?.trim()
  await save($, x => {
    x.title = pick('TITLE') ?? x.title
    x.done = pick('DONE') ?? x.done
    x.doing = pick('DOING') ?? x.doing
    x.next = pick('NEXT') ?? x.next
  })
}

// Records the edit; if another live session edited the same file recently (and
// after our own last edit of it), toasts and returns a note for Claude.
async function trackFile($: EngineInterface, path: string): Promise<string | undefined> {
  const s = await ensure($)
  const rel = path.startsWith(`${s.root}/`) ? path.slice(s.root.length + 1) : path
  await refresh($) // pick up the other sessions' latest edits
  const now = await $.clock.now()
  const since = Math.max(s.edits?.[rel] ?? 0, now - CLASH_MS)
  const clash = (await read($, sessions)).find(
    o => o.id !== s.id && isAlive(o, now) && (o.edits?.[rel] ?? 0) > since,
  )
  await save($, x => {
    x.edits = Object.fromEntries(
      Object.entries({ ...x.edits, [rel]: now }).filter(([, at]) => isRecent(at, now)),
    )
    if (!x.files?.includes(rel)) x.files = [rel, ...(x.files ?? [])].slice(0, 12)
  })
  if (!clash) return undefined

  const task = doingOf(clash) ?? clash.lastPrompt
  const when = agoText(now - clash.edits![rel]!)
  modToast($, 'session-tracker', `⚠ ${rel} was edited ${when} by "${nameOf(clash)}"${task ? ` (${clip(task, 60)})` : ''}`, {
    timeoutMs: 8000,
  })
  return [
    `session-tracker: another Claude session in this folder ("${nameOf(clash)}"${task ? `, working on: ${clip(task, 120)}` : ''})`,
    `edited ${rel} ${when}. The copy you read earlier may be out of date: re-read ${rel} before editing it again,`,
    'and keep the other session\'s changes. If this edit failed because the text no longer matched, re-read and retry.',
  ].join(' ')
}

export async function openPane($: EngineInterface) {
  await refresh($)
  await $.ui.open({ id: PANE, title: 'Sessions here' })
}

// mod-orchestrator: hooks with a matcher stay here; the rest are exported below and chained
// with the other mods' hooks for the same event (hooks/mods.generated.ts).
export const register: Register = on => {

  on('command.run', { command: 'tracker' }, async $ => {
    if (stepsAside('session-tracker', 'command.run')) return offCommand('session-tracker')
    await openPane($)
    return { text: 'Sessions pane opened.' }
  })


  // The edit always proceeds; on a clash Claude reads a note after the tool result.
  on('tool.call', { tool: 'Edit' }, async ($, e, next) => {
    if (stepsAside('session-tracker', 'tool.call', e)) return next(e)
    const note = e.agentId === undefined ? await trackFile($, e.file_path) : undefined
    const ran = await next(e)
    return note && ran.deny === undefined ? { ...ran, context: [...(ran.context ?? []), note] } : ran
  }).catch(($, e, next) => next(e))

  on('tool.call', { tool: 'Write' }, async ($, e, next) => {
    if (stepsAside('session-tracker', 'tool.call', e)) return next(e)
    const note = e.agentId === undefined ? await trackFile($, e.file_path) : undefined
    const ran = await next(e)
    return note && ran.deny === undefined ? { ...ran, context: [...(ran.context ?? []), note] } : ran
  }).catch(($, e, next) => next(e))

  on('tool.call', { tool: 'TodoWrite' }, async ($, e, next) => {
    if (stepsAside('session-tracker', 'tool.call', e)) return next(e)
    if (e.agentId === undefined) {
      const tasks: Task[] = e.todos.map((t, i) => ({ id: `todo-${i}`, text: t.content, status: t.status }))
      await save($, s => (s.tasks = tasks))
    }
    return next(e)
  }).catch(($, e, next) => next(e))

  on('tool.call', { tool: 'TaskCreate' }, async ($, e, next) => {
    if (stepsAside('session-tracker', 'tool.call', e)) return next(e)
    const ran = await next(e)
    const task = (ran.result as { task?: { id: string; subject: string } } | undefined)?.task
    if (e.agentId === undefined && task) {
      await save($, s => s.tasks.push({ id: task.id, text: task.subject, status: 'pending' }))
    }
    return ran
  }).catch(($, e, next) => next(e))

  on('tool.call', { tool: 'TaskUpdate' }, async ($, e, next) => {
    if (stepsAside('session-tracker', 'tool.call', e)) return next(e)
    const ran = await next(e)
    if (e.agentId === undefined && (ran.result as { success?: boolean } | undefined)?.success) {
      await save($, s => {
        s.tasks = s.tasks
          .filter(t => !(t.id === e.taskId && e.status === 'deleted'))
          .map(t =>
            t.id !== e.taskId
              ? t
              : {
                  ...t,
                  text: e.subject ?? t.text,
                  status: e.status && e.status !== 'deleted' ? e.status : t.status,
                },
          )
      })
    }
    return ran
  }).catch(($, e, next) => next(e))



  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const { Box, Text } = $.ui.resolve(e)
    const list = await read($, sessions)
    const now = await $.clock.now()
    const clashes = clashesOf(me, list, now)

    return (
      <Box flexDirection="column" gap={1}>
        {list.length === 0 && <Text dimColor>No sessions tracked yet.</Text>}
        {clashes.length > 0 && (
          <Box flexDirection="column" borderStyle="round" borderColor="red" paddingX={1}>
            <Text bold color="red">
              ⚠ File clashes (last {CLASH_MS / 60_000}m)
            </Text>
            {clashes.slice(0, 6).map(c => (
              <Text key={`${c.other.id}:${c.file}`} wrap="truncate">
                {clashLine(c, now)}
              </Text>
            ))}
          </Box>
        )}
        {list.slice(0, 8).map(s => {
          const alive = isAlive(s, now)
          const isMe = s.id === me?.id
          const doing = doingOf(s)
          const nextUp = nextOf(s)
          const overlap = me && !isMe && alive ? shared(me, s) : []
          const [dot, state, tint] = !alive
            ? ['○', `ended ${ago(now - s.beatAt)} ago`, 'gray']
            : s.isBusy
              ? ['●', 'working', 'yellow']
              : ['◐', 'waiting for input', 'green']
          return (
            <Box
              key={s.id}
              flexDirection="column"
              borderStyle="round"
              borderColor={isMe ? 'cyan' : tint}
              borderDimColor={!alive}
              paddingX={1}
            >
              <Box justifyContent="space-between">
                <Text bold wrap="truncate" dimColor={!alive}>
                  {isMe ? '★ ' : ''}{nameOf(s)}
                </Text>
                <Text color={tint}>
                  {dot} {state}
                </Text>
              </Box>
              <Text dimColor wrap="truncate">
                {isMe ? 'this session' : s.id.slice(0, 8)} · started {agoText(now - s.startedAt)} · {s.turns ?? 0} turns
              </Text>
              {s.done && (
                <Text wrap="wrap">
                  <Text color="green">✓ Done   </Text>
                  {s.done}
                </Text>
              )}
              {doing && (
                <Text wrap="wrap">
                  <Text color="yellow">◆ Doing  </Text>
                  {doing}
                </Text>
              )}
              {nextUp && (
                <Text wrap="wrap">
                  <Text color="cyan">→ Next   </Text>
                  {nextUp}
                </Text>
              )}
              {!s.done && !doing && s.lastAnswer && (
                <Text dimColor wrap="wrap">
                  … {s.lastAnswer}
                </Text>
              )}
              {s.tasks.length > 0 && (
                <Text>
                  <Text dimColor>☰ Tasks  </Text>
                  <Text color="magenta">{bar(s.tasks)}</Text>
                </Text>
              )}
              {s.files && s.files.length > 0 && (
                <Text dimColor wrap="truncate">
                  ✎ Files  {s.files.slice(0, 5).join(', ')}
                </Text>
              )}
              {overlap.length > 0 && (
                <Text color="red" wrap="truncate">
                  ⚠ Also edited here: {overlap.join(', ')}
                </Text>
              )}
              {!alive && <Text dimColor>↺ claude --resume {s.id}</Text>}
            </Box>
          )
        })}
      </Box>
    )
  })

  // Always-visible band: what the OTHER live sessions here are doing.
  // Stacked over whatever else draws there (another mod's band).
  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (stepsAside('session-tracker', 'ui.render', e)) return next(e)
    // mod-orchestrator: with session-monitor on too, core/sessions-band.tsx draws one row for both.
    if (isSessionsRowMerged()) return next(e)
    const below = await next(e)
    const now = await $.clock.now()
    const others = (await read($, sessions)).filter(s => s.id !== me?.id && isAlive(s, now))
    if (e.props.hasSurvey || others.length === 0) return below

    const { Box, Button, Text } = $.ui.resolve(e)
    const collapsed = await read($, isCollapsed)
    const clashes = clashesOf(me, await read($, sessions), now)
    const toggle = (
      <Button
        key="toggle"
        label={collapsed ? 'show' : 'hide'}
        plain
        dimColor
        onPress={() => update($, isCollapsed, v => !v)}
      />
    )

    if (collapsed) {
      return (
        <Box flexDirection="column">
          <Box gap={1}>
            <Text dimColor>👥 {others.length} other session{others.length > 1 ? 's' : ''} in this folder ·</Text>
            {clashes.length > 0 && (
              <Text color="red">
                ⚠ {clashes.length} file clash{clashes.length > 1 ? 'es' : ''} ·
              </Text>
            )}
            {toggle}
          </Box>
          {below}
        </Box>
      )
    }

    return (
      <Box flexDirection="column">
      <Box flexDirection="column" borderStyle="round" borderColor="gray" paddingX={1}>
        <Box justifyContent="space-between">
          <Text dimColor>👥 Also working in this folder · /tracker for details</Text>
          {toggle}
        </Box>
        {clashes.slice(0, 2).map(c => (
          <Text key={`${c.other.id}:${c.file}`} color="red" wrap="truncate">
            ⚠ Clash: {clashLine(c, now)}
          </Text>
        ))}
        {others.slice(0, 3).map(s => {
          const doing = doingOf(s) ?? s.lastPrompt
          const nextUp = nextOf(s)
          const overlap = me ? shared(me, s) : []
          return (
            <Box key={s.id} flexDirection="column">
              <Text wrap="truncate">
                <Text color={s.isBusy ? 'yellow' : 'green'}>{s.isBusy ? '●' : '◐'} </Text>
                <Text bold>{nameOf(s)}</Text>
                <Text dimColor> · {s.isBusy ? 'working' : 'waiting'}</Text>
                {s.tasks.length > 0 && <Text color="magenta"> {bar(s.tasks)}</Text>}
              </Text>
              {doing && (
                <Text wrap="truncate">
                  {'  '}
                  <Text color="yellow">◆ </Text>
                  {doing}
                  {nextUp && <Text color="cyan">  → </Text>}
                  {nextUp ?? ''}
                </Text>
              )}
              {overlap.length > 0 && (
                <Text color="red" wrap="truncate">
                  {'  '}⚠ same files as you: {overlap.join(', ')}
                </Text>
              )}
            </Box>
          )
        })}
      </Box>
      {below}
      </Box>
    )
  })
}

export async function onSessionStart($: EngineInterface, e: HookIn<'session.start'>, next: HookNext<'session.start'>) {
  await $.command.register({
    name: 'tracker',
    description: 'Show Claude sessions in this folder and what each is doing',
  })
  await save($)
  modEvery($, 'session-tracker', BEAT_MS, () => void save($))

  const now = await $.clock.now()
  if (me?.turns && nextOf(me)) {
    modToast($, 'session-tracker', `↺ Resuming "${nameOf(me)}" · Next: ${nextOf(me)}`, { timeoutMs: 10_000 })
  }
  const others = (await read($, sessions)).filter(s => s.id !== me?.id && isAlive(s, now))
  // mod-orchestrator: the `openPaneOnStart` setting can keep the pane closed.
  if (others.length && !stepsAside('session-tracker', 'session.start') && (await config($, 'session-tracker')).openPaneOnStart !== false) {
    void $.ui.open({ id: PANE, title: 'Sessions here' })
  }
  return next(e)
}

export async function onPromptSubmit($: EngineInterface, e: HookIn<'prompt.submit'>, next: HookNext<'prompt.submit'>) {
  await save($, s => {
    s.lastPrompt = clip(e.text, 300)
    s.isBusy = true
    s.turns = (s.turns ?? 0) + 1
  })
  return next(e)
}

export async function onTurnComplete($: EngineInterface, e: HookIn<'turn.complete'>, next: HookNext<'turn.complete'>) {
  const ran = await next(e)
  if (e.agentId === undefined) {
    await save($, s => {
      s.isBusy = false
      if (e.answer) s.lastAnswer = tail(e.answer)
    })
    // mod-orchestrator: the `summaries` setting turns off the per-turn haiku summary.
    if (e.answer && (await config($, 'session-tracker')).summaries !== false) await summarize($, e.answer)
  }
  return ran
}

export async function onSessionEnd($: EngineInterface, e: HookIn<'session.end'>, next: HookNext<'session.end'>) {
  const now = await $.clock.now()
  await save($, s => {
    s.endedAt = now
    s.isBusy = false
  })
  me = undefined // a /clear continues under a new id
  return next(e)
}
