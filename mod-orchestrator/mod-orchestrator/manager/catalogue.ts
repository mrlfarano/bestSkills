import type { EngineInterface } from 'claude-code'

import { stateDir } from '../core/state'

// Mods to discover: the community catalogue awesome-claude-code-mods
// (https://github.com/karanb192/awesome-claude-code-mods, CC0). A scheduled scan there finds mod
// repositories on GitHub, runs Claude Code's own `claude plugin validate` on each, records what
// each mod can reach (files, processes, the network), and marks the ones Anthropic's plugin
// directory lists. Claude Code's own plugin list doesn't say which plugins are mods, so this is
// where Discover gets them.
//
// The full file is about 13 MB, and a mod reads at most 4 MB at a time (a fetch's body, a file),
// so it is fetched in parts of 3 MB, at most once a day, and kept, slimmed to what the menu shows
// (well under 4 MB), beside mods.json.

export const CATALOGUE_URL = 'https://raw.githubusercontent.com/karanb192/awesome-claude-code-mods/main/data/mods.json'
export const CATALOGUE_HOME = 'https://github.com/karanb192/awesome-claude-code-mods'
const DAY = 24 * 60 * 60 * 1000
const PART = 3_000_000

// One mod Discover can offer, and how to install it: by its id in Anthropic's plugin directory,
// or from the marketplace file at the root of its GitHub repository.
export type CatalogueMod = {
  id: string
  name: string
  description: string
  author: string
  repo: string
  url: string
  stars: number
  pushedAt: string
  license: string | null
  // What the validator says the mod can reach: 0 draws and remembers, 1 reads, 2 writes or
  // runs, 3 the network; the labels name each kind ("reads files", "runs processes", …).
  reach: { level: number; name: string; labels: string[] }
  validate: 'passed' | 'warnings'
  directory?: string
  marketplace?: string
}

// The kept copy's shape; a copy of another shape is fetched again.
const SHAPE = 2
type Kept = { shape: number; fetchedAt: number; generated: string; mods: CatalogueMod[] }

// The catalogue's own entry, as much of it as is read here.
type Entry = {
  id?: string
  repo?: string
  name?: string
  description?: string
  author?: string
  url?: string
  kind?: string
  archived?: boolean
  stars?: number
  pushedAt?: string
  license?: string | null
  reach?: { level?: number; name?: string; labels?: string[] }
  validate?: { status?: string }
  directory?: { plugin?: string } | null
  marketplaces?: { path?: string; name?: string; status?: string }[]
}

let kept: Kept | null = null
let loading: Promise<void> | null = null
let problem = ''

const cachePath = () => `${stateDir()}/catalogue.json`

const clip = (text: string, max: number) => (text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text)

// The kinds of access, with every call into another mod ("other: $.lemo.say") as one "other".
const labelsOf = (labels: readonly string[]) => [...labels.filter(l => !l.startsWith('other:')), ...(labels.some(l => l.startsWith('other:')) ? ['other'] : [])]

// Keeps the mods that passed the validator, aren't archived, and can be installed.
export function slim(entries: readonly Entry[]): CatalogueMod[] {
  const out: CatalogueMod[] = []
  for (const e of entries) {
    const status = e.validate?.status
    if (e.kind !== 'mod' || e.archived || (status !== 'passed' && status !== 'warnings') || !e.id || !e.repo || !e.name) continue
    const market = (e.marketplaces ?? []).find(m => m.path === '.claude-plugin/marketplace.json' && m.status !== 'failed' && m.name)
    const directory = e.directory?.plugin
    if (!directory && !market) continue
    out.push({
      id: e.id,
      name: e.name,
      description: clip((e.description ?? '').replace(/\s+/g, ' ').trim(), 400),
      author: e.author ?? e.repo.split('/')[0]!,
      repo: e.repo,
      url: e.url ?? `https://github.com/${e.repo}`,
      stars: e.stars ?? 0,
      pushedAt: e.pushedAt ?? '',
      license: e.license ?? null,
      reach: { level: e.reach?.level ?? 3, name: e.reach?.name ?? 'unknown', labels: labelsOf(e.reach?.labels ?? []) },
      validate: status,
      ...(directory ? { directory } : {}),
      ...(market ? { marketplace: market.name } : {}),
    })
  }
  return out
}

// The catalogue's text, fetched part by part. A character cut in two between parts comes out as
// two replacement characters inside a description, never in the JSON's own punctuation.
async function fetchWhole($: EngineInterface) {
  let text = ''
  let total = Infinity
  for (let from = 0; from < total; from += PART) {
    const res = await $.http.fetch(CATALOGUE_URL, { headers: { range: `bytes=${from}-${from + PART - 1}`, 'accept-encoding': 'identity' } })
    if (!res.ok) throw new Error(`the catalogue answered ${res.status}`)
    // A server that ignores the range sends it all at once.
    if (res.status !== 206) return res.text
    text += res.text
    total = Number(/\/(\d+)$/.exec(res.headers['content-range'] ?? '')?.[1] ?? from + res.text.length)
    if (from > 50 * PART) throw new Error('the catalogue is larger than expected')
  }
  return text
}

// Reads the kept copy, and the catalogue itself when the copy is missing or a day old. Drawing
// never waits on it: callers redraw when it settles.
export function loadCatalogue($: EngineInterface, force = false) {
  if (loading) return loading
  loading = (async () => {
    try {
      if (!kept && (await $.fs.exists(cachePath()))) kept = JSON.parse(await $.fs.read(cachePath())) as Kept
    } catch {
      kept = null
    }
    const now = await $.clock.now()
    if (!force && kept?.shape === SHAPE && now - kept.fetchedAt < DAY) return
    try {
      const raw = JSON.parse(await fetchWhole($)) as { generated?: string; mods?: Entry[] }
      kept = { shape: SHAPE, fetchedAt: now, generated: raw.generated ?? '', mods: slim(raw.mods ?? []) }
      problem = ''
      await $.fs.write(cachePath(), JSON.stringify(kept)).catch(() => {})
    } catch (err) {
      // An old copy still lists mods; say only that it could not be refreshed.
      problem = `${kept ? 'could not refresh it' : 'could not reach it'}: ${String(err).replace(/^Error: /, '')}`
    }
  })().finally(() => {
    loading = null
  })
  return loading
}

// The id Claude Code knows a mod by once it is installed: its directory id, or its name at the
// marketplace in its repository.
export const pluginIdOf = (m: CatalogueMod) => m.directory ?? (m.marketplace ? `${m.name}@${m.marketplace}` : '')

export const catalogue = () => kept?.mods ?? []
export const catalogueProblem = () => problem
export const isCatalogueLoading = () => !!loading
export const catalogueDate = () => (kept?.generated ? kept.generated.slice(0, 10) : '')

// The order Discover lists them in: Anthropic's directory first, then by stars, with a repository's
// other mods after every repository's best one, so one big repository doesn't fill the list.
export function ranked(mods: readonly CatalogueMod[]) {
  const seen = new Map<string, number>()
  const byStars = [...mods].sort((a, b) => b.stars - a.stars || a.name.localeCompare(b.name))
  const rank = new Map<string, number>()
  for (const m of byStars) {
    const n = seen.get(m.repo) ?? 0
    seen.set(m.repo, n + 1)
    rank.set(m.id, n)
  }
  return byStars.sort((a, b) => Number(!!b.directory) - Number(!!a.directory) || rank.get(a.id)! - rank.get(b.id)! || b.stars - a.stars)
}

// What a mod can reach, in a few words, for a list: the furthest kind of access it has.
export function reachShort(m: CatalogueMod) {
  const has = (l: string) => m.reach.labels.includes(l)
  if (m.reach.level >= 3) return 'uses the internet'
  if (m.reach.level === 2) {
    const said = [
      has('runs processes') ? 'runs programs' : '',
      has('writes files') ? 'changes files' : '',
      has('changes config') || has('sets env vars') ? 'changes settings' : '',
      has('drives Claude') || has('writes the prompt box') ? 'acts in your conversation' : '',
    ].filter(Boolean)
    return said.slice(0, 2).join(', ') || 'changes things'
  }
  if (m.reach.level === 1) return has('reads files') ? 'reads your files' : has('reads env vars') ? 'reads environment variables' : 'reads your session'
  return 'draws only'
}

export const stars = (n: number) => (n >= 1e3 ? `★ ${(n / 1e3).toFixed(n >= 1e4 ? 0 : 1)}K` : `★ ${n}`)

// What a mod can reach, in plain words.
const WORDS: Record<string, string> = {
  network: 'use the internet',
  'runs processes': 'run programs',
  'writes files': 'change your files',
  'reads files': 'read your files',
  'reads env vars': 'read your environment variables (where keys are often kept)',
  'drives Claude': 'act in your conversation',
  'reads the transcript': 'read your conversation',
  'writes the prompt box': 'type into your prompt box',
  'reads settings': 'read your settings',
  'changes config': 'change your settings',
  'sets env vars': 'set environment variables',
  'MCP servers': 'use MCP servers',
  telemetry: 'send usage records',
  'persists state': 'remember things between sessions',
  'plays audio': 'play sounds',
  draws: 'draw in Claude Code',
}
export function reachText(m: CatalogueMod) {
  const known = Object.keys(WORDS).filter(l => m.reach.labels.includes(l))
  const others = m.reach.labels.includes('other')
  const said = [...known.map(l => WORDS[l]!), ...(others ? ["use other mods' features"] : [])]
  return said.length ? `It can ${said.join(', ')}.` : 'It only draws and remembers.'
}
