import type { EngineInterface } from 'claude-code'

import { PLUGIN, type BundledMod } from '../core/mod'
import { mergedText } from '../core/prompt'
import { inventoryOf } from '../core/inventory'
import { isOn } from '../core/state'
import { inspect, isEnabledHere, type Installed } from './plugins'

// What /mods check reports, and what /mods enable refuses on (without --force):
//   conflicts  two things cannot both work: a duplicate command, tool, pane or hotkey, the same
//              mod installed twice, or instructions that contradict each other;
//   overlaps   two mods hook the same moment; both run, listed so a surprise is explainable;
//   notes      what the check could not look at.

export type Report = { conflicts: string[]; overlaps: string[]; notes: string[] }

const empty = (): Report => ({ conflicts: [], overlaps: [], notes: [] })


// Checks one bundled mod against the other turned-on mods and the commands Claude Code lists.
export async function checkBundled($: EngineInterface, mods: readonly BundledMod[], name: string, external: Installed[]) {
  const report = empty()
  const mod = mods.find(m => m.meta.name === name)!
  const mine = await inventoryOf($, name)
  const others = mods.filter(m => m.meta.name !== name && isOn(m.meta.name))

  for (const other of others) {
    const theirs = await inventoryOf($, other.meta.name)
    const both = (a: readonly string[], b: readonly string[]) => a.filter(x => b.includes(x))
    for (const c of both(mine.commands, theirs.commands)) report.conflicts.push(`/${c} is answered by both ${name} and ${other.meta.name}.`)
    for (const t of both(mine.tools, theirs.tools)) report.conflicts.push(`The tool ${t} is registered by both ${name} and ${other.meta.name}.`)
    for (const p of both(mine.panes, theirs.panes)) report.conflicts.push(`The pane "${p}" is drawn by both ${name} and ${other.meta.name}.`)
    for (const k of both(mod.meta.bandHotkeys ?? [], other.meta.bandHotkeys ?? [])) {
      report.conflicts.push(`The key "${k}" above the prompt is bound by both ${name} and ${other.meta.name}.`)
    }
    // Rows above the prompt stack and hooks on the same moment run one after another by design;
    // what is worth knowing is two mods acting on the same dialog, tool or pane.
    const shared = [
      ...new Set(
        mine.events
          .filter(a => a.on !== undefined && a.on !== 'AbovePrompt' && theirs.events.some(b => b.event === a.event && b.on === a.on && b.id === a.id))
          .map(a => `${a.event} (${String(a.on)})`),
      ),
    ]
    if (shared.length) report.overlaps.push(`${name} and ${other.meta.name} both hook ${shared.join(', ')}.`)
  }
  report.notes.push("Rows above the prompt stack, and hooks on the same moment (a turn, a prompt, a tool call), other plugins' too, run one after another: not listed as overlaps.")

  // Commands of other plugins and built-ins.
  const listed = await $.command.list().catch(() => [])
  for (const c of mine.commands) {
    const clash = listed.find(l => l.name === c && l.plugin !== PLUGIN)
    if (clash) report.conflicts.push(`/${c} is also a command of ${clash.plugin ?? clash.source}.`)
  }

  // The same mod installed again as its own plugin.
  for (const p of external.filter(isEnabledHere)) {
    if (p.id.split('@')[0] === mod.meta.origin.plugin) {
      report.conflicts.push(`${p.id} is ${name} installed again as its own plugin: everything it does would happen twice. Disable it with /mods disable ${p.id}.`)
    }
  }

  return report
}

// Checks a plugin installed outside the bundle against the bundled mods.
export async function checkPlugin($: EngineInterface, mods: readonly BundledMod[], p: Installed) {
  const report = empty()
  const pluginName = p.id.split('@')[0]!
  const twin = mods.find(m => m.meta.origin.plugin === pluginName)
  if (twin && isOn(twin.meta.name)) {
    report.conflicts.push(`${p.id} is ${twin.meta.name}, which is already bundled and on: everything it does would happen twice.`)
  }
  const found = await inspect($, p.installPath)
  const ours = []
  for (const m of mods.filter(m => isOn(m.meta.name))) ours.push({ name: m.meta.name, ...(await inventoryOf($, m.meta.name)) })
  for (const c of [...found.commands, ...found.skills]) {
    const owner = ours.find(o => o.commands.includes(c))
    if (owner) report.conflicts.push(`/${c} from ${p.id} has the same name as ${owner.name}'s command.`)
  }
  // Its classic hooks (SessionStart, Stop, …) run beside the mods' hooks on the same moment, one
  // after another, so they are not overlaps either.
  if (found.hasModule) report.notes.push(`${p.id} has a hooks module: what it hooks shows once it is loaded (claude plugin validate ${p.installPath}).`)

  return report
}

// Instructions: the turned-on mods' (plus `extra`, a mod about to be turned on) and the person's
// CLAUDE.md files, read by a model for contradictions. Already-agreed resolutions are passed along.
export async function checkInstructions($: EngineInterface, mods: readonly BundledMod[], focus?: string): Promise<Report> {
  const report = empty()
  const on = mods.map(m => m.meta.name).filter(n => isOn(n) || n === focus)
  const sources: { name: string; text: string }[] = []
  for (const mod of mods.filter(m => on.includes(m.meta.name))) {
    const text = mod.meta.instructions?.() ?? ''
    if (text.trim()) sources.push({ name: mod.meta.name, text })
  }
  const home = await $.env.get('HOME')
  const cwd = await $.session.cwd()
  for (const [name, path] of [
    ['your ~/.claude/CLAUDE.md', `${home}/.claude/CLAUDE.md`],
    ['this project\'s CLAUDE.md', `${cwd}/CLAUDE.md`],
    ['this project\'s .claude/CLAUDE.md', `${cwd}/.claude/CLAUDE.md`],
  ] as const) {
    if (await $.fs.exists(path)) sources.push({ name, text: await $.fs.read(path) })
  }
  if (sources.length < 2) return report

  const agreed = mergedText([], on)
  const reply = await $.model.complete({
    model: 'sonnet',
    system: CHECK_SYSTEM,
    prompt: [
      focus ? `Report only contradictions that involve ${focus}.` : 'Report contradictions between any two sources.',
      `<agreed_resolutions>\n${agreed}\n</agreed_resolutions>`,
      ...sources.map(s => `<source name="${s.name}">\n${s.text.slice(0, 12_000)}\n</source>`),
    ].join('\n\n'),
    maxTokens: 1500,
    timeoutMs: 90_000,
  })
  if (!reply.isAnswered) {
    report.notes.push(`The instructions check did not run (${reply.reason}).`)
    return report
  }
  try {
    const found = JSON.parse(reply.text.match(/\{[\s\S]*\}/)?.[0] ?? '{}') as {
      conflicts?: { between?: string[]; what?: string; fix?: string; severity?: string }[]
    }
    for (const c of found.conflicts ?? []) {
      const line = `${(c.between ?? []).join(' vs ')}: ${c.what ?? ''}${c.fix ? ` Suggested: ${c.fix}` : ''}`
      if (c.severity === 'contradiction') report.conflicts.push(`Instructions — ${line}`)
      else report.overlaps.push(`Instructions (tension, both can be followed) — ${line}`)
    }
  } catch {
    report.notes.push('The instructions check answered in a shape that could not be read.')
  }

  return report
}

const CHECK_SYSTEM = `You check instructions that several Claude Code add-ons ("mods") and the user's CLAUDE.md files put in Claude's system prompt, looking for contradictions. Reply with JSON only, no prose, no code fence:
{"conflicts": [{"between": [string, string], "what": string, "fix": string, "severity": "contradiction" | "tension"}]}

- between: the two source names exactly as given.
- what: one plain sentence naming the two instructions that clash.
- fix: one plain sentence proposing how to resolve it.
- severity "contradiction": following one instruction means breaking the other. "tension": both can be followed, but they pull in different directions.
- Do not report style differences, overlaps where both can be followed without trouble, or anything the agreed resolutions already settle.
- An empty list is the usual, correct answer: {"conflicts": []}`

export const merge = (...reports: Report[]): Report => ({
  conflicts: reports.flatMap(r => r.conflicts),
  overlaps: reports.flatMap(r => r.overlaps),
  // Each mod's check adds the same note; it is said once.
  notes: [...new Set(reports.flatMap(r => r.notes))],
})

export function reportText(title: string, r: Report) {
  const part = (label: string, lines: string[]) => (lines.length ? [`${label}:`, ...lines.map(l => `  - ${l}`)] : [])
  const verdict = r.conflicts.length
    ? `${r.conflicts.length} conflict${r.conflicts.length === 1 ? '' : 's'}`
    : 'no conflicts'

  return [
    `${title}: ${verdict}.`,
    ...part('Conflicts', r.conflicts),
    ...part('Overlaps (both run; fine unless you see something odd)', r.overlaps),
    ...part('Notes', r.notes),
  ].join('\n')
}

