export type Phase = 'idle' | 'enhancing' | 'ready' | 'error'

/** One sent prompt that had been enhanced: whether the user edited the rewrite first. */
export type TasteRecord = {
  edited: boolean
  /** Characters sent minus characters in the rewrite. */
  delta: number
  /** Trimmed texts of the rewrite and what was sent; kept only when edited. */
  rewrite?: string
  sent?: string
}

// mod-orchestrator: this mod's state contract is in ./state.d.ts, joined into the plugin's types/index.d.ts.
