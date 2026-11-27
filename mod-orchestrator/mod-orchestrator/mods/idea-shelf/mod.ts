import type { ModMeta } from '../../core/mod'
import { GUIDANCE } from './hooks/register'

export const meta: ModMeta = {
  name: 'idea-shelf',
  version: '0.2.0',
  description: 'Shelve side ideas mid-task with /idea (Claude shelves its own too), send them to Claude later with one click',
  origin: { plugin: 'idea-shelf', marketplace: 'claude-mods', source: 'claude-mods/idea-shelf' },
  settings: {
    nudges: { default: true, description: 'Show "a shelved idea fits what you just did" above the prompt.' },
  },
  skipsRewriteTurns: true,
  instructions: () => GUIDANCE,
  changes: [
    'Its tool is mcp__mod-orchestrator__shelve_idea (was mcp__idea-shelf__shelve_idea).',
    'Nudges can be turned off with the nudges setting.',
    'Its status line text shares the line with plain-talk and session-tracker.',
    'Keeps its nudge through plain-talk\'s automatic rewrite turns.',
  ],
}
