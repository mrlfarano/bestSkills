import { atom, read } from 'claude-code'
import type { On } from 'claude-code'

import { LOOK, toggle as toggleMonitor } from '../mods/session-monitor/hooks/register'
import { clashesOf, currentSession, isAlive, openPane as openTracker } from '../mods/session-tracker/hooks/register'
import { hidesBands } from './gate'
import { isSessionsRowMerged } from './sessions-row'

// The two mods' session lists (the same state their own atoms name).
const running = atom({ plugin: 'mod-orchestrator', key: 'session-monitor.sessions' } as const, [])
const here = atom({ plugin: 'mod-orchestrator', key: 'session-tracker.sessions' } as const, [])

// One row above the prompt for session-monitor and session-tracker together, in place of a row
// each: every running session by status, then the other sessions in this folder and file clashes.
//   [Sessions] ? 1 needs you  ● 2 working  ✓ 3 done  · 2 in this folder · ⚠ 1 file clash
export function registerSessionsBand(on: On) {
  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const below = await next(e)
    if (!isSessionsRowMerged() || e.props.hasSurvey || hidesBands()) return below
    const { Box, Button, Text } = $.ui.resolve(e)
    const all = await read($, running)
    const count = (s: keyof typeof LOOK) => all.filter(r => r.status === s).length
    const now = await $.clock.now()
    const list = await read($, here)
    const me = currentSession()
    const others = list.filter(s => s.id !== me?.id && isAlive(s, now)).length
    const clashes = clashesOf(me, list, now).length

    return (
      <Box flexDirection="column">
        <Box>
          <Button key="sessions" label="Sessions" onPress={() => toggleMonitor($)} />
          <Text> </Text>
          {(['waiting', 'working', 'done'] as const).map(s => (
            <Text color={LOOK[s].color}>
              {LOOK[s].icon} {count(s)} {LOOK[s].label}
              {'  '}
            </Text>
          ))}
          {others > 0 && (
            <Button key="here" plain dimColor label={`· ${others} in this folder`} onPress={() => openTracker($)} />
          )}
          {clashes > 0 && <Text color="red"> · ⚠ {clashes} file clash{clashes > 1 ? 'es' : ''}</Text>}
        </Box>
        {below}
      </Box>
    )
  })
}
