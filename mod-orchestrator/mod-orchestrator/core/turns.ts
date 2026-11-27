import { senderOf } from './sent'

// plain-talk asks Claude to rewrite an answer that failed its review by sending a prompt that
// starts with this tag. That rewrite runs as a turn of its own; mods with `skipsRewriteTurns`
// sit it out, so Clawd does not cheer twice, session-tracker does not log a second summary and
// idea-shelf keeps the nudge from the turn being rewritten.
export const REWRITE_TAG = '[plain-talk]'

let isRewriting = false

// Called on every main-loop turn.start; a subagent's turn never changes it.
export function noteTurnStart(e: { text: string; agentId?: string }) {
  if (e.agentId === undefined) isRewriting = e.text.includes(REWRITE_TAG)
}

export function isRewriteEvent(event: string, e: unknown): boolean {
  const ev = e as { text?: unknown; agentId?: string }
  if (event === 'prompt.submit') {
    return typeof ev.text === 'string' && ev.text.startsWith(REWRITE_TAG) && senderOf(ev.text) === 'plain-talk'
  }
  if (event === 'turn.start' && typeof ev.text === 'string') {
    noteTurnStart({ text: ev.text, agentId: ev.agentId })
    return ev.agentId === undefined && isRewriting
  }
  if (event === 'turn.complete') return ev.agentId === undefined && isRewriting

  return false
}
