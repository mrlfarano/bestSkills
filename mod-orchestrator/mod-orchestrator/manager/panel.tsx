import type { EngineInterface, On } from 'claude-code'

import { setMenuUp } from '../core/gate'
import { PLUGIN } from '../core/mod'
import { inventoryOf } from '../core/inventory'
import { isOn, load, settingsOf, statePath, stateProblem } from '../core/state'
import { CATALOGUE_HOME, catalogue, catalogueDate, catalogueProblem, isCatalogueLoading, loadCatalogue, pluginIdOf, ranked, reachShort, reachText, stars } from './catalogue'
import { PANE, bundledMods, check, configure, disable, enable, install, installMod, remove, removedMods, tilde } from './commands'
import { forgetPlugins, isEnabledHere, manifestOf, plugins, type Installed } from './plugins'

// The menu /mods opens, laid out like /plugin's: tabs (Installed, Discover, Check), a search box,
// a list the ❯ pointer moves through, and a page per mod with its switch, its settings and its
// other actions. It only draws and keeps track of where the person is; every action is one the
// typed /mods commands run too (manager/commands.ts), so the menu and the commands always agree.
//
//   Mods   1 Installed   2 Discover   3 Check
//   7 of 8 mods on · settings: ~/.claude/mod-orchestrator/mods.json
//   ⌕: Search…
//     Bundled in Mod Orchestrator
//   ❯ ● assumption-tracker · 0.2.0 · on
//     ○ clawd-pet · 0.1.0 · off
//     ↓ 6 more
//   Clawd lives above your prompt: wears a different hat every session…
//   ↑↓ move · Enter open · Space on/off · 1 2 3 tabs · type to search · Esc close
//
// The keyboard stays in the search box the whole time the menu is open. A focused button would
// pass ← on to Claude Code, which then moves the conversation to the background (the agent
// queue); a search box keeps ← and → for its cursor, and the person's typing searches, as in
// /plugin. The lines are text the menu draws itself, the pointer one of them. The box sits
// between two plain buttons (the tab row above it, the keys line below), so ↑ and ↓ (and Tab and
// Shift+Tab, which the engine sends the same way) are moves of the focus toward one of them:
// the menu refuses each one, keeping the keys in the box, and moves the pointer instead.
// Everything is drawn to fit the pane's height, long lists as a window that follows the pointer.

type Tab = 'installed' | 'discover' | 'check'
// The page open over the list: a bundled mod, a plugin installed on its own, a mod from the
// community catalogue, or a bundled mod that was removed.
type Page = { kind: 'bundled' | 'installed' | 'catalogue' | 'removed'; id: string }
type Act = { kind: 'enable' | 'disable' | 'remove' | 'install' | 'install-mod' | 'check' | 'set'; target?: string; key?: string; value?: string; force?: boolean }
// What Enter (or Space) does on a line.
type Do = Act | { kind: 'open'; page: Page } | { kind: 'back' } | { kind: 'edit'; key: string } | { kind: 'copy'; text: string } | { kind: 'none' }

type View = {
  tab: Tab
  page?: Page
  query: string
  // What the last action said, and what is running now.
  note?: string
  busy?: string
  // Remove was chosen once on this page; choosing it again removes.
  isConfirming?: boolean
  // The last action stopped on a conflict; offer to go ahead anyway.
  canForce?: boolean
  // The Check tab's last report.
  report?: string
  // The setting whose new value the search box is taking.
  editing?: string
}

// One line of the menu: a heading, or a line the pointer stops on.
type Line = { key: string; text: string; detail?: string; lit?: boolean; isWarning?: boolean; help: string; do: Do; space?: Do }
type Row = { head: string; note?: string } | Line

const TABS: { id: Tab; label: string }[] = [
  { id: 'installed', label: 'Installed' },
  { id: 'discover', label: 'Discover' },
  { id: 'check', label: 'Check' },
]
const BUSY: Record<Act['kind'], string> = {
  enable: 'Checking for conflicts, then turning it on…',
  disable: 'Turning it off…',
  remove: 'Removing…',
  install: 'Installing (Claude Code checks it first)…',
  'install-mod': "Installing, then checking that it doesn't clash with your mods…",
  check: 'Checking your mods for conflicts…',
  set: 'Saving…',
}
const OPEN = { id: PANE, title: 'Mods', focus: true, closeOnEscape: true, holdToasts: true, rows: 30 } as const
// Discover lists this many community mods at most (a search finds the rest).
const MOST = 500

// Terminal rows the menu leaves for everything else: its frame, the prompt and the lines under
// it (the mods' own rows above the prompt are hidden while the menu is open).
const BELOW = 11

let view: View = { tab: 'installed', query: '' }
// The line the pointer is on, and the first row of the list's window.
let pointer = ''
let top = 0
// The lines of the last drawing, in order: what the pointer moves through.
let lines: Line[] = []
// Bumped to give the search box a new key, which empties it (or shows a setting's value).
let boxGen = 0
let others: Installed[] = []
let parked: string[] = []
let isLoading = false
let loadError = ''
// An Escape the menu answered itself is giving the pane its keys back: that open keeps the view.
let isReclaiming = false
// The rows the body really showed when its window last moved, which can be fewer than the room
// the engine names (notices and other lines above the prompt take some), and the terminal
// height that was measured at.
let seenRows = Infinity
let seenAt = 0

const twinOf = (pluginName: string) => bundledMods().find(m => m.meta.origin.plugin === pluginName)
const cut = (text: string, max: number) => (text.length > max ? `${text.slice(0, Math.max(1, max - 1))}…` : text)
// How many terminal rows a text takes at a width.
const rowsOf = (text: string, width: number) => text.split('\n').reduce((n, line) => n + Math.max(1, Math.ceil(line.length / width)), 0)
const isLine = (r: Row): r is Line => 'key' in r
const boxKey = () => (boxGen ? `search-${boxGen}` : 'search')
const words = () => view.query.toLowerCase().split(/\s+/).filter(Boolean)
const matches = (text: string) => words().every(w => text.toLowerCase().includes(w))

// What an action said, without the typed commands' hints (the menu has lines for those).
const plain = (text: string) =>
  text
    .split('\n')
    .map(line => line.split(/(?<=\.) /).filter(s => !s.includes('/mods ') && !s.includes('--force')).join(' '))
    .filter(line => line.trim())
    .join('\n')

// A check's report (manager/checks.ts reportText) split into what a beginner needs: the
// verdict, the conflicts in full, and the overlaps and notes as counts.
type Verdict = { title: string; conflicts: string[]; overlaps: number; notes: string[] }
const VERDICT = /: (no conflicts|\d+ conflicts?)\.$/

function readReport(text: string): Verdict | null {
  const [first = '', ...rest] = text.split('\n')
  if (!VERDICT.test(first)) return null
  const parts: Record<string, string[]> = {}
  let part = ''
  for (const line of rest) {
    if (/^\S.*:$/.test(line)) parts[(part = line.split(' ')[0]!.replace(':', ''))] = []
    else if (part && line.trim()) parts[part]!.push(line.replace(/^\s*- /, ''))
  }
  // What was done ("clawd-pet is on"); a bare check's title (a mod's name, "Every mod that is on") is left out.
  const done = first.replace(VERDICT, '')
  // Each mod's check adds the same explanation of what is not an overlap; it is not news here.
  const notes = [...new Set(parts.Notes ?? [])].filter(n => !n.startsWith('Rows above the prompt stack'))

  return {
    title: done.includes(' ') && !done.startsWith('Every mod') ? `${done}.` : '',
    conflicts: parts.Conflicts ?? [],
    overlaps: (parts.Overlaps ?? []).length,
    notes,
  }
}

// The lines a report or a note takes when drawn.
function saidLines(text: string): string[] {
  const v = readReport(text)
  if (!v) return plain(text).split('\n')
  return [
    ...(v.title ? [v.title] : []),
    v.conflicts.length
      ? `⚠ ${v.conflicts.length} conflict${v.conflicts.length === 1 ? '' : 's'}: these can't both work as they are.`
      : '✓ No conflicts: everything can run together.',
    ...v.conflicts.map(c => `  • ${c}`),
    ...(v.overlaps ? [`${v.overlaps} harmless overlap${v.overlaps === 1 ? '' : 's'} (two mods reacting to the same moment).`] : []),
    ...v.notes.map(n => `Note: ${n}`),
  ]
}

// The first row of a list's window of `size` rows, kept so the lines around the pointer are
// drawn (headings between them too).
function windowTop(rows: readonly Row[], size: number) {
  if (rows.length <= size) return 0
  const at = rows.findIndex(r => isLine(r) && r.key === pointer)
  let t = Math.min(Math.max(top, 0), rows.length - size)
  if (at < 0) return t
  const items = rows.flatMap((r, i) => (isLine(r) ? [i] : []))
  const near = size >= 7 ? 2 : size >= 3 ? 1 : 0
  const k = items.indexOf(at)
  // A list's first line brings its heading; the last brings the end of the list.
  const lo = k - near < 0 ? 0 : items[k - near]!
  const hi = k + near >= items.length ? rows.length - 1 : items[k + near]!
  if (lo < t) t = lo
  if (hi > t + size - 1) t = hi - size + 1

  return Math.max(0, Math.min(t, rows.length - size))
}

// Which optional parts fit in the rows left after the needed ones: `parts` holds each one's
// rows, most wanted first, and each is kept while it still fits.
function fits(left: number, parts: number[]) {
  return parts.map(n => (n <= left ? ((left -= n), true) : false))
}

function redraw($: EngineInterface) {
  $.ui.invalidate('ui.render')
}

// Gives the search box a new key (empty, or showing the value being edited) and the keys.
function freshBox($: EngineInterface) {
  boxGen++
  redraw($)
  void $.ui.focus({ requestId: PANE, key: boxKey() }).catch(() => {})
}

// Reads the plugins Claude Code has installed and can install, and the mods that were removed.
async function refresh($: EngineInterface) {
  isLoading = true
  redraw($)
  try {
    const found = await plugins($)
    others = found.installed.filter(p => !p.id.startsWith(`${PLUGIN}@`))
    loadError = ''
  } catch (err) {
    loadError = String(err)
  }
  parked = await removedMods($).catch(() => [])
  isLoading = false
  redraw($)
}

// The community catalogue of mods Discover lists: kept for a day, then read again.
function refreshCatalogue($: EngineInterface) {
  redraw($)
  void loadCatalogue($).then(() => redraw($))
}

// The pointer one line up (-1) or down (1), stopping at the ends.
function move($: EngineInterface, by: number) {
  const at = lines.findIndex(l => l.key === pointer)
  const to = lines[Math.max(0, Math.min(lines.length - 1, (at < 0 ? 0 : at) + by))]
  if (!to || to.key === pointer) return
  pointer = to.key
  if (view.isConfirming) view = { ...view, isConfirming: false, note: undefined }
  redraw($)
}

function goTab($: EngineInterface, tab: Tab) {
  view = { tab, query: '', report: view.report }
  pointer = ''
  top = 0
  freshBox($)
}

function openPage($: EngineInterface, page: Page) {
  view = { tab: view.tab, query: '', report: view.report, page }
  pointer = page.kind === 'catalogue' || page.kind === 'removed' ? 'install' : 'toggle'
  top = 0
  freshBox($)
}

function back($: EngineInterface) {
  const from = view.page
  view = { tab: view.tab, query: '', report: view.report }
  pointer = from ? `open-${from.id}` : ''
  top = 0
  freshBox($)
}

async function run($: EngineInterface, d: Do) {
  if (d.kind === 'none') return
  if (d.kind === 'open') return openPage($, d.page)
  if (d.kind === 'back') return back($)
  if (d.kind === 'copy') {
    const copied = await $.ui.copy({ text: d.text }).catch(() => ({ isCopied: false }))
    view = { ...view, note: copied.isCopied ? `Copied ${d.text}: paste it into your browser to read its code.` : `Its code: ${d.text}` }
    return redraw($)
  }
  if (d.kind === 'edit') {
    view = { ...view, editing: d.key, note: undefined }
    return freshBox($)
  }
  return act($, d)
}

// Enter in the search box: saves the value being typed, or does what the pointer's line says.
// The box empties itself on Enter, so the search is over.
async function submit($: EngineInterface, text: string) {
  const page = view.page
  if (view.editing && page) {
    const key = view.editing
    view = { ...view, editing: undefined }
    freshBox($)
    if (text.trim()) await act($, { kind: 'set', target: page.id, key, value: text.trim() })
    return
  }
  view = { ...view, query: '' }
  const line = lines.find(l => l.key === pointer) ?? lines[0]
  if (line) await run($, line.do)
  redraw($)
}

// A change in the search box: 1, 2 or 3 in an empty box switch tabs, Space in an empty box turns
// the pointer's mod on or off, and anything else searches (from a page, the list).
function typed($: EngineInterface, text: string) {
  if (view.editing) return
  const key = !view.query && text.length === 1 ? text : ''
  const tab = TABS[Number(key) - 1]
  if (tab && key !== ' ') return goTab($, tab.id)
  if (key === ' ') {
    const line = lines.find(l => l.key === pointer)
    freshBox($)
    if (line?.space) void run($, line.space)
    return
  }
  view = { tab: view.page || view.tab === 'check' ? 'installed' : view.tab, query: text, report: view.report }
  pointer = ''
  top = 0
  redraw($)
}

// Escape: leaves a setting's edit, a page or a search before it closes the menu.
async function escape($: EngineInterface) {
  const from = view.page
  if (view.editing) view = { ...view, editing: undefined }
  else if (from) {
    view = { tab: view.tab, query: '', report: view.report }
    pointer = `open-${from.id}`
    top = 0
  } else view = { ...view, query: '' }
  isReclaiming = true
  try {
    await $.ui.open(OPEN)
  } finally {
    isReclaiming = false
  }
  freshBox($)
}

async function act($: EngineInterface, a: Act) {
  if (view.busy) return
  if (a.kind === 'install-mod' && !view.isConfirming) {
    const m = catalogue().find(c => c.id === a.target)
    const warn = m ? `${reachText(m)} It runs with your permissions, and ${m.directory ? 'it' : 'Anthropic hasn\'t reviewed it: it'} was made by ${m.author}.` : ''
    view = { ...view, isConfirming: true, note: `${warn} Press Enter again to install it.`.trim(), canForce: false }
    redraw($)
    return
  }
  if (a.kind === 'remove' && !view.isConfirming) {
    view = { ...view, isConfirming: true, note: 'Press Enter again to confirm.', canForce: false }
    redraw($)
    return
  }
  view = { ...view, busy: BUSY[a.kind], note: undefined, isConfirming: false, canForce: false }
  redraw($)
  const target = a.target ?? ''
  let said = ''
  try {
    if (a.kind === 'enable') said = await enable($, target, !!a.force)
    if (a.kind === 'disable') said = await disable($, target)
    if (a.kind === 'remove') said = await remove($, target)
    if (a.kind === 'install') said = await install($, target, new Set(a.force ? ['--force'] : []))
    if (a.kind === 'install-mod') {
      const m = catalogue().find(c => c.id === target)
      said = m ? await installMod($, m, !!a.force) : 'That mod is no longer in the catalogue.'
    }
    if (a.kind === 'check') said = await check($, a.target)
    if (a.kind === 'set') {
      said = await configure($, target, [`${a.key}=${a.value}`])
      if (said.startsWith(`${target}: `)) said = `Saved: ${a.key} is now ${a.value}.`
    }
  } catch (err) {
    said = `That did not work: ${String(err)}`
  }
  // The typed commands end with a hint to add --force; here that is a line of its own.
  const canForce = /--force/.test(said) && (a.kind === 'enable' || a.kind === 'install' || a.kind === 'install-mod')
  view = { ...view, busy: undefined, canForce, ...(a.kind === 'check' && !a.target ? { report: said } : { note: said }) }
  if (canForce) pointer = 'force'
  if (a.kind === 'remove' && view.page) {
    // What was removed has no page left: back to the list.
    view = { tab: view.tab, query: '', note: said, report: view.report }
    pointer = ''
  }
  if (a.kind === 'remove' || a.kind === 'install' || a.kind === 'install-mod' || a.kind === 'enable' || a.kind === 'disable') {
    forgetPlugins()
    await refresh($)
  }
  redraw($)
}

// The /mods menu: reset on every open, drawn from mods.json and Claude Code's plugin list.
export function registerPanel(on: On) {
  on('ui.open', { id: PANE }, async ($, e, next) => {
    setMenuUp(true)
    if (!isReclaiming) {
      view = { tab: 'installed', query: '' }
      pointer = ''
      top = 0
      void refresh($)
      refreshCatalogue($)
    }
    return next(e)
  })

  on('ui.close', { id: PANE }, async ($, e, next) => {
    if (e.origin.kind !== 'person' || (!view.page && !view.query && !view.editing)) {
      setMenuUp(false)
      redraw($)
      return next(e)
    }
    await escape($)
    // Answered without next: the pane stays open.
    return { value: undefined }
  })

  // The keys stay in the search box: a move toward the row above it is ↑, toward the line below
  // it (or the engine's close mark, Tab's next stop) is ↓, and each moves the pointer instead.
  on('ui.focus', { requestId: PANE }, async ($, e, next) => {
    // The person's moves name the element; a plugin's $.ui.focus names it `key`.
    const to = e.element ?? (e as { key?: string }).key
    if (to?.startsWith('search')) return next(e)
    if (to === 'above' || to === 'below' || (!to && e.origin.kind === 'person')) {
      move($, to === 'above' ? -1 : 1)
      return { deny: 'The menu keeps the keys in its search box.' }
    }
    return next(e)
  })

  // Should the menu come out taller than the rows the pane shows, it is drawn shorter from then on.
  on('ui.scroll', { requestId: PANE }, async ($, e, next) => {
    if (e.contentRows > e.bodyRows && e.bodyRows < seenRows) {
      seenRows = e.bodyRows
      redraw($)
    }
    return next(e)
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    await load($)
    const els = $.ui.resolve(e)
    const { Box, Text, Button } = els
    const Input = 'Input' in els ? els.Input : undefined
    const mods = bundledMods()
    const onCount = mods.filter(m => isOn(m.meta.name)).length
    const width = Math.max(20, e.props.bodyColumns)
    // The engine's room for the body leaves out the rows the mods draw above the prompt (Clawd,
    // the prompt enhancer, sessions): keep the menu short enough for the whole screen, and no
    // taller than the body was last seen to be on a screen this tall.
    const screen = e.viewport?.rows ? e.viewport.rows - BELOW : Infinity
    if (e.viewport?.rows !== seenAt) {
      seenRows = Infinity
      seenAt = e.viewport?.rows ?? 0
    }
    const room = Math.max(5, Math.min(e.props.scroll.bodyRows, screen, seenRows))
    // Without the keyboard (a click or ctrl+x Tab gave it to the prompt), the arrows recall old
    // prompts instead: the last line says how to come back.
    const hasKeys = e.props.isFocused
    const warning = stateProblem()

    const dot = (lit: boolean) => <Text color={lit ? 'success' : 'inactive'}>{lit ? '●' : '○'}</Text>
    const blank = <Text> </Text>
    const helpLine = (text: string) => (
      <Text dimColor wrap="truncate-end">
        {text || ' '}
      </Text>
    )
    // The line under the search box's Down: the keys, or how to get them back.
    const below = (text: string) => (
      <Button key="below" plain onPress={() => move($, 1)}>
        {hasKeys ? <Text dimColor>{text}</Text> : <Text color="warning">To use this menu, press ctrl+x then Tab (ctrl+x then x closes it).</Text>}
      </Button>
    )
    const box = (label: string, placeholder: string, submitLabel: string, value: string) =>
      Input ? (
        <Input key={boxKey()} label={label} placeholder={placeholder} submitLabel={submitLabel} value={value} autoFocus onInput={t => typed($, t)} onSubmit={t => void submit($, t)} />
      ) : (
        <Text dimColor>Search with /mods discover &lt;words&gt;.</Text>
      )
    const statusLines = [...(view.busy ? [`⏳ ${view.busy}`] : []), ...(view.note ? saidLines(view.note) : [])]
    const statusRows = statusLines.reduce((n, l) => n + rowsOf(l, width), 0)
    const status = (
      <Box flexDirection="column">
        {statusLines.map(line =>
          line.startsWith('⏳') ? (
            <Text color="warning">{line}</Text>
          ) : line.startsWith('✓') ? (
            <Text color="success">{line}</Text>
          ) : line.startsWith('⚠') ? (
            <Text color="error" bold>
              {line}
            </Text>
          ) : /^(Note: |\d+ harmless)/.test(line) ? (
            <Text dimColor>{line}</Text>
          ) : (
            <Text>{line}</Text>
          ),
        )}
      </Box>
    )

    // One line the pointer stops on: on a terminal with no search box, a button.
    const line = (l: Line) => {
      const isAt = l.key === pointer
      const body = (
        <Text wrap="truncate-end">
          <Text color="suggestion">{isAt ? '❯ ' : '  '}</Text>
          {l.lit === undefined ? '' : dot(l.lit)}
          {l.lit === undefined ? '' : ' '}
          <Text bold={isAt} color={l.isWarning ? 'warning' : isAt ? 'suggestion' : undefined}>
            {l.text}
          </Text>
          {l.detail ? <Text dimColor>{cut(` · ${l.detail}`, Math.max(0, width - 4 - l.text.length))}</Text> : ''}
        </Text>
      )
      return Input ? body : <Button key={l.key} plain label={l.text} onPress={() => void run($, l.do)} />
    }

    // A list in `space` rows: whole when it fits, else a window that follows the pointer between
    // an "↑ n more" and a "↓ n more" line (one line for both when there is little room). Under 5
    // rows the headings are left out, so the lines either side of the pointer are always drawn.
    const list = (all: readonly Row[], space: number) => {
      lines = all.filter(isLine)
      if (!lines.some(l => l.key === pointer)) pointer = lines[0]?.key ?? ''
      if (all.length <= space) {
        top = 0
        return <Box flexDirection="column">{all.map(r => (isLine(r) ? line(r) : heading(r)))}</Box>
      }
      const isTight = space < 5
      const size = Math.max(1, space - (isTight ? 1 : 2))
      const rows = size < 5 ? lines : all
      const t = windowTop(rows, size)
      top = t
      const above = t > 0 ? `↑ ${t} more` : ''
      const under = t + size < rows.length ? `↓ ${rows.length - t - size} more` : ''
      return (
        <Box flexDirection="column">
          {!isTight && <Text dimColor>{above ? `  ${above}` : ' '}</Text>}
          {rows.slice(t, t + size).map(r => (isLine(r) ? line(r) : heading(r)))}
          <Text dimColor>{isTight ? `  ${[above, under].filter(Boolean).join(' · ')}` : under ? `  ${under}` : ' '}</Text>
        </Box>
      )
    }
    const heading = (r: { head: string; note?: string }) => (
      <Text bold wrap="truncate-end">
        {'  '}
        {r.head}
        {r.note ? <Text dimColor> · {r.note}</Text> : ''}
      </Text>
    )
    const pointed = () => lines.find(l => l.key === pointer)

    // A mod's page: the row above the box goes back, the box searches (or takes a setting's new
    // value), and the actions and settings are the lines.
    if (view.page) {
      const page = view.page
      // The row above the box: back to the list, and what the page is about.
      const crumb = (title: string) => (
        <Button key="above" plain onPress={() => back($)}>
          <Text dimColor>← Mods · </Text>
          <Text bold>{cut(title, width - 10)}</Text>
        </Button>
      )
      const backLine: Line = { key: 'back', text: '← Back to the list', help: 'Back to the list.', do: { kind: 'back' } }
      const forceLine = (label: string, d: Do): Line[] =>
        view.canForce ? [{ key: 'force', text: label, isWarning: true, help: 'Goes ahead even though the check found a conflict.', do: d }] : []
      const footer = view.editing ? 'Type the new value · Enter saves · Esc cancels' : '↑↓ move · Enter choose · type to search · Esc back'
      const pageBox = () => {
        const mod = page.kind === 'bundled' ? mods.find(m => m.meta.name === page.id) : undefined
        const editing = view.editing
        const s = editing && mod ? mod.meta.settings[editing] : undefined
        const value = editing && mod ? String(settingsOf(mod.meta.name)[editing] ?? s?.default ?? '') : ''
        return editing ? box(`New ${editing}`, `now ${value}`, 'save', '') : box('⌕', 'Search all mods…', 'choose', '')
      }

      // Lays out a page: the title lines, then `rows` in what is left.
      const layout = (title: string, about: string, extra: string, rows: Row[]) => {
        // Needed: the title row (it goes back), the box, what an action said and the keys line.
        // Then, most wanted first, as room allows while the lines keep theirs: help, the
        // description, the extra line.
        const needs = 3 + statusRows
        const want = Math.min(rows.length, 5)
        const [hasHelp, hasAbout, hasExtra] = fits(room - needs - want, [1, about ? 1 : 0, extra ? 1 : 0])
        let space = room - needs - (hasHelp ? 1 : 0) - (hasAbout && about ? 1 : 0) - (hasExtra && extra ? 1 : 0)
        const roomy = hasAbout && about ? Math.max(0, Math.min(rowsOf(about, width) - 1, space - rows.length)) : 0
        space -= roomy
        const drawn = list(rows, space)
        return (
          <Box flexDirection="column">
            {crumb(title)}
            {hasAbout && !!about && <Text wrap={roomy ? 'wrap' : 'truncate-end'}>{about}</Text>}
            {hasExtra && !!extra && (
              <Text dimColor wrap="truncate-end">
                {extra}
              </Text>
            )}
            {pageBox()}
            {drawn}
            {status}
            {hasHelp && helpLine(view.editing ? `What ${view.editing} does: ${pointed()?.help ?? ''}` : (pointed()?.help ?? ''))}
            {below(footer)}
          </Box>
        )
      }

      if (page.kind === 'bundled') {
        const mod = mods.find(m => m.meta.name === page.id)
        if (!mod) return layout(page.id, 'That mod is no longer bundled.', '', [backLine])
        const m = mod.meta
        const lit = isOn(m.name)
        const adds = await inventoryOf($, m.name)
        const settings = settingsOf(m.name)
        const names = Object.keys(m.settings)
        const addsText = [
          adds.commands.length ? `${adds.commands.map(c => `/${c}`).join(', ')}` : '',
          adds.tools.length ? 'a tool Claude can use' : '',
          adds.panes.length ? 'a side panel' : '',
        ]
          .filter(Boolean)
          .join(' · ')
        const rows: Row[] = [
          {
            key: 'toggle',
            text: lit ? 'Turn off' : 'Turn on',
            help: lit ? `Turns ${m.name} off. It stays installed; turn it back on any time.` : `Checks ${m.name} for conflicts, then turns it on.`,
            do: { kind: lit ? 'disable' : 'enable', target: m.name },
          },
          ...forceLine('Turn on anyway', { kind: 'enable', target: m.name, force: true }),
          { key: 'check-one', text: 'Check for conflicts', help: `Looks for clashes between ${m.name} and your other mods.`, do: { kind: 'check', target: m.name } },
          {
            key: 'remove',
            text: view.isConfirming ? 'Remove (press Enter again to confirm)' : 'Remove',
            isWarning: view.isConfirming,
            help: `Takes ${m.name} out. It's moved aside, so Discover can put it back.`,
            do: { kind: 'remove', target: m.name },
          },
          ...(names.length ? [{ head: 'Settings', note: 'saved as soon as you change one' }] : []),
          ...names.map((key): Line => {
            const s = m.settings[key]!
            const value = settings[key] ?? s.default
            const choices = typeof s.default === 'boolean' ? ['on', 'off'] : s.choices
            const shown = typeof value === 'boolean' ? (value ? 'on' : 'off') : String(value)
            // A setting with a few values steps to the next one; any other takes a typed value.
            const after = choices ? choices[(choices.indexOf(shown) + 1) % choices.length]! : ''
            return {
              key: `set-${key}`,
              text: `${key}: ${shown}`,
              detail: `set-${key}` === pointer ? (choices ? `Enter changes it to ${after}` : 'Enter to type a new value') : '',
              help: s.description,
              do: choices ? { kind: 'set', target: m.name, key, value: after } : { kind: 'edit', key },
            }
          }),
          backLine,
        ]
        return layout(
          `${lit ? '●' : '○'} ${m.name} · ${m.version} · ${lit ? 'on' : 'off'}`,
          m.description,
          addsText ? `Adds ${addsText}` : 'Works in the background; adds no command.',
          rows,
        )
      }

      if (page.kind === 'installed') {
        const p = others.find(x => x.id === page.id)
        if (!p) return layout(page.id, 'That plugin is no longer installed.', '', [backLine])
        const lit = isEnabledHere(p)
        const about = String((await manifestOf($, p.installPath))?.description ?? '')
        return layout(`${lit ? '●' : '○'} ${p.id} · ${p.version.slice(0, 12)} · ${lit ? 'on' : 'off'}`, about, `Its own plugin (${p.scope} scope): Claude Code manages it.`, [
          {
            key: 'toggle',
            text: lit ? 'Turn off' : 'Turn on',
            help: lit ? `Turns ${p.id} off. Takes effect after /reload-plugins.` : `Checks ${p.id} for conflicts, then turns it on.`,
            do: { kind: lit ? 'disable' : 'enable', target: p.id },
          },
          ...forceLine('Turn on anyway', { kind: 'enable', target: p.id, force: true }),
          { key: 'check-one', text: 'Check for conflicts', help: `Looks for clashes between ${p.id} and your mods.`, do: { kind: 'check', target: p.id } },
          {
            key: 'remove',
            text: view.isConfirming ? 'Uninstall (press Enter again to confirm)' : 'Uninstall',
            isWarning: view.isConfirming,
            help: `Uninstalls ${p.id} with Claude Code's own installer.`,
            do: { kind: 'remove', target: p.id },
          },
          backLine,
        ])
      }

      if (page.kind === 'removed') {
        return layout(`○ ${page.id} · removed from the bundle`, '', '', [
          { key: 'install', text: 'Put it back', help: `Puts ${page.id} back in the bundle, turned on.`, do: { kind: 'install', target: page.id } },
          backLine,
        ])
      }

      const m = catalogue().find(c => c.id === page.id)
      if (!m) return layout(page.id, isCatalogueLoading() ? 'Loading the catalogue…' : 'That mod is no longer in the catalogue.', '', [backLine])
      const twin = twinOf(m.name)
      // Once it is installed, the install line opens it where it is turned on and off.
      const have = others.find(p => p.id === pluginIdOf(m))
      const lit = !!have && isEnabledHere(have)
      return layout(
        `${lit ? '●' : '○'} ${m.name} · ${stars(m.stars)} · by ${m.author}${have ? ` · installed, ${lit ? 'on' : 'off'}` : ''}`,
        m.description,
        twin
          ? `This is ${twin.meta.name}, already bundled here: installing it too would run it twice.`
          : `${m.directory ? "In Anthropic's plugin directory" : 'Community-made'} · passed Claude Code's checker${m.validate === 'warnings' ? ' with warnings' : ''}${m.license ? ` · ${m.license}` : ''}`,
        [
          have
            ? {
                key: 'install',
                text: lit ? 'Installed and on' : 'Installed, turned off',
                detail: 'open it',
                help: `You have it. Open it to turn it ${lit ? 'off' : 'on'}, check it, or uninstall it.`,
                do: { kind: 'open', page: { kind: 'installed', id: have.id } },
              }
            : {
                key: 'install',
                text: view.isConfirming ? 'Install (press Enter again to confirm)' : twin ? 'Install anyway' : 'Install',
                isWarning: !!twin || view.isConfirming,
                help: "Installs it, checks that it doesn't clash with your mods, then turns it on.",
                do: { kind: 'install-mod', target: m.id, force: !!twin },
              },
          ...forceLine('Install anyway', { kind: 'install-mod', target: m.id, force: true }),
          { key: 'reach', text: 'What it can do', detail: reachShort(m), help: reachText(m), do: { kind: 'none' } },
          { key: 'copy', text: 'Copy the link to its code', detail: m.repo, help: `Read its code before you install it: ${m.url}`, do: { kind: 'copy', text: m.url } },
          backLine,
        ],
      )
    }

    // The tabs: the tab row and a summary, the search box, the tab's lines, then help and keys.
    const tabRow = (
      <Button key="above" plain onPress={() => goTab($, TABS[(TABS.findIndex(t => t.id === view.tab) + 1) % TABS.length]!.id)}>
        <Text bold color="suggestion">
          Mods
        </Text>
        {TABS.flatMap((t, i) => [
          '  ',
          t.id === view.tab ? (
            <Text inverse bold>
              {` ${i + 1} ${t.label} `}
            </Text>
          ) : (
            <Text>{` ${i + 1} ${t.label} `}</Text>
          ),
        ])}
      </Button>
    )
    const summary = warning ? `⚠ ${warning}` : `${onCount} of ${mods.length} mods on · settings: ${tilde(statePath())}`

    // Lays out a tab: needed are the tab row, the box, what an action said and the keys line; the
    // help line comes once the lines have their room, the summary after it (a problem with
    // mods.json always shows).
    const tabLayout = (rows: Row[], keys: string, placeholder: string, submitLabel: string) => {
      const needs = 3 + statusRows + (warning ? 1 : 0)
      const want = Math.min(rows.length, 5)
      const [hasHelp, hasSummary] = fits(room - needs - want, [1, warning ? 0 : 1])
      const space = room - needs - (hasHelp ? 1 : 0) - (hasSummary && !warning ? 1 : 0)
      const drawn = list(rows, space)
      return (
        <Box flexDirection="column">
          {tabRow}
          {(hasSummary || !!warning) && (
            <Text dimColor wrap="truncate-end">
              {summary}
            </Text>
          )}
          {box('⌕', placeholder, submitLabel, view.query)}
          {drawn}
          {status}
          {hasHelp && helpLine(pointed()?.help ?? '')}
          {below(keys)}
        </Box>
      )
    }

    if (view.tab === 'installed') {
      const bundled = mods.filter(m => matches(`${m.meta.name} ${m.meta.description}`))
      const own = others.filter(p => matches(p.id))
      const rows: Row[] = [
        ...(bundled.length ? [{ head: 'Bundled in Mod Orchestrator' }] : []),
        ...bundled.map((m): Line => {
          const lit = isOn(m.meta.name)
          return {
            key: `open-${m.meta.name}`,
            text: m.meta.name,
            lit,
            detail: `${m.meta.version} · ${lit ? 'on' : 'off'}`,
            help: m.meta.description,
            do: { kind: 'open', page: { kind: 'bundled', id: m.meta.name } },
            space: { kind: lit ? 'disable' : 'enable', target: m.meta.name },
          }
        }),
        ...(own.length || !view.query
          ? [{ head: 'Other plugins', note: isLoading && !others.length ? 'loading…' : loadError ? `could not list them: ${loadError}` : "Claude Code's own" }]
          : []),
        ...own.map((p): Line => {
          const lit = isEnabledHere(p)
          return {
            key: `open-${p.id}`,
            text: p.id,
            lit,
            detail: `${p.version.slice(0, 12)} · ${lit ? 'on' : 'off'}${p.scope === 'user' ? '' : ` · ${p.scope}`}`,
            help: 'Its own plugin, managed by Claude Code. Open it to turn it on or off.',
            do: { kind: 'open', page: { kind: 'installed', id: p.id } },
            space: { kind: lit ? 'disable' : 'enable', target: p.id },
          }
        }),
      ]
      if (!rows.some(isLine)) rows.push({ key: 'none', text: `Nothing matches "${view.query}".`, help: 'Type something else, or Esc to clear the search.', do: { kind: 'none' } })
      return tabLayout(rows, '↑↓ move · Enter open · Space on/off · 1 2 3 tabs · type to search · Esc close', 'type to search your mods', 'open')
    }

    // Discover: mods from the community catalogue (manager/catalogue.ts), the ones Anthropic's
    // plugin directory lists first, and any bundled mod that was removed.
    if (view.tab === 'discover') {
      // Mods you already have stay listed, marked installed, and open where they are turned on and off.
      const have = new Map(others.map(p => [p.id, p]))
      const pool = ranked(catalogue().filter(m => matches(`${m.name} ${m.description} ${m.author}`)))
      const official = pool.filter(m => m.directory)
      const community = pool.filter(m => !m.directory)
      const modLine = (m: (typeof pool)[number]): Line => {
        const p = have.get(pluginIdOf(m))
        const lit = !!p && isEnabledHere(p)
        return {
          key: `open-${m.id}`,
          text: m.name,
          lit,
          detail: [stars(m.stars), `by ${m.author}`, p ? `installed, ${lit ? 'on' : 'off'}` : reachShort(m), twinOf(m.name) ? 'already bundled' : ''].filter(Boolean).join(' · '),
          help: p ? `You have it${lit ? '' : ', turned off'}. ${m.description}` : m.description,
          do: { kind: 'open', page: p ? { kind: 'installed', id: p.id } : { kind: 'catalogue', id: m.id } },
        }
      }
      const back = parked.filter(name => matches(name))
      const state = isCatalogueLoading() && !catalogue().length ? 'loading…' : catalogueProblem()
      const rows: Row[] = [
        ...(back.length ? [{ head: 'Removed from the bundle' }] : []),
        ...back.map((name): Line => ({ key: `open-${name}`, text: name, lit: false, detail: 'can be put back', help: `${name} was removed; open it to put it back.`, do: { kind: 'open', page: { kind: 'removed', id: name } } })),
        ...(official.length ? [{ head: "In Anthropic's plugin directory", note: `${official.length}${words().length ? ' matching' : ''}` }] : []),
        ...official.map(modLine),
        {
          head: 'Community mods',
          note: state || `${community.length}${words().length ? ' matching' : ''} · from awesome-claude-code-mods${catalogueDate() ? `, ${catalogueDate()}` : ''}`,
        },
        ...community.slice(0, MOST).map(modLine),
      ]
      if (!rows.some(isLine)) {
        rows.push({ key: 'none', text: state ? 'No mods to show yet.' : `Nothing matches "${view.query}".`, help: `The list comes from ${CATALOGUE_HOME}.`, do: { kind: 'none' } })
      }
      return tabLayout(rows, '↑↓ move · Enter view · 1 2 3 tabs · type to search · Esc close', 'type to search mods, e.g. review', 'view')
    }

    // The Check tab: its button, then the report as lines, so the arrows walk through it.
    const report = view.report ? saidLines(view.report) : []
    return tabLayout(
      [
        { key: 'run-check', text: 'Run the check', help: 'Looks for two mods using one command, key or panel, a mod installed twice, or instructions that clash.', do: { kind: 'check' } },
        ...report.map((text, i): Line => ({ key: `report-${i}`, text, isWarning: text.startsWith('⚠'), help: '', do: { kind: 'none' } })),
      ],
      '↑↓ move · Enter run · 1 2 3 tabs · type to search your mods · Esc close',
      'type to search your mods',
      'run',
    )
  })
}
