import type { ModMeta } from '../../core/mod'
import { GUIDANCE } from './hooks/register'

export const meta: ModMeta = {
  name: 'design-direction',
  version: '0.2.0',
  description: 'Design-direction questions arrive as rendered SVG mockups you pick visually',
  origin: { plugin: 'design-direction', marketplace: 'claude-mods', source: 'claude-mods/design-direction' },
  settings: {},
  instructions: () => GUIDANCE,
  changes: ['Its saved design decisions are prefixed with design-direction.'],
}
