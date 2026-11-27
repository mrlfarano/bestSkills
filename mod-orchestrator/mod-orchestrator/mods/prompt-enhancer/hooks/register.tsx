import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Phase, TasteRecord } from '../types'
import { offCommand, senderOf, stepsAside, store as modStore, submit as modSubmit, toast as modToast } from '../../../core/shared'
import { config } from '../../../core/state'
import type { HookIn, HookNext } from '../../../core/mod'

const phase = atom({ plugin: 'mod-orchestrator', key: 'prompt-enhancer.phase' } as const, 'idle' as Phase)
const note = atom({ plugin: 'mod-orchestrator', key: 'prompt-enhancer.note' } as const, '')
const enhanced = atom({ plugin: 'mod-orchestrator', key: 'prompt-enhancer.enhanced' } as const, '')
const changes = atom({ plugin: 'mod-orchestrator', key: 'prompt-enhancer.changes' } as const, [] as string[])

const MARK = '<<<CHANGES>>>'
const CLIP = 300 // characters kept of each side of an edit example

const RULES = `You rewrite a developer's rough prompt for Claude Code into a clear, specific one.
- Keep the author's intent; never invent requirements they did not imply.
- Name the concrete files, commands, skills (as /skill-name) or conventions from the project context that fit.
- State the goal, scope, constraints and what "done" looks like. Short is fine; no padding.
- Where something is genuinely ambiguous, add a line asking Claude to confirm it rather than guessing.
Reply with the rewritten prompt (no preamble, no quotes, no code fence), then a line holding only ${MARK},
then 1-3 bullets of at most 8 words each saying what you added (files referenced, constraints, skill used).`

async function fail($: EngineInterface, why: string) {
  await update($, phase, () => 'error')
  await update($, note, () => why)
  modToast($, 'prompt-enhancer', why)
}

// Rewrites `draft` and puts the result in the prompt box.
async function enhance($: EngineInterface, draft: string) {
  draft = draft.trim()
  if (!draft) return fail($, 'Type a prompt first')
  await update($, phase, () => 'enhancing')
  await update($, note, () => '')
  await update($, changes, () => [])

  const taste = tasteHint(await loadTaste($))
  const ask = `${RULES}${taste ? `\n\n${taste}` : ''}\n\n<rough_prompt>\n${draft}\n</rough_prompt>`
  // Fork reuses the session's own system prompt: CLAUDE.md, skills listing, conversation so far.
  let r = await $.model.fork({ prompt: ask })
  if (!r.isAnswered && r.reason === 'nothing-to-fork') {
    r = await $.model.complete({
      model: await $.session.model(),
      system: await projectContext($),
      prompt: ask,
      maxTokens: 2048,
      timeoutMs: 60000,
    })
  }

  const reply = r.isAnswered ? splitReply(r.text) : { text: '', notes: [] }
  if (!r.isAnswered || !reply.text) {
    return fail($, `Enhance failed: ${r.isAnswered ? 'empty reply' : r.reason}`)
  }
  const filled = await $.prompt.fill({ text: reply.text, mode: 'replace' })
  if (!filled.isFilled) {
    return fail($, `Prompt box refused the text (${filled.refusal ?? 'unknown'})`)
  }
  await update($, enhanced, () => reply.text)
  await update($, changes, () => reply.notes)
  await update($, phase, () => 'ready')
}

// Splits the model's reply into the rewrite and its "what changed" bullets.
function splitReply(raw: string): { text: string; notes: string[] } {
  const at = raw.lastIndexOf(MARK)
  if (at < 0) return { text: raw.trim(), notes: [] }
  const notes = raw
    .slice(at + MARK.length)
    .split('\n')
    .map(l => l.replace(/^\s*[-*•]\s*/, '').trim())
    .filter(Boolean)
    .slice(0, 3)
    .map(l => (l.length > 80 ? `${l.slice(0, 79)}…` : l))
  return { text: raw.slice(0, at).trim(), notes }
}

// Taste is kept per project root, newest record last.
async function tasteKey($: EngineInterface) {
  return `taste:${await $.session.root()}`
}

async function loadTaste($: EngineInterface): Promise<TasteRecord[]> {
  try {
    const v = await modStore($, 'prompt-enhancer').get(await tasteKey($))
    return Array.isArray(v) ? (v as TasteRecord[]) : []
  } catch {
    return [] // no store or root: enhance without taste
  }
}

// Compares what was sent with the last rewrite and remembers the outcome.
async function recordSend($: EngineInterface, sentText: string) {
  const rewrite = await read($, enhanced)
  if (!rewrite) return
  await update($, enhanced, () => '')
  await update($, changes, () => [])
  await update($, phase, () => 'idle')

  const sent = sentText.trim()
  const edited = sent !== rewrite
  const rec: TasteRecord = { edited, delta: sent.length - rewrite.length }
  if (edited) {
    rec.rewrite = clip(rewrite)
    rec.sent = clip(sent)
  }
  const key = await tasteKey($)
  // mod-orchestrator: how many records are kept per project is the `historySize` setting.
  const keep = Math.max(1, Number((await config($, 'prompt-enhancer')).historySize) || 10)
  await modStore($, 'prompt-enhancer').set(key, [...(await loadTaste($)), rec].slice(-keep))
}

function clip(s: string) {
  return s.length > CLIP ? `${s.slice(0, CLIP - 1)}…` : s
}

// Turns the history into guidance for the next rewrite; '' when there is none.
function tasteHint(recs: TasteRecord[]): string {
  if (!recs.length) return ''
  const edits = recs.filter(r => r.edited)
  const lines = [
    `<user_taste>`,
    `Of your last ${recs.length} rewrites in this project, the user sent ${recs.length - edits.length} unchanged and edited ${edits.length}.`,
  ]
  if (edits.length) {
    const avg = Math.round(edits.reduce((n, r) => n + r.delta, 0) / edits.length)
    if (avg < -40) lines.push(`Their edits cut about ${-avg} characters on average: keep rewrites shorter.`)
    else if (avg > 40) lines.push(`Their edits add about ${avg} characters on average: be more thorough.`)
    lines.push('Recent edits (your rewrite, then what they sent); infer what they remove, keep or add:')
    for (const r of edits.slice(-3)) {
      lines.push(`<rewrite>${r.rewrite ?? ''}</rewrite>\n<sent>${r.sent ?? ''}</sent>`)
    }
  } else {
    lines.push('They like your rewrites as they are; keep the same style.')
  }
  lines.push(`</user_taste>`)
  return lines.join('\n')
}

// mod-orchestrator: hooks with a matcher stay here; the rest are exported below and chained
// with the other mods' hooks for the same event (hooks/mods.generated.ts).
export const register: Register = on => {


  on('command.run', { command: 'enhance' }, async ($, e) => {
    if (stepsAside('prompt-enhancer', 'command.run', e)) return offCommand('prompt-enhancer')
    await enhance($, e.args)
    const why = await read($, note)
    return { text: why || 'Enhanced prompt is in the prompt box: review, then press Enter to send.' }
  })

  // Stacked over whatever else draws there (another mod's band).
  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (stepsAside('prompt-enhancer', 'ui.render', e)) return next(e)
    const below = await next(e)
    if (e.props.hasSurvey) return below

    const { Box, Button, Text } = $.ui.resolve(e)
    const p = await read($, phase)
    const busy = p === 'enhancing'

    const enhanceDraft = async () => enhance($, (await $.prompt.read()).text)

    const send = async () => {
      const text = (await $.prompt.read()).text.trim()
      if (!text) return
      await $.prompt.fill({ text: '', mode: 'replace' })
      await update($, phase, () => 'idle')
      // Recorded here too: our own submit may not pass back through our prompt.submit hook.
      await recordSend($, text).catch(() => {})
      await modSubmit($, 'prompt-enhancer', { text, asUser: true })
    }

    const label =
      p === 'enhancing' ? 'Enhancing…' :
      p === 'ready' ? 'Enhanced — review, edit, then Send' :
      p === 'error' ? await read($, note) :
      'Prompt enhancer'
    const notes = p === 'ready' ? await read($, changes) : []

    const row = (
      <Box>
        <Text dimColor>{label} </Text>
        {busy ? null : <Button key="enhance" label="Enhance (e)" hotkey="e" onPress={enhanceDraft} />}
        <Text> </Text>
        {busy ? null : <Button key="send" label="Send (s)" hotkey="s" onPress={send} />}
      </Box>
    )
    // One line per note, cut to the band's width.
    const width = Math.max(10, (e.props.bodyColumns || 80) - 2)
    return (
      <Box flexDirection="column">
        {row}
        {notes.length > 0 && (
          <Box key="changes" flexDirection="column">
            {notes.map(n => (
              <Text dimColor wrap="truncate-end">{`+ ${n}`.slice(0, width)}</Text>
            ))}
          </Box>
        )}
        {below}
      </Box>
    )
  })
}

export async function onSessionStart($: EngineInterface, e: HookIn<'session.start'>, next: HookNext<'session.start'>) {
  await $.command.register({
    name: 'enhance',
    description: 'Rewrite a rough prompt into a specific one and put it in the prompt box',
  })
  return next(e)
}

// The user's own Enter, or this band's Send: learn from how the rewrite was sent.
export async function onPromptSubmit($: EngineInterface, e: HookIn<'prompt.submit'>, next: HookNext<'prompt.submit'>) {
  const o = e.origin
  // mod-orchestrator: every bundled mod's prompts come from this one plugin, so ask which mod sent it.
  const mine =
    o.kind === 'composer' || o.kind === 'bridge' || (o.kind === 'plugin' && senderOf(e.text) === 'prompt-enhancer')
  if (mine) {
    try {
      await recordSend($, e.text)
    } catch {}
  }
  return next(e)
}


// Used only before the first reply, when there is no transcript to fork.
async function projectContext($: EngineInterface): Promise<string> {
  const parts: string[] = []

  const home = await $.env.get('HOME')
  if (home) {
    try {
      parts.push(`# User instructions\n${await $.fs.read(`${home}/.claude/CLAUDE.md`)}`)
    } catch {}
  }
  for (const f of await $.fs.ancestors({ names: ['CLAUDE.md', 'AGENTS.md'] })) {
    parts.push(`# ${f.dir}/${f.name}\n${f.content}`)
  }

  const cmds = (await $.command.list()).filter(c => c.source !== 'builtin')
  if (cmds.length) {
    parts.push(`# Installed skills and commands\n${cmds.map(c => `/${c.name}: ${c.description}`).join('\n')}`)
  }

  return `Project context for the rewrite:\n\n${parts.join('\n\n')}`
}
