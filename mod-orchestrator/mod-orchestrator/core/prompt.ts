// The bundled mods each add instructions to Claude's system prompt. Rather than stack them as
// separate sections, the orchestrator folds them into one: a short part saying how the mods fit
// together, then each mod's own instructions under its name.

export type Section = { id: string; text: string; scope: 'shared' | 'session' }

export const MERGED_ID = 'mod-orchestrator:mods'

// Rules for where two mods' instructions meet, each kept only while every mod it names is on.
const MEETING_POINTS: { mods: readonly string[]; text: string }[] = [
  {
    mods: ['assumption-tracker'],
    text:
      'Unclear points: if the user\'s message asks you to confirm something before going on, ask about that point. ' +
      'Otherwise do not stop to ask: make the call, log it with log_assumption, and keep going.',
  },
  {
    mods: ['assumption-tracker', 'design-direction'],
    text:
      'Design directions are the exception: when you would pick a visual direction the user has not settled ' +
      '(style, layout, palette, type, mood), ask with AskUserQuestion and SVG previews instead of logging it.',
  },
  {
    mods: ['assumption-tracker', 'idea-shelf'],
    text:
      'A side idea outside the current task goes to shelve_idea; a choice you made inside the task goes to ' +
      'log_assumption. Never record one thing with both.',
  },
  {
    mods: ['plain-talk', 'assumption-tracker'],
    text:
      'Assumptions you logged are already in the user\'s panel: mention one in your final message only when it ' +
      'changes what the user should do.',
  },
  {
    mods: ['plain-talk', 'idea-shelf'],
    text:
      'Ideas you shelved are already on the user\'s shelf: mention one in your final message only when it changes ' +
      'what the user should do.',
  },
  {
    mods: ['plain-talk'],
    text:
      'Messages that start with [plain-talk] or [assumption-tracker] are sent by these mods for the user; a ' +
      '[plain-talk] one asks only for a rewrite of your last message.',
  },
]

// One level down, so each mod's "# Title" reads as a part of the merged section.
const demote = (text: string) => text.replace(/^(#{1,5}) /gm, '#$1 ')

export function mergedText(parts: readonly { mod: string; text: string }[], on: readonly string[]) {
  const meeting = MEETING_POINTS.filter(p => p.mods.every(m => on.includes(m))).map(p => `- ${p.text}`)
  const intro = [
    '# Mods (mod-orchestrator)',
    'Several mods are on together. Follow each one\'s instructions below.',
    ...(meeting.length ? ['', 'Where they meet:', ...meeting] : []),
  ].join('\n')

  return [intro, ...parts.map(p => demote(p.text))].join('\n\n')
}

// Replaces the bundled mods' sections with the merged one, at the place the first of them stood.
export function mergeSections(sections: readonly Section[], mods: readonly string[], on: readonly string[]): Section[] {
  const modOf = (s: Section) => mods.find(m => s.id.startsWith(`${m}:`))
  const at = sections.findIndex(s => modOf(s) !== undefined)
  if (at < 0) return [...sections]
  const parts = sections.flatMap(s => {
    const mod = modOf(s)
    return mod ? [{ mod, text: s.text }] : []
  })
  const merged: Section = { id: MERGED_ID, text: mergedText(parts, on), scope: 'session' }
  const rest = sections.filter(s => modOf(s) === undefined)

  return [...rest.slice(0, at), merged, ...rest.slice(at)]
}
