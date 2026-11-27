export type Status = string | null

// The reviewer's grade of the last answer, as the band shows it.
export type Grade = {
  pass: boolean
  problems: string[]
  // Terms the answer explained that the user has not marked as known yet.
  offered: string[]
  // True while an automatic rewrite of a failed answer is queued or running.
  isFixing: boolean
}

// mod-orchestrator: this mod's state contract is in ./state.d.ts, joined into the plugin's types/index.d.ts.
