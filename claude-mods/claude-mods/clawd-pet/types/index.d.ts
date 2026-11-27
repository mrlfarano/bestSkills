// What Clawd is saying, '' for nothing.
export type Bubble = string

declare module 'claude-code' {
  interface PluginState {
    'clawd-pet': { bubble: Bubble; isHidden: boolean }
  }
}
