export type Status = 'working' | 'waiting' | 'done'

export type SessionRow = {
  pid: number
  id: string
  name: string
  title: string
  cwd: string
  project: string
  status: Status
  waitingFor: string
  since: number
}

// mod-orchestrator: this mod's state contract is in ./state.d.ts, joined into the plugin's types/index.d.ts.
