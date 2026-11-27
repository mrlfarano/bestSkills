import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Grade } from '../types'
import { REVIEW_SYSTEM, rulesFor } from './rules'
import type { Level } from './rules'
import { offCommand, status as modStatus, stepsAside, store as modStore, submit as modSubmit, toast as modToast } from '../../../core/shared'
import { config, setConfig } from '../../../core/state'
import type { HookIn, HookNext } from '../../../core/mod'

const LEVELS: readonly Level[] = ['beginner', 'expert', 'off']
const MAX_TERMS = 300
const MAX_OFFERED = 6
const REWRITE_TAG = '[plain-talk]'

const status = atom({ plugin: 'mod-orchestrator', key: 'plain-talk.status' } as const, null)
const isRewriting = atom({ plugin: 'mod-orchestrator', key: 'plain-talk.isRewriting' } as const, false)
const toldTerms = atom({ plugin: 'mod-orchestrator', key: 'plain-talk.toldTerms' } as const, 0)
const grade = atom({ plugin: 'mod-orchestrator', key: 'plain-talk.grade' } as const, null)

// mod-orchestrator: the level is a setting in mods.json (/plain <level> or /mods config plain-talk level=<level>);
// the glossary stays in the store, so it carries across sessions.
async function getLevel($: EngineInterface): Promise<Level> {
  const v = (await config($, 'plain-talk')).level
  return LEVELS.includes(v as Level) ? (v as Level) : 'beginner'
}
// Keep just the term: drop any "term: definition" tail, and anything phrase-length.
const cleanTerm = (t: string): string | null => {
  const term = t.split(':')[0]!.replace(/\s+/g, ' ').trim().toLowerCase()
  return term.length > 1 && term.split(' ').length <= 3 ? term : null
}
const cleanTerms = (list: readonly unknown[]): string[] => [
  ...new Set(list.flatMap(t => (typeof t === 'string' ? (cleanTerm(t) ?? []) : []))),
]

// Words about plain-talk itself, never offered as "I know this".
const META_TERMS = new Set([
  'plain-talk', 'plain talk', 'plain', 'plain words', 'plain english', 'plain language', 'jargon', 'technical term',
  'technical terms', 'known terms', 'i know this', 'done', 'not done', 'your next step', 'next step', 'chisle',
  'beginner', 'expert', 'reader level', 'rewrite', 'review',
])
const isOfferable = (t: string) => !META_TERMS.has(t) && !t.includes('plain-talk') && t.length <= 40

// Old versions saved whole sentences; reading cleans them and writes the tidy list back.
async function getTerms($: EngineInterface): Promise<string[]> {
  const v = await modStore($, 'plain-talk').get('terms')
  if (!Array.isArray(v)) return []
  const terms = cleanTerms(v)
  if (terms.length !== v.length || terms.some((t, i) => t !== v[i])) await modStore($, 'plain-talk').set('terms', terms)
  return terms
}

// Adds terms to the glossary; answers the ones that were new.
async function addTerms($: EngineInterface, list: string[]): Promise<string[]> {
  const terms = await getTerms($)
  const added = cleanTerms(list).filter(t => !terms.includes(t))
  if (added.length) await modStore($, 'plain-talk').set('terms', [...terms, ...added].slice(-MAX_TERMS))
  return added
}

// "✓ plain" (with any style nits), or "✗ 2 problems: a; b", cut to fit one line.
const gradeText = (g: Grade): string => {
  if (g.pass) {
    const line = g.problems.length ? `✓ plain · nit: ${g.problems.join('; ')}` : '✓ plain'
    return line.length > 80 ? `${line.slice(0, 79)}…` : line
  }
  const n = g.problems.length
  const what = n ? `✗ ${n} problem${n === 1 ? '' : 's'}: ${g.problems.join('; ')}` : '✗ not plain'
  const line = what.length > 80 ? `${what.slice(0, 79)}…` : what
  return g.isFixing ? `${line} · rewriting` : line
}

type Review = { status: string; pass: boolean; problems: string[]; explained: string[] }

const parseReview = (text: string): Review | null => {
  try {
    const r = JSON.parse(text.match(/\{[\s\S]*\}/)?.[0] ?? '')
    return {
      status: String(r.status ?? '').slice(0, 100),
      pass: r.pass !== false,
      problems: Array.isArray(r.problems) ? r.problems.map(String) : [],
      explained: Array.isArray(r.explained) ? cleanTerms(r.explained).filter(isOfferable) : [],
    }
  } catch {
    return null
  }
}

// Asks a small model to grade the final message, then shows the grade, offers the
// terms it explained as "I know this" buttons, and (once) asks Claude to rewrite a
// message that broke the rules. A rewrite's own review never asks for another.
async function reviewAnswer($: EngineInterface, ask: string, answer: string, wasRewrite: boolean) {
  const level = await getLevel($)
  const known = await getTerms($)
  const knownLine = known.length ? `\nTerms the reader already knows (not jargon): ${known.join(', ')}.` : ''
  const reply = await $.model.complete({
    model: 'haiku',
    system: REVIEW_SYSTEM,
    prompt: `Reader level: ${level}.${knownLine}\n\nThe user's request for this turn (if it asks for technical terms, detail or exact wording, giving that passes):\n<user_request>\n${ask || '(none)'}\n</user_request>\n\n<final_message>\n${answer}\n</final_message>`,
  })
  const review = reply.isAnswered ? parseReview(reply.text) : null
  if (!review) {
    await update($, status, line => (line ?? '').replace(/^Working: /, 'Finished: '))
    modStatus($, 'plain-talk', '● needs you')
    return
  }
  if (review.status) await update($, status, () => review.status)

  const offered = level === 'beginner' ? [...new Set(review.explained)].filter(t => !known.includes(t)).slice(0, MAX_OFFERED) : []
  const isFixing = !review.pass && !wasRewrite && answer.trim() !== ''
  const g: Grade = { pass: review.pass, problems: review.problems, offered, isFixing }
  await update($, grade, () => g)
  modStatus($, 'plain-talk', `● needs you · ${gradeText(g)}`)

  if (isFixing) {
    try {
      await modSubmit($, 'plain-talk', {
        text: `${REWRITE_TAG} Your last message may confuse the user: ${review.problems.join('; ') || 'not plain enough'}. Rewrite it as one complete final message that fixes only that, still giving everything the user asked for. Do not run any tools.`,
      })
    } catch {
      await update($, grade, cur => cur && { ...cur, isFixing: false })
    }
  }
}

// mod-orchestrator: kept at module level, shared by the exported hooks below.
let lastAsk = ''

// mod-orchestrator: hooks with a matcher stay here; the rest are exported below and chained
// with the other mods' hooks for the same event (hooks/mods.generated.ts).
export const register: Register = on => {


  on('command.run', { command: 'plain' }, async ($, e) => {
    if (stepsAside('plain-talk', 'command.run', e)) return offCommand('plain-talk')
    const arg = e.args.trim()
    const [word = '', ...rest] = arg.split(/\s+/)
    const cmd = word.toLowerCase()
    if (cmd === 'forget') {
      await modStore($, 'plain-talk').set('terms', [])
      await update($, toldTerms, () => 0)
      return { text: 'plain-talk forgot every term you knew.' }
    }
    if (cmd === 'know') {
      const list = cleanTerms(rest.join(' ').split(','))
      if (!list.length) {
        const terms = await getTerms($)
        return { text: terms.length ? `Terms you know: ${terms.join(', ')}` : 'You have not marked any terms as known yet. Use /plain know <term>.' }
      }
      const added = await addTerms($, list)
      await update($, grade, g => g && { ...g, offered: g.offered.filter(t => !list.includes(t)) })
      return { text: added.length ? `plain-talk will treat these as known: ${added.join(', ')}` : 'plain-talk already knew those terms.' }
    }
    if (LEVELS.includes(cmd as Level) && !rest.length) {
      await setConfig($, 'plain-talk', { level: cmd })
      return { text: `plain-talk is now: ${cmd}` }
    }
    const terms = await getTerms($)
    return {
      text: `plain-talk level: ${await getLevel($)}. Terms you know: ${terms.length}.\nUse /plain beginner, /plain expert, /plain off, /plain know <term> (comma-separate several; no term lists them), or /plain forget to clear the term list.`,
    }
  })






  // Stacked over whatever else draws there (another mod's band).
  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (stepsAside('plain-talk', 'ui.render', e)) return next(e)
    const below = await next(e)
    const line = await read($, status)
    const g = await read($, grade)
    if (e.props.hasSurvey || (!line && !g) || (await getLevel($)) === 'off') return below
    const { Box, Button, Text } = $.ui.resolve(e)
    const know = async (term: string) => {
      await addTerms($, [term])
      await update($, grade, cur => cur && { ...cur, offered: cur.offered.filter(t => t !== term) })
    }
    const top = [<Text dimColor wrap="truncate-end">◆ {line ?? ''}</Text>]
    if (g) top.push(<Text color={g.pass ? 'success' : 'error'}>{gradeText(g)}</Text>)
    const rows = [
      <Box flexDirection="row" columnGap={2}>
        {top}
      </Box>,
    ]
    if (g && g.offered.length) {
      rows.push(
        <Box flexDirection="row" flexWrap="wrap" columnGap={1}>
          <Text dimColor>I know this:</Text>
          {g.offered.map(t => <Button key={`know:${t}`} label={t} dimColor onPress={() => know(t)} />)}
        </Box>,
      )
    }
    return (
      <Box flexDirection="column">
        <Box flexDirection="column">{rows}</Box>
        {below}
      </Box>
    )
  })
}

export async function onSessionStart($: EngineInterface, e: HookIn<'session.start'>, next: HookNext<'session.start'>) {
  await $.command.register({
    name: 'plain',
    description: 'plain-talk: show or set the level (beginner, expert, off), or add a known term',
    argumentHint: '[beginner|expert|off|know <term>|forget]',
  })
  return next(e)
}

export async function onPromptCompose($: EngineInterface, e: HookIn<'prompt.compose'>, next: HookNext<'prompt.compose'>) {
  const r = await next(e)
  const text = rulesFor(await getLevel($))
  return text ? { sections: [...r.sections, { id: 'plain-talk:style', text, scope: 'session' }] } : r
}

// Drop chisle's terse-style reminders while plain-talk is on.
export async function onPromptAttachment($: EngineInterface, e: HookIn<'prompt.attachment'>, next: HookNext<'prompt.attachment'>) {
  const r = await next(e)
  const isChisle = e.origin.kind === 'hook' && r.text !== null && r.text.includes('CHISLE')
  return isChisle && (await getLevel($)) !== 'off' ? { text: null } : r
}

// Tell Claude, once per session and then as it grows, which terms the user already knows.
export async function onPromptSubmit($: EngineInterface, e: HookIn<'prompt.submit'>, next: HookNext<'prompt.submit'>) {
  if ((await getLevel($)) !== 'beginner') return next(e)
  const terms = await getTerms($)
  const told = await read($, toldTerms)
  if (terms.length <= told) return next(e)
  await update($, toldTerms, () => terms.length)
  const note = `plain-talk: the user already understands these terms, so use them without re-explaining: ${terms.slice(told).join(', ')}`
  return next({ ...e, context: [...(e.context ?? []), note] })
}

export async function onTurnStart($: EngineInterface, e: HookIn<'turn.start'>, next: HookNext<'turn.start'>) {
  const isRewrite = e.text.includes(REWRITE_TAG)
  await update($, isRewriting, () => isRewrite)
  if (!isRewrite) {
    // A turn with no typed prompt (a continuation) keeps the user's last request.
    if (e.text.trim()) lastAsk = e.text
    await update($, grade, () => null)
  }
  modStatus($, 'plain-talk', undefined)
  // Show something right away; the review replaces it when the turn ends.
  const ask = lastAsk.replace(/\s+/g, ' ').trim()
  if (ask) await update($, status, () => `Working: ${ask.length > 70 ? `${ask.slice(0, 69)}…` : ask}`)
  return next(e)
}

export async function onTurnComplete($: EngineInterface, e: HookIn<'turn.complete'>, next: HookNext<'turn.complete'>) {
  const r = await next(e)
  if (e.agentId || e.reason !== 'answer' || (await getLevel($)) === 'off') return r
  const { alertAfterSeconds, sound } = await config($, 'plain-talk')
  if (e.durationMs > Number(alertAfterSeconds) * 1000) {
    modToast($, 'plain-talk', 'Claude finished and needs you')
    if (sound !== false) void $.audio.play({ asset: 'mods/plain-talk/sounds/done.aiff' }).catch(() => {})
  }
  const wasRewrite = await read($, isRewriting)
  void reviewAnswer($, lastAsk, e.answer, wasRewrite).catch(() => modStatus($, 'plain-talk', '● needs you'))
  return r
}
