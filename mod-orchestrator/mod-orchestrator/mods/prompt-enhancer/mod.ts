import type { ModMeta } from '../../core/mod'

export const meta: ModMeta = {
  name: 'prompt-enhancer',
  version: '0.2.0',
  description:
    "Rewrites a vague draft into a specific prompt using the project's CLAUDE.md and installed skills; Send submits it.",
  origin: { plugin: 'prompt-enhancer', marketplace: 'claude-mods', source: 'claude-mods/prompt-enhancer' },
  settings: {
    historySize: { default: 10, description: 'How many of your sent rewrites it remembers per project to learn your taste.' },
  },
  bandHotkeys: ['e', 's'],
  changes: [
    'Tells its own Send apart from prompts the other bundled mods send.',
    'The number of remembered rewrites is the historySize setting (was fixed at 10).',
  ],
}
