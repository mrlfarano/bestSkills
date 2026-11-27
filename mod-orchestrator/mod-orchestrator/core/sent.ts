import type { EngineInterface, PromptSubmitArgs } from 'claude-code'

// Prompts a mod sends reach the other hooks with this plugin as their origin, whichever mod sent
// them; so the mods send through submit(), and senderOf() says which mod a prompt came from.
const sentBy = new Map<string, string>()

export function submit($: EngineInterface, mod: string, args: PromptSubmitArgs) {
  const text = typeof args.text === 'string' ? args.text.trim() : ''
  if (text) {
    sentBy.set(text, mod)
    if (sentBy.size > 50) sentBy.delete(sentBy.keys().next().value!)
  }

  return $.prompt.submit(args)
}

export const senderOf = (text: string) => sentBy.get(text.trim())
