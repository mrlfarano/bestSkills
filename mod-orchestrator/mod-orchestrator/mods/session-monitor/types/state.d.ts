// The $.state values session-monitor keeps, under mod-orchestrator.
import type { SessionRow } from './index'

export type State = {
  'session-monitor.sessions': SessionRow[]
  'session-monitor.problem': string
  // the session id whose reply field is open, '' for none
  'session-monitor.replyTo': string
}

export type Tools = {}
