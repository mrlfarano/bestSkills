// The $.state values prompt-enhancer keeps, under mod-orchestrator.
import type { Phase } from './index'

export type State = {
  'prompt-enhancer.phase': Phase
  'prompt-enhancer.note': string
  /** The last rewrite put in the prompt box, until it is sent. */
  'prompt-enhancer.enhanced': string
  /** Up to 3 short notes on what the last rewrite added. */
  'prompt-enhancer.changes': string[]
}

export type Tools = {}
