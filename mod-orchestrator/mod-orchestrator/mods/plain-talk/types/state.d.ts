// The $.state values plain-talk keeps, under mod-orchestrator.
import type { Grade, Status } from './index'

export type State = {
  'plain-talk.status': Status
  'plain-talk.isRewriting': boolean
  'plain-talk.toldTerms': number
  'plain-talk.grade': Grade | null
}

export type Tools = {}
