// The $.state values session-tracker keeps, under mod-orchestrator.
import type { SessionRecord } from './index'

export type State = {
  'session-tracker.sessions': SessionRecord[]
  'session-tracker.isCollapsed': boolean
}

export type Tools = {}
