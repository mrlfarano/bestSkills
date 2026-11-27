import type { ModMeta } from '../../core/mod'

export const meta: ModMeta = {
  name: 'clawd-pet',
  version: '0.1.0',
  description:
    "Clawd lives above your prompt: wears a different hat every session, walks while Claude works, cheers when it's done, naps when you're away",
  origin: { plugin: 'clawd-pet', marketplace: 'claude-mods', source: 'claude-mods/clawd-pet' },
  settings: {
    hat: { default: 'random', description: 'A hat name to always wear (/clawd hats lists them), or random for a new one each session.' },
    shades: { default: false, description: 'Clawd wears sunglasses.' },
    hidden: { default: false, description: 'Hide Clawd (/clawd hide, /clawd show).' },
  },
  skipsRewriteTurns: true,
  changes: [
    'Hat, shades and hidden are settings in mods.json instead of saved data; /clawd changes them there.',
    'Does not react to plain-talk\'s automatic rewrite turns.',
  ],
}
