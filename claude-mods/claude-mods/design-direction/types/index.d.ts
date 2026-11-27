export type Option = { label: string; description?: string; svg?: string; png?: string }
export type Question = { question: string; header: string; multiSelect: boolean; options: Option[] }
export type Picker = {
  id: string
  questions: Question[]
  picks: string[][]
  others: (string | null)[]
  // Per question: mixing two options instead of picking one (single-select only).
  mix?: boolean[]
  gallery?: string
  answerFile: string
}
// One remembered pick, kept per project in $.store under `decisions:<cwd>`.
export type Decision = { question: string; choice: string; description?: string; at: number }

declare module 'claude-code' {
  interface PluginState {
    'design-direction': { pending: Picker | null }
  }
}
