import type { SessionRow, Status } from '../types'

// Claude Code's own registry entry, one per running session in ~/.claude/sessions/<pid>.json.
type Entry = {
  pid?: number
  sessionId?: string
  cwd?: string
  name?: string
  nameSource?: string
  status?: string
  waitingFor?: string
  statusUpdatedAt?: number
  updatedAt?: number
}

const STATUS: Record<string, Status> = { busy: 'working', waiting: 'waiting', idle: 'done' }
const ORDER: Record<Status, number> = { waiting: 0, working: 1, done: 2 }

export const toRow = (text: string): SessionRow | null => {
  const e: Entry = JSON.parse(text)
  if (typeof e.pid !== 'number' || !e.sessionId) return null
  const cwd = e.cwd ?? ''
  return {
    pid: e.pid,
    id: e.sessionId,
    name: e.name ?? '',
    // A /rename or auto name is a real title; a derived one is just folder + suffix.
    title: e.nameSource === 'derived' ? '' : (e.name ?? ''),
    cwd,
    project: cwd.split('/').filter(Boolean).pop() ?? cwd,
    status: STATUS[e.status ?? ''] ?? 'done',
    waitingFor: e.waitingFor ?? '',
    since: e.statusUpdatedAt ?? e.updatedAt ?? 0,
  }
}

// Lines of `<id>\t<last ai-title record>` → id → title.
export const parseTitles = (stdout: string): Map<string, string> => {
  const titles = new Map<string, string>()
  for (const line of stdout.split('\n')) {
    const [id, json] = line.split('\t')
    if (!id || !json) continue
    try {
      const title = JSON.parse(json).aiTitle
      if (typeof title === 'string' && title) titles.set(id, title)
    } catch {}
  }
  return titles
}

export const sorted = (rows: SessionRow[]): SessionRow[] =>
  [...rows].sort((a, b) => ORDER[a.status] - ORDER[b.status] || b.since - a.since)

// Single-quote a path for sh unless it is plainly safe.
const quote = (s: string) => (/^[\w@%+=:,./-]+$/.test(s) ? s : `'${s.replace(/'/g, `'\\''`)}'`)

// What to paste in a terminal to pick the session up in its own folder.
export const resumeCommand = (row: Pick<SessionRow, 'cwd' | 'id'>): string =>
  `${row.cwd ? `cd ${quote(row.cwd)} && ` : ''}claude --resume ${row.id}`

export const ago =(ms: number): string => {
  const s = Math.max(0, Math.round(ms / 1000))
  if (s < 60) return `${s}s`
  if (s < 3600) return `${Math.floor(s / 60)}m`
  if (s < 86400) return `${Math.floor(s / 3600)}h`
  return `${Math.floor(s / 86400)}d`
}
