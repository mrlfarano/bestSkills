import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Assumption, Rule, Verdict } from '../types'
import { offCommand, offTool, stepsAside, store as modStore, submit as modSubmit } from '../../../core/shared'
import type { HookIn, HookNext } from '../../../core/mod'

const PLUGIN = 'assumption-tracker'
// mod-orchestrator: bundled, the tool is the orchestrator's, so the model sees it under that name.
const TOOL_ID = 'mcp__mod-orchestrator__log_assumption'
const PANE = 'assumptions'
const TOOL = 'log_assumption'
const TAG = '[assumption-tracker]'

const items = atom({ plugin: 'mod-orchestrator', key: 'assumption-tracker.items' } as const, [])
const isBusy = atom({ plugin: 'mod-orchestrator', key: 'assumption-tracker.isBusy' } as const, false)
// Ids never repeat, even after "Clear reviewed" empties the list.
const lastId = atom({ plugin: 'mod-orchestrator', key: 'assumption-tracker.lastId' } as const, 0)
// This project's rules: kept in $.store, mirrored here so the panel redraws when they change.
const rules = atom({ plugin: 'mod-orchestrator', key: 'assumption-tracker.rules' } as const, [])
// The working directory the rules are keyed by, as session start and directory changes report it.
const cwd = atom({ plugin: 'mod-orchestrator', key: 'assumption-tracker.cwd' } as const, '')

export const GUIDANCE = `# Assumption tracker
While you work, every time you make an assumption the user did not state — a requirement, a default value, a library or tool choice, a file location, a data shape, how to read ambiguous wording — call \`${TOOL_ID}\` with it in one short sentence, then keep working. Do not stop to ask, unless the user's message asks you to confirm something first. Log each assumption once, when you make it. Skip ones the user or the codebase already settled.
The user reviews them in a side panel. Their verdicts reach you as messages starting with ${TAG}. When one is marked wrong, fix the work that depended on it right away, following the correction if one is given.`

export const feedbackText = (list: readonly Assumption[]) => {
  const due = list.filter(a => a.verdict !== 'open' && !a.isSent)
  if (!due.length) return null
  const lines = due.map(a =>
    a.verdict === 'right'
      ? `- #${a.id} "${a.text}": correct.`
      : `- #${a.id} "${a.text}": WRONG.${a.note ? ` The user says: ${a.note}` : ' Rethink it, or ask the user what they want.'}`,
  )

  return `${TAG} The user reviewed your assumptions:\n${lines.join('\n')}\nAdjust your work to match. Do not log these again.`
}

export const hasUnsentWrong = (list: readonly Assumption[]) =>
  list.some(a => a.verdict === 'wrong' && !a.isSent)

// A wrong assumption with a correction becomes a rule; the same assumption corrected again updates it.
// No correction, no rule: a bare "wrong" says what not to do, not what to do.
export const withRule = (list: readonly Rule[], assumption: string, correction?: string): Rule[] => {
  const fix = correction?.trim()
  if (!fix) return [...list]
  if (list.some(r => r.assumption === assumption))
    return list.map(r => (r.assumption === assumption ? { ...r, correction: fix } : r))

  return [...list, { id: Math.max(0, ...list.map(r => r.id)) + 1, assumption, correction: fix }]
}

export const rulesText = (list: readonly Rule[]) =>
  list.length
    ? `# Project rules learned from corrected assumptions
In earlier work on this project the user corrected these assumptions. Follow each rule, and do not make the original assumption again.
${list.map(r => `- ${r.correction} (not: "${r.assumption}")`).join('\n')}`
    : null

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`

export const statsText = (list: readonly Assumption[], ruleList: readonly Rule[]) =>
  `${plural(list.length, 'assumption')} · ${list.filter(a => a.verdict === 'wrong').length} wrong · ${plural(ruleList.length, 'rule')}`

async function rulesKey($: EngineInterface) {
  return `rules:${(await read($, cwd)) || (await $.session.cwd())}`
}

async function storedRules($: EngineInterface, key: string) {
  const v = await modStore($, 'assumption-tracker').get(key)
  return Array.isArray(v) ? (v as Rule[]) : []
}

async function loadRules($: EngineInterface) {
  const list = await storedRules($, await rulesKey($))
  await update($, rules, () => list)
}

async function changeRules($: EngineInterface, fn: (list: readonly Rule[]) => Rule[]) {
  const key = await rulesKey($)
  const list = fn(await storedRules($, key))
  await (list.length ? modStore($, 'assumption-tracker').set(key, list) : modStore($, 'assumption-tracker').delete(key))
  await update($, rules, () => list)
}

// Marks every reviewed verdict sent and hands back the message telling Claude about them.
async function takeFeedback($: EngineInterface) {
  let text = null as string | null
  await update($, items, list => {
    text = feedbackText(list)
    return text ? list.map(a => (a.verdict === 'open' ? a : { ...a, isSent: true })) : list
  })

  return text
}

async function judge($: EngineInterface, id: number, verdict: Verdict, note?: string) {
  let guess = ''
  await update($, items, list =>
    list.map(a => (a.id === id ? ((guess = a.text), { ...a, verdict, note, isSent: false }) : a)),
  )
  // A correction becomes a project rule; marking the assumption right after all drops it.
  if (guess && verdict === 'wrong' && note?.trim()) await changeRules($, l => withRule(l, guess, note))
  if (guess && verdict === 'right') await changeRules($, l => l.filter(r => r.assumption !== guess))
  // Mid-turn, a tool result or the Stop hook carries it; idle, a wrong verdict starts a turn.
  if (verdict !== 'wrong' || (await read($, isBusy))) return
  const text = await takeFeedback($)
  if (text) await modSubmit($, 'assumption-tracker', { text })
}

function openPane($: EngineInterface) {
  return $.ui.open({ id: PANE, title: 'Assumptions', focus: true, closeOnEscape: true, columns: 56 })
}

const MARK: Record<Verdict, string> = { open: '?', right: '✓', wrong: '✗' }
const COLOR = { open: 'yellow', right: 'green', wrong: 'red' } as const

// mod-orchestrator: hooks with a matcher stay here; the rest are exported below and chained
// with the other mods' hooks for the same event (hooks/mods.generated.ts).
export const register: Register = on => {



  on('tool.call', { tool: TOOL_ID }, async ($, e) => {
    if (stepsAside('assumption-tracker', 'tool.call', e)) return offTool('assumption-tracker')
    // A plugin tool's input arrives flattened onto the event, untyped.
    const input = e as unknown as { assumption?: unknown; context?: unknown }
    const text = String(input.assumption ?? '').trim()
    if (!text) return { deny: 'assumption is required' }
    const context = typeof input.context === 'string' && input.context.trim() ? input.context.trim() : undefined
    let id = 0
    await update($, lastId, n => (id = n + 1))
    await update($, items, list => [...list, { id, text, context, verdict: 'open' as const, isSent: false }])

    return { result: `Logged as assumption #${id}. Keep working; the user may correct it.` }
  })





  on('command.run', { command: 'assumptions' }, async $ => {
    if (stepsAside('assumption-tracker', 'command.run')) return offCommand('assumption-tracker')
    await openPane($)
    return {}
  })

  // The small collapsed view: one line above the prompt; a click expands the panel.
  // Stacked over whatever else draws there (another mod's band).
  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (stepsAside('assumption-tracker', 'ui.render', e)) return next(e)
    const below = await next(e)
    const list = await read($, items)
    const ruleCount = (await read($, rules)).length
    // A new session has no assumptions yet but may have project rules; keep the band (and its 0 key) for those.
    if (e.props.hasSurvey || (!list.length && !ruleCount)) return below
    const { Box, Button } = $.ui.resolve(e)
    const open = list.filter(a => a.verdict === 'open').length
    const label = !list.length
      ? `◆ ${plural(ruleCount, 'project rule')} · press 0 to open`
      : open
        ? `◆ ${open} assumption${open === 1 ? '' : 's'} to review (${list.length} total) · press 0 to open`
        : `◆ All ${list.length} assumptions reviewed · press 0 to open`

    // Clicks only reach the band in fullscreen; a bare digit in an empty prompt works everywhere.
    return (
      <Box flexDirection="column">
        <Button key="open-assumptions" plain hotkey="0" label={label} onPress={() => void openPane($)} />
        {below}
      </Box>
    )
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const els = $.ui.resolve(e)
    const { Box, Text, Button } = els
    const Input = 'Input' in els ? els.Input : undefined
    const list = await read($, items)
    const ruleList = await read($, rules)
    if (!list.length && !ruleList.length)
      return <Text dimColor>No assumptions yet. They show up here as Claude makes them.</Text>
    // y / n answer the newest unreviewed assumption, so a run of them goes key by key.
    const next = [...list].reverse().find(a => a.verdict === 'open')

    return (
      <Box flexDirection="column" gap={1}>
        <Text bold>{statsText(list, ruleList)}</Text>
        {/* Rules sit at the top: a long assumption list would push them past the pane's height. */}
        {ruleList.length > 0 && (
          <Box flexDirection="column">
            <Text bold>Project rules (from corrections, sent every session)</Text>
            {ruleList.map(r => (
              <Box key={`rule${r.id}`} flexDirection="row" gap={2}>
                <Text>
                  {r.correction} <Text dimColor>(not: {r.assumption})</Text>
                </Text>
                <Button
                  key={`delete-rule-${r.id}`}
                  dimColor
                  label="✗ Delete"
                  onPress={() => void changeRules($, l => l.filter(x => x.id !== r.id))}
                />
              </Box>
            ))}
          </Box>
        )}
        <Text dimColor>y right · n wrong (newest unreviewed) · Tab to move · Esc to close</Text>
        {[...list].reverse().map(a => (
          <Box key={`a${a.id}`} flexDirection="column">
            <Text bold color={COLOR[a.verdict]}>
              {MARK[a.verdict]} #{a.id} {a.text}
            </Text>
            {a.context && <Text dimColor>{a.context}</Text>}
            {a.note && <Text>→ {a.note}</Text>}
            <Box flexDirection="row" gap={2}>
              <Button
                key={`right-${a.id}`}
                label="✓ Right"
                hotkey={a === next ? 'y' : undefined}
                variant={a.verdict === 'right' ? 'primary' : undefined}
                onPress={() => void judge($, a.id, 'right')}
              />
              <Button
                key={`wrong-${a.id}`}
                label="✗ Wrong"
                hotkey={a === next ? 'n' : undefined}
                variant={a.verdict === 'wrong' ? 'primary' : undefined}
                onPress={() => void judge($, a.id, 'wrong', a.note)}
              />
              {a.verdict !== 'open' && <Text dimColor>{a.isSent ? 'sent to Claude' : 'not sent yet'}</Text>}
            </Box>
            {Input && a.verdict !== 'right' && (
              <Input
                key={`fix-${a.id}`}
                placeholder="What should it be instead?"
                value={a.note ?? ''}
                submitLabel="send"
                onSubmit={t => void (t.trim() && judge($, a.id, 'wrong', t.trim()))}
              />
            )}
          </Box>
        ))}
        {list.length > 0 && (
          <Button
            key="clear"
            dimColor
            label="Clear reviewed"
            onPress={() => void update($, items, l => l.filter(a => a.verdict === 'open' || !a.isSent))}
          />
        )}
      </Box>
    )
  })
}

export async function onSessionStart($: EngineInterface, e: HookIn<'session.start'>, next: HookNext<'session.start'>) {
  await $.tool.register({
    name: TOOL,
    description:
      'Record an assumption you just made while working, so the user can confirm or correct it from a side panel. Returns at once; keep working.',
    inputSchema: {
      type: 'object',
      properties: {
        assumption: { type: 'string', description: 'The assumption, one short sentence.' },
        context: { type: 'string', description: 'Optional: what you are building that depends on it.' },
      },
      required: ['assumption'],
    },
    isDeferred: false,
  })
  await $.command.register({
    name: 'assumptions',
    description: 'assumption-tracker: open the panel of assumptions Claude made',
    immediate: true,
  })
  await update($, cwd, () => e.cwd)
  await loadRules($)

  return next(e)
}

export async function onClassicCwdChanged($: EngineInterface, e: HookIn<'classic.CwdChanged'>, next: HookNext<'classic.CwdChanged'>) {
  const r = await next(e)
  await update($, cwd, () => e.new_cwd)
  await loadRules($)
  return r
}

export async function onPromptCompose($: EngineInterface, e: HookIn<'prompt.compose'>, next: HookNext<'prompt.compose'>) {
  const out = await next(e)
  const learned = rulesText(await storedRules($, await rulesKey($)))

  return {
    sections: [
      ...out.sections,
      { id: `${PLUGIN}:guidance`, text: GUIDANCE, scope: 'session' },
      ...(learned ? [{ id: `${PLUGIN}:rules`, text: learned, scope: 'session' as const }] : []),
    ],
  }
}

// Verdicts given mid-turn ride along with the next tool result Claude reads.
export async function onToolCall($: EngineInterface, e: HookIn<'tool.call'>, next: HookNext<'tool.call'>) {
  const r = await next(e)
  if (r.deny !== undefined) return r
  const text = await takeFeedback($)

  return text ? { ...r, context: [...(r.context ?? []), text] } : r
}

// A verdict given while Claude wrote its last message: keep the turn going to act on it.
export async function onClassicStop($: EngineInterface, e: HookIn<'classic.Stop'>, next: HookNext<'classic.Stop'>) {
  const r = await next(e)
  if (r.block || !hasUnsentWrong(await read($, items))) return r
  const text = await takeFeedback($)

  return text ? { ...r, block: text } : r
}

export async function onTurnStart($: EngineInterface, e: HookIn<'turn.start'>, next: HookNext<'turn.start'>) {
  await update($, isBusy, () => true)
  return next(e)
}

export async function onTurnComplete($: EngineInterface, e: HookIn<'turn.complete'>, next: HookNext<'turn.complete'>) {
  const r = await next(e)
  if (!e.agentId) await update($, isBusy, () => false)
  return r
}
