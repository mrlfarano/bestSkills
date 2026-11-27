import type { ModMeta } from '../../core/mod'
import { settingsOf } from '../../core/state'
import { rulesFor, type Level } from './hooks/rules'

export const meta: ModMeta = {
  name: 'plain-talk',
  version: '0.3.0',
  description:
    'Plain, complete, self-contained answers from Claude, with a session status line and an alert when a session needs you.',
  origin: { plugin: 'plain-talk', marketplace: 'claude-mods', source: 'claude-mods/basic-claude' },
  settings: {
    level: {
      default: 'beginner',
      choices: ['beginner', 'expert', 'off'],
      description: 'beginner explains every technical term; expert allows normal technical terms; off drops plain-talk\'s rules and review.',
    },
    alertAfterSeconds: { default: 30, description: 'Toast (and sound) when a turn that took longer than this finishes.' },
    sound: { default: true, description: 'Play a sound with that toast.' },
  },
  instructions: () => rulesFor(settingsOf('plain-talk').level as Level) ?? '',
  changes: [
    'The level (/plain beginner|expert|off) is a setting in mods.json instead of saved data.',
    'The 30-second alert and its sound are settings (alertAfterSeconds, sound).',
    'Its status line text shares the line with idea-shelf and session-tracker.',
    'Its automatic rewrite turn is skipped by clawd-pet, idea-shelf and session-tracker.',
  ],
}
