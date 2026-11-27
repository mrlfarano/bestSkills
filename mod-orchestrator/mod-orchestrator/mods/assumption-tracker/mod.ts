import type { ModMeta } from '../../core/mod'
import { GUIDANCE } from './hooks/register'

export const meta: ModMeta = {
  name: 'assumption-tracker',
  version: '0.2.0',
  description:
    'Claude logs the assumptions it makes while building; review them in a side panel and mark each right or wrong, with corrections sent back to Claude',
  origin: { plugin: 'assumption-tracker', marketplace: 'claude-mods', source: 'claude-mods/assumption-tracker' },
  settings: {},
  bandHotkeys: ['0'],
  instructions: () => GUIDANCE,
  changes: [
    'Its tool is mcp__mod-orchestrator__log_assumption (was mcp__assumption-tracker__log_assumption).',
    'Its instructions say "Do not stop to ask, unless the user\'s message asks you to confirm something first" (was "Do not stop to ask").',
    'Its $.state keys and saved rules are prefixed with assumption-tracker.',
  ],
}
