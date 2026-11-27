// The $.state values clawd-pet keeps, under mod-orchestrator (hidden is a setting in mods.json).
import type { Bubble } from './index'

export type State = {
  'clawd-pet.bubble': Bubble
  // mirrors the hidden setting; written by /clawd hide and show, so the band redraws
  'clawd-pet.isHidden': boolean
}

export type Tools = {}
