// The $.state values assumption-tracker keeps, under mod-orchestrator, and the tool it registers.
import type { Assumption, Rule } from './index'

export type State = {
  'assumption-tracker.items': Assumption[]
  'assumption-tracker.isBusy': boolean
  'assumption-tracker.lastId': number
  'assumption-tracker.rules': Rule[]
  'assumption-tracker.cwd': string
}

export type Tools = {
  'mcp__mod-orchestrator__log_assumption': { assumption: string; context?: string }
}
