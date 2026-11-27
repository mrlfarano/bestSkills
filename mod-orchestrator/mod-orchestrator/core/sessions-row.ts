import { isOn } from './state'

// While session-monitor and session-tracker are both on, their two rows above the prompt are
// drawn as one (core/sessions-band.tsx) and each mod's own row steps aside.
export const isSessionsRowMerged = () => isOn('session-monitor') && isOn('session-tracker')
