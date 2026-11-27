import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register, RenderSurface } from 'claude-code'

import type { SessionRow, Status } from '../types'
import { ago, parseTitles, resumeCommand, sorted, toRow } from './rows'
import { every as modEvery, offCommand, stepsAside, toast as modToast } from '../../../core/shared'
import { isSessionsRowMerged } from '../../../core/sessions-row'
import { config } from '../../../core/state'
import type { HookIn, HookNext } from '../../../core/mod'

const PANE = 'session-monitor'
const TITLE = 'Sessions'
const REPLY = 'reply-text'
export const sessions = atom({ plugin: 'mod-orchestrator', key: 'session-monitor.sessions' } as const, [])
const problem = atom({ plugin: 'mod-orchestrator', key: 'session-monitor.problem' } as const, '')
const replyTo = atom({ plugin: 'mod-orchestrator', key: 'session-monitor.replyTo' } as const, '')

export const LOOK: Record<Status, { icon: string; color: string; label: string }> = {
  working: { icon: '●', color: 'claude', label: 'working' },
  waiting: { icon: '?', color: 'warning', label: 'needs you' },
  done: { icon: '✓', color: 'success', label: 'done' },
}

const label = (row: SessionRow) => row.title || row.name || row.project

let dir = ''
let me = ''
let titles = new Map<string, string>()
let titledAt = 0

// The title /resume shows is the transcript's last ai-title record; grep it rather
// than read transcripts that can run past $.fs.read's 4 MiB cap.
async function fetchTitles($: EngineInterface, ids: string[]) {
  const now = await $.clock.now()
  if (ids.length === 0 || (now - titledAt < 15_000 && ids.every(id => titles.has(id)))) return
  titledAt = now
  const script =
    'd=$1; shift; for id; do l=$(grep -h \'"type":"ai-title"\' "$d"/*/"$id".jsonl 2>/dev/null | tail -1); printf "%s\\t%s\\n" "$id" "$l"; done'
  const projects = dir.replace(/sessions$/, 'projects')
  const run = await $.process.run(['sh', '-c', script, '_', projects, ...ids])
  titles = parseTitles(run.stdout)
  for (const id of ids) if (!titles.has(id)) titles.set(id, '') // untitled yet: don't re-grep every tick
}

// Claude Code keeps one file per running session in ~/.claude/sessions, every project included.
async function refresh($: EngineInterface) {
  const problems: string[] = []
  const rows: SessionRow[] = []
  const entries = await $.fs.list(dir).catch(err => {
    problems.push(`list ${dir}: ${err}`)
    return []
  })
  for (const entry of entries) {
    if (!entry.name.endsWith('.json')) continue
    try {
      const row = toRow(await $.fs.read(`${dir}/${entry.name}`))
      if (row) rows.push(row)
    } catch (err) {
      problems.push(`read ${entry.name}: ${err}`)
    }
  }
  // A crashed session leaves its file behind: keep only pids still running.
  const pids = rows.map(r => r.pid).join(',')
  const ps = pids
    ? await $.process.run(['ps', '-o', 'pid=', '-p', pids]).catch(err => {
        problems.push(`ps: ${err}`)
        return null
      })
    : null
  const alive = new Set(ps ? ps.stdout.split(/\s+/).filter(Boolean).map(Number) : rows.map(r => r.pid))
  const live = rows.filter(r => alive.has(r.pid))
  await fetchTitles($, live.map(r => r.id)).catch(err => problems.push(`titles: ${err}`))
  const next = sorted(live.map(r => ({ ...r, title: r.title || titles.get(r.id) || '' })))
  const text = problems.join('\n')
  if ((await read($, problem)) !== text) await update($, problem, () => text)
  const prev = await read($, sessions)
  if (JSON.stringify(prev) !== JSON.stringify(next)) {
    await update($, sessions, () => next)
    // The session being replied to ended: drop its reply field.
    const target = await read($, replyTo)
    const ended = target !== '' && !next.some(r => r.id === target)
    if (ended) await update($, replyTo, () => '')
    if (prev.length !== next.length || ended) await resize($)
  }
}

// Header line + one line per session, + the reply field while one is open.
async function paneRows($: EngineInterface) {
  const count = (await read($, sessions)).length
  return Math.max(2, count + 1) + ((await read($, replyTo)) ? 1 : 0)
}

// Grow or shrink the open pane so nothing needs scrolling.
async function resize($: EngineInterface) {
  if ((await $.ui.panes()).some(p => p.id === PANE && p.isShown)) {
    await $.ui.open({ id: PANE, title: TITLE, rows: await paneRows($) })
  }
}

export async function toggle($: EngineInterface) {
  const pane = (await $.ui.panes()).find(p => p.id === PANE)
  if (pane?.isShown) return $.ui.close({ id: PANE })
  await $.ui.open({ id: PANE, title: TITLE, rows: await paneRows($), focus: true, closeOnEscape: true })
}

// No API switches this terminal to another live session or focuses its window,
// so "jump" hands over the exact command to resume it.
async function jump($: EngineInterface, row: SessionRow, surface: RenderSurface) {
  const command = resumeCommand(row)
  const copied = await $.ui.copy({ text: command, surface })
  modToast($, 'session-monitor', copied.isCopied ? `Copied: ${command}` : `Run: ${command}`, { timeoutMs: 8_000 })
}

async function openReply($: EngineInterface, row: SessionRow) {
  const open = (await read($, replyTo)) === row.id
  await update($, replyTo, () => (open ? '' : row.id))
  await resize($)
  // Move the ring onto the field; typing still works by Tab if this is refused.
  if (!open) await $.ui.focus({ requestId: PANE, key: REPLY }).catch(() => {})
}

// Delivered through the engine's own peer messaging (what SendMessage uses):
// queued at the other session, which reads it on its next turn.
async function sendReply($: EngineInterface, text: string) {
  const id = await read($, replyTo)
  await update($, replyTo, () => '')
  await resize($)
  const line = text.trim()
  if (!id || !line) return
  const row = (await read($, sessions)).find(r => r.id === id)
  const name = row ? label(row) : id
  const sent = await $.session.send({ to: { sessionId: id }, text: line })
  modToast($, 'session-monitor', sent.isDelivered ? `Sent to ${name}.` : `Not sent to ${name}: ${sent.reason}`)
}

// mod-orchestrator: hooks with a matcher stay here; the rest are exported below and chained
// with the other mods' hooks for the same event (hooks/mods.generated.ts).
export const register: Register = on => {

  on('command.run', { command: 'monitor' }, async $ => {
    if (stepsAside('session-monitor', 'command.run')) return offCommand('session-monitor')
    await toggle($)
    return { text: 'Toggled the sessions pane.' }
  })

  // Stacked over whatever else draws there (another mod's band).
  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (stepsAside('session-monitor', 'ui.render', e)) return next(e)
    // mod-orchestrator: with session-tracker on too, core/sessions-band.tsx draws one row for both.
    if (isSessionsRowMerged()) return next(e)
    const below = await next(e)
    if (e.props.hasSurvey) return below
    const { Box, Button, Text } = $.ui.resolve(e)
    const list = await read($, sessions)
    const count = (s: Status) => list.filter(r => r.status === s).length

    return (
      <Box flexDirection="column">
        <Box>
          <Button key="sessions" label="Sessions" onPress={() => toggle($)} />
          <Text> </Text>
          {(['waiting', 'working', 'done'] as const).map(s => (
            <Text color={LOOK[s].color}>
              {LOOK[s].icon} {count(s)} {LOOK[s].label}{'  '}
            </Text>
          ))}
        </Box>
        {below}
      </Box>
    )
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const ui = $.ui.resolve(e)
    const { Box, Button, Text } = ui
    // The mobile app draws no text field: no reply there.
    const Input = 'Input' in ui ? ui.Input : undefined
    const list = await read($, sessions)
    const now = await $.clock.now()
    const trouble = await read($, problem)
    const target = await read($, replyTo)
    const replying = list.find(r => r.id === target)

    return (
      <Box flexDirection="column">
        <Text dimColor>{list.length} running · every folder</Text>
        {trouble !== '' && <Text color="error">{trouble}</Text>}
        {list.length === 0 && <Text dimColor>No sessions running.</Text>}
        {list.map(row => {
          const look = LOOK[row.status]
          const isMe = row.id === me
          return (
            // One line per session so a long list still fits the pane; the
            // buttons stay put while the text truncates.
            <Box key={`row:${row.id}`} flexDirection="row" gap={1}>
              <Box flexGrow={1} flexShrink={1}>
                <Text wrap="truncate-end">
                  <Text color={look.color}>{look.icon} </Text>
                  <Text bold>{label(row)}</Text>
                  {isMe && <Text dimColor> (this)</Text>}
                  <Text color={look.color}> {row.waitingFor || look.label}</Text>
                  <Text dimColor> {ago(now - row.since)} · {row.project}</Text>
                </Text>
              </Box>
              {Input && !isMe && row.status === 'waiting' && (
                <Button key={`reply:${row.id}`} label="reply" plain onPress={() => openReply($, row)} />
              )}
              {!isMe && (
                <Button key={`jump:${row.id}`} label="jump" plain dimColor onPress={p => jump($, row, p.surface)} />
              )}
            </Box>
          )
        })}
        {Input && replying && (
          <Input
            key={REPLY}
            label={`→ ${label(replying)}`}
            placeholder="one line, Enter sends, empty cancels"
            submitLabel="send"
            autoFocus
            onSubmit={(text: string) => sendReply($, text)}
          />
        )}
      </Box>
    )
  })
}

export async function onSessionStart($: EngineInterface, e: HookIn<'session.start'>, next: HookNext<'session.start'>) {
  dir = `${await $.env.get('HOME')}/.claude/sessions`
  me = await $.session.id()
  await $.command.register({ name: 'monitor', description: 'Show or hide the session monitor pane' })
  // mod-orchestrator: the refresh interval is the `refreshSeconds` setting.
  const seconds = Math.max(1, Number((await config($, 'session-monitor')).refreshSeconds) || 2)
  modEvery($, 'session-monitor', seconds * 1000, () => refresh($))
  await refresh($)
  return next(e)
}
