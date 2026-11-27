// The $.state values idea-shelf keeps, under mod-orchestrator, and the tool it registers.
import type { Idea } from './index'

export type State = {
  'idea-shelf.ideas': Idea[]
  // ids of shelved ideas that fit the turn just finished (the band)
  'idea-shelf.nudge': string[]
}

export type Tools = {
  'mcp__mod-orchestrator__shelve_idea': { text: string }
}
