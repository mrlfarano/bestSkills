import type { ModMeta } from '../../core/mod'

export const meta: ModMeta = {
  name: 'session-tracker',
  version: '0.2.0',
  description: "Tracks every Claude session in the same folder: what each was working on, what's in progress, what's next.",
  origin: { plugin: 'session-tracker', marketplace: 'claude-mods', source: 'claude-mods/session-tracker' },
  settings: {
    openPaneOnStart: { default: true, description: 'Open the "Sessions here" pane at start when other sessions work in this folder.' },
    summaries: { default: true, description: 'After each turn, a small model writes the session\'s title, done, doing and next.' },
  },
  skipsRewriteTurns: true,
  changes: [
    'With session-monitor on, its row above the prompt is merged with session-monitor\'s into one.',
    'The pane opening at start and the per-turn summary are settings.',
    'Its status line text shares the line with plain-talk and idea-shelf.',
    'Does not count or summarize plain-talk\'s automatic rewrite turns.',
  ],
}
