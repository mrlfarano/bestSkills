// `source` is absent on ideas shelved before it existed: read those as 'you'.
export type Idea = { id: string; text: string; source?: 'you' | 'claude' }

// mod-orchestrator: this mod's state contract is in ./state.d.ts, joined into the plugin's types/index.d.ts.
