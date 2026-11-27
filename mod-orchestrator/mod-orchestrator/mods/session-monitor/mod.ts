import type { ModMeta } from '../../core/mod'

export const meta: ModMeta = {
  name: 'session-monitor',
  version: '0.2.0',
  description: 'Side pane listing every running Claude Code session as working, waiting or done',
  origin: { plugin: 'session-monitor', marketplace: 'claude-mods', source: 'claude-mods/session-monitor' },
  settings: {
    refreshSeconds: { default: 2, description: 'How often the session list refreshes (applies from the next session).' },
  },
  changes: [
    'With session-tracker on, its row above the prompt is merged with session-tracker\'s into one.',
    'The refresh interval is the refreshSeconds setting (was fixed at 2 seconds).',
  ],
}
