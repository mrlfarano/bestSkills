import { stepsAside } from './gate'
import { PLUGIN } from './mod'

// Claude Code lets a plugin hook each event once when the hook has no matcher, and follows `$`
// only into functions it can read. So for each such event, hooks/mods.generated.ts writes one
// hook that calls every participant's exported on<Event> function by name, as a chain: each
// one's next(e) is the next participant's call, and the last one's is Claude Code's own.
// step() is one link of that chain.

type Rest = (input: unknown) => Promise<unknown>
export type Link = ((input?: unknown) => Promise<unknown>) & { called: boolean; signal?: AbortSignal }

// Runs `call` with a next that continues to `rest`, unless the owner steps aside (core/gate.ts).
// A participant that throws is left out, as Claude Code leaves out a hook that throws: what it
// had not passed on goes on to the rest of the chain.
export async function step(
  owner: string,
  event: string,
  input: unknown,
  rest: Rest,
  call: (next: Link) => unknown,
  log: (line: string) => void,
  signal?: AbortSignal,
): Promise<unknown> {
  if (owner !== PLUGIN && event !== 'session.start' && stepsAside(owner, event, input)) return rest(input)
  let answer: Promise<unknown> | undefined
  const next = Object.assign(
    (x?: unknown) => {
      next.called = true
      answer ??= rest(x === undefined ? input : x)
      return answer
    },
    { called: false, signal },
  ) as Link
  try {
    return await call(next)
  } catch (err) {
    log(`${owner}: ${event} hook failed: ${err instanceof Error ? err.message : String(err)}`)
    return answer ?? rest(input)
  }
}
