import { atom, read, update } from 'claude-code'
import type { Elements, EngineInterface, Register } from 'claude-code'
import { every as modEvery, offCommand, stepsAside } from '../../../core/shared'
import { config, setConfig, settingsOf } from '../../../core/state'
import type { HookIn, HookNext } from '../../../core/mod'

// Clawd lives in the band above the prompt, and moves above a question dialog
// while one replaces the band. The sprite is one Raster, repainted with
// $.ui.blit on a 100 ms clock, so animation never re-runs the render chain.
// Only the speech bubble and hide/show are state (they change the tree).
const bubble = atom({ plugin: 'mod-orchestrator', key: 'clawd-pet.bubble' } as const, '')
const isHidden = atom({ plugin: 'mod-orchestrator', key: 'clawd-pet.isHidden' } as const, false)
// mod-orchestrator: hat, shades and hidden are settings in mods.json (/clawd or /mods config clawd-pet).
// Each draw takes the current settings; /clawd's own changes also write isHidden, which redraws
// the band as before, and a change through /mods redraws everything the plugin drew.
const applySettings = () => {
  const s = settingsOf('clawd-pet')
  if (typeof s.hat === 'string' && HATS[s.hat] && s.hat !== pet.hat) pet.hat = s.hat
  pet.shades = s.shades === true
  return s.hidden === true
}
async function saveSettings($: EngineInterface, values: Record<string, string | boolean>) {
  await setConfig($, 'clawd-pet', values)
  if (typeof values.hidden === 'boolean') await update($, isHidden, () => values.hidden as boolean)
}

const NONE = 0x01000000
const TICK_MS = 100
const PX_ROWS = 8 // two pixels per terminal row: 4 rows tall, the size of the logo
const ROWS = PX_ROWS / 2
const BASE_Y = 3 // body top; the hat takes the three pixel rows above
const SPRITE_W = 12
const MAX_W = 30 // pacing room while Claude works
const SLEEP_AFTER = 3000 // ticks idle (5 minutes) before a nap

// Body, five pixel rows. E is an eye, A an arm, L a leg.
const BODY = [
  '..OOOOOOOO..',
  '..OEOOOOEO..',
  'AAOOOOOOOOAA',
  '..OOOOOOOO..',
  '..L.L..L.L..',
]
const LEGS_STEP = '...LL..LL...'

// Hats sit on the row above the head, at most three pixel rows.
export const HATS: Record<string, string[]> = {
  tophat: ['....KKKK....', '....RRRR....', '..KKKKKKKK..'],
  party: ['.....YY.....', '....PYYP....', '...YPPPPY...'],
  crown: ['..G..GG..G..', '..GGGGGGGG..', '..GJGBBGJG..'],
  wizard: ['.....UU.....', '....USUU....', '.UUUUUUUUUU.'],
  cowboy: ['....N..N....', '...NNNNNN...', 'NNNDDDDDDNNN'],
  propeller: ['.RRR.YY.BBB.', '.....YY.....', '..BRRBBRRB..'],
  chef: ['...WW.WW....', '..WWWWWWWW..', '...wwwwww...'],
  viking: ['I..........I', 'II.HHHHHH.II', '..HHhHHhHH..'],
  halo: ['...GGGGGG...', '..G......G..', '...GGGGGG...'],
  santa: ['.........WW.', '.....RRRRRW.', '..WWWWWWWW..'],
  nightcap: ['.W..........', '..WBBWWB....', '..BBWWBBWW..'],
}
// The propeller's other frame, swapped in while it spins.
const PROPELLER_SPIN = '...RRYYBB...'
const WEARABLE = Object.keys(HATS)

const SHADES = '..SSSWWSSS..'
const LENS = [0xff2bd6, 0xb03cff, 0x5b4dff]

const COLORS: Record<string, number> = {
  O: 0xd77757, A: 0xd77757, L: 0xd77757, E: 0x000000,
  K: 0x585868, // light enough to show on a dark terminal R: 0xe03c3c, P: 0xff5fa8, Y: 0xffd23f, G: 0xffc400, J: 0xe0245e,
  B: 0x3c7be0, U: 0x7a4fd6, S: 0xffe66d, N: 0x8b5a2b, D: 0x3d2414, W: 0xf4f4f4,
  w: 0xcfcfcf, H: 0x9aa3ad, h: 0x5c6670, I: 0xf3e5c0,
}

type Kind = 'heart' | 'sparkle' | 'z' | 'sweat' | 'note'
type Particle = { kind: Kind; x: number; y: number; age: number }
const SHAPES: Record<Kind, string[]> = {
  heart: ['R.R', '.R.'],
  sparkle: ['.Y.', 'YWY', '.Y.'],
  z: ['WW', '.W', 'WW'],
  sweat: ['B', 'B'],
  note: ['.Y', 'YY'],
}
const LIFE: Record<Kind, number> = { heart: 14, sparkle: 6, z: 20, sweat: 6, note: 12 }

type Mood = 'idle' | 'work' | 'party' | 'dance' | 'sleep'

// Animation state lives in the module: it only feeds blits, never a render.
// A hot reload starts it over, which costs nothing.
export const pet = {
  tick: 0,
  mood: 'idle' as Mood,
  moodUntil: 0,
  lastActive: 0,
  hat: 'tophat',
  partyHat: false,
  shades: false,
  x: 999, // starts in the right corner (clamped to the raster)
  dir: -1,
  width: 24,
  particles: [] as Particle[],
}
// The site the Raster was last drawn at: the band, or a question dialog.
let site: string | null = null
let bubbleUntil = 0
let bubbleAt = -100

const pick = <T,>(xs: readonly T[]): T => xs[Math.floor(Math.random() * xs.length)]!
const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s)
const base = (p: unknown) => (typeof p === 'string' ? p.split('/').pop() ?? p : '')

const QUIPS = {
  start: ['on it!', "let's go", 'hmm, thinking…', 'ooh, fun one', 'rolling up my claws'],
  done: ['done! ✨', 'ta-da!', 'nailed it', 'ship it 🚀', 'that was fun'],
  bigDone: ['phew, big one! 🎉', 'we did it! 🎉', 'marathon complete 🏁'],
  stopped: ['ok, stopping ✋', 'halted', 'pausing here'],
  oops: ['oops 😅', 'hmm, that failed', 'uh oh', 'retrying in my head…'],
  pet: ['♥', 'hehe', 'more pets pls', '*happy crab noises*'],
  wake: ['oh! I’m up', '*yawn* hi', 'was I asleep? no.'],
  ask: ['your call 👀', 'what do you think?', 'over to you'],
}

// One frame, as rows of 0xRRGGBB (or NONE), PX_ROWS tall and pet.width wide.
export function frame(p: typeof pet): number[][] {
  const t = p.tick
  const grid = Array.from({ length: PX_ROWS }, () => new Array<number>(p.width).fill(NONE))
  const put = (x: number, y: number, c: number) => {
    if (y >= 0 && y < PX_ROWS && x >= 0 && x < p.width) grid[y]![x] = c
  }

  let y = BASE_Y
  let x = Math.min(p.x, Math.max(0, p.width - SPRITE_W))
  let armsUp = false
  let wave = false
  let legs = BODY[4]!
  let eyeShift = 0
  let eyesOpen = true

  if (p.mood === 'idle') {
    eyesOpen = t % 40 !== 0 && t % 40 !== 1 // blink
    eyeShift = t % 120 < 20 ? -1 : t % 120 > 100 ? 1 : 0 // glance around
    wave = t % 200 >= 180 && Math.floor(t / 3) % 2 === 0 // now and then, a wave
  } else if (p.mood === 'work') {
    legs = Math.floor(t / 2) % 2 ? LEGS_STEP : BODY[4]!
    eyeShift = p.dir
  } else if (p.mood === 'party') {
    y -= [0, 1, 1, 0][t % 4]!
    armsUp = true
  } else if (p.mood === 'dance') {
    const beat = Math.floor(t / 3) % 2
    x += beat ? 1 : -1
    armsUp = beat === 0
    legs = beat ? LEGS_STEP : BODY[4]!
  } else if (p.mood === 'sleep') {
    eyesOpen = false
  }

  BODY.forEach((row, r) => {
    const line = r === 4 ? legs : row
    ;[...line].forEach((c, cx) => {
      if (c === '.') return
      if (c === 'A' && (armsUp || (wave && cx > 6))) return
      if (c === 'E') {
        put(x + cx, y + r, COLORS.O!)
        if (eyesOpen) put(x + cx + eyeShift, y + r, COLORS.E!)
        return
      }
      put(x + cx, y + r, COLORS[c]!)
    })
  })
  if (p.mood === 'sleep') {
    // Closed eyes: a short dash each.
    for (const cx of [2, 3, 8, 9]) put(x + cx, y + 1, COLORS.E!)
  }
  if (armsUp || wave) {
    // Thin arms raised from the shoulders (just the right one for a wave).
    for (const [dx, dy] of [[1, 1], [0, 0]] as const) {
      if (armsUp) put(x + dx, y + dy, COLORS.A!)
      put(x + SPRITE_W - 1 - dx, y + dy, COLORS.A!)
    }
  }

  if (p.shades && eyesOpen) {
    ;[...SHADES].forEach((c, cx) => {
      if (c === 'W') put(x + cx, y + 1, COLORS.W!)
      if (c === 'S') put(x + cx, y + 1, (cx + 30 - (t % 30)) % 30 < 1 ? 0xffffff : LENS[cx % 3]!)
    })
  }

  const hatName = p.mood === 'sleep' ? 'nightcap' : p.partyHat ? 'party' : p.hat
  const hat = [...(HATS[hatName] ?? [])]
  if (hatName === 'propeller' && (p.mood === 'work' || p.mood === 'dance' || p.mood === 'party') && t % 2) {
    hat[0] = PROPELLER_SPIN
  }
  hat.forEach((row, r) =>
    [...row].forEach((c, cx) => {
      if (c !== '.') put(x + cx, y - hat.length + r, COLORS[c]!)
    }),
  )

  for (const q of p.particles) {
    SHAPES[q.kind].forEach((row, r) =>
      [...row].forEach((c, cx) => {
        if (c !== '.') put(q.x + cx, q.y + r, COLORS[c]!)
      }),
    )
  }
  return grid
}

export function cells(px: number[][]): string {
  const words: number[] = []
  for (let y = 0; y < px.length; y += 2) {
    px[y]!.forEach((top, x) => {
      const bottom = px[y + 1]![x]!
      // An empty half must be the background, never the default foreground.
      if (top === NONE && bottom === NONE) words.push(0x20, NONE, NONE)
      else if (top === NONE) words.push(0x2584, bottom, NONE) // ▄
      else words.push(0x2580, top, bottom) // ▀

    })
  }
  const bytes = new Uint8Array(Uint32Array.from(words).buffer)
  let s = ''
  for (const b of bytes) s += String.fromCharCode(b)
  return btoa(s)
}

function spawn(kind: Kind, n: number) {
  for (let i = 0; i < n; i++) {
    const side = Math.random() < 0.5 ? -3 : SPRITE_W
    const x = kind === 'z' ? pet.x + SPRITE_W - 1 : kind === 'sweat' ? pet.x + 1 : pet.x + side + Math.floor(Math.random() * 3)
    const y = kind === 'sweat' ? BASE_Y : kind === 'z' ? 2 : Math.floor(Math.random() * 4)
    pet.particles.push({ kind, x, y, age: -i * 3 })
  }
}

// Advances one tick: moves Clawd and the particles, ends timed moods.
export function step(p: typeof pet) {
  p.tick += 1
  if (p.moodUntil && p.tick >= p.moodUntil) {
    p.mood = 'idle'
    p.moodUntil = 0
    p.partyHat = false
  }
  if (p.mood === 'idle' && p.tick - p.lastActive > SLEEP_AFTER) p.mood = 'sleep'

  const room = Math.max(0, p.width - SPRITE_W)
  if (p.mood === 'work' && p.tick % 2 === 0) {
    if (p.x + p.dir > room || p.x + p.dir < 0) p.dir = -p.dir
    p.x = Math.min(room, Math.max(0, p.x + p.dir))
  } else if (p.mood !== 'work' && p.x < room && p.tick % 2 === 0) {
    p.x += 1 // stroll back to the corner
    p.dir = 1
  }
  p.x = Math.min(p.x, room)

  if (p.mood === 'party' && p.tick % 3 === 0) spawn('sparkle', 1)
  if (p.mood === 'dance' && p.tick % 8 === 0) spawn('note', 1)
  if (p.mood === 'sleep' && p.tick % 20 === 0) spawn('z', 1)

  p.particles = p.particles
    .map(q => {
      const age = q.age + 1
      if (age <= 0) return { ...q, age }
      const rise = q.kind === 'sweat' ? 1 : q.kind === 'sparkle' ? 0 : -1
      const every = q.kind === 'z' ? 5 : 3
      return { ...q, age, y: age % every === 0 ? q.y + rise : q.y, x: q.kind === 'z' && age % 6 === 0 ? q.x + 1 : q.x }
    })
    .filter(q => q.age < LIFE[q.kind])
}

function setMood(mood: Mood, ticks = 0) {
  pet.mood = mood
  pet.moodUntil = ticks ? pet.tick + ticks : 0
}

// Says something in the bubble. Routine chatter (tool calls) is throttled,
// since each change redraws the band.
async function say($: EngineInterface, text: string, seconds = 4, isChatter = false) {
  if (isChatter && pet.tick - bubbleAt < 12) return
  bubbleAt = pet.tick
  bubbleUntil = pet.tick + (seconds * 1000) / TICK_MS
  await update($, bubble, () => text)
}

function wake($: EngineInterface) {
  pet.lastActive = pet.tick
  if (pet.mood === 'sleep') {
    setMood('idle')
    pet.particles = pet.particles.filter(q => q.kind !== 'z')
    void say($, pick(QUIPS.wake)).catch(() => {})
  }
}

function toolLine(e: { tool: string } & Record<string, unknown>): string | null {
  switch (e.tool) {
    case 'Edit':
    case 'Write':
    case 'NotebookEdit':
      return `✏️  ${clip(base(e.file_path ?? e.notebook_path), 28)}`
    case 'Read':
      return `👀 ${clip(base(e.file_path), 28)}`
    case 'Bash':
      return `⌨️  ${clip(String(e.command ?? '').split('\n')[0]!, 28)}`
    case 'Grep':
    case 'Glob':
      return '🔎 searching…'
    case 'WebSearch':
    case 'WebFetch':
      return '🌐 browsing…'
    case 'Agent':
    case 'Task':
      return '🐙 calling in a helper'
    case 'TodoWrite':
      return '📝 making a plan'
    default:
      return null
  }
}

// Clawd's row: the sprite, then the bubble beside it.
// `aroundDialog`: the engine refuses a Box `width` around the question dialog, so there the row
// is pushed right with alignSelf instead of spanning the full width.
async function clawdRow($: EngineInterface, ui: Elements['terminal'], requestId: string, columns: number, aroundDialog = false) {
  const said = await read($, bubble)
  const room = columns - 2 - (said ? Math.min(34, said.length + 4) : 0)
  pet.width = Math.max(SPRITE_W, Math.min(MAX_W, room))
  site = requestId
  const { Box, Raster, Text } = ui
  // Right-aligned: Clawd's home is the right corner, the bubble to the left.
  const layout = aroundDialog ? { alignSelf: 'flex-end' as const } : { justifyContent: 'flex-end' as const, width: columns }
  return (
    <Box flexDirection="row" alignItems="center" {...layout}>
      {said ? <Text color="#d77757" wrap="truncate">{`${said} › `}</Text> : null}
      <Raster key="clawd" columns={pet.width} rows={ROWS} cells={cells(frame(pet))} />
    </Box>
  )
}

const HELP =
  '/clawd hat [name|random] · /clawd hats · /clawd pet · /clawd dance · /clawd party · /clawd shades · /clawd hide · /clawd show'

// mod-orchestrator: hooks with a matcher stay here; the rest are exported below and chained
// with the other mods' hooks for the same event (hooks/mods.generated.ts).
export const register: Register = on => {





  on('command.run', { command: 'clawd' }, async ($, e) => {
    if (stepsAside('clawd-pet', 'command.run', e)) return offCommand('clawd-pet')
    wake($)
    const [verb = '', ...rest] = e.args.trim().toLowerCase().split(/\s+/)
    const arg = rest.join(' ')

    if (verb === 'hat') {
      if (arg === 'random') {
        await saveSettings($, { hat: 'random' })
        pet.hat = pick(WEARABLE.filter(h => h !== pet.hat && h !== 'nightcap'))
        void say($, `ooh, ${pet.hat}!`).catch(() => {})
        return { text: `Clawd put on the ${pet.hat}. A new random hat every session from now on.` }
      }
      const name = arg || WEARABLE[(WEARABLE.indexOf(pet.hat) + 1) % WEARABLE.length]!
      if (!HATS[name]) return { text: `No hat called "${arg}". Hats: ${WEARABLE.join(', ')}` }
      pet.hat = name
      await saveSettings($, { hat: name })
      spawn('sparkle', 3)
      void say($, `how do I look? (${name})`).catch(() => {})
      return { text: `Clawd is wearing the ${name}, and will keep it on. /clawd hat random goes back to a new hat each session.` }
    }
    if (verb === 'hats') return { text: `Hats: ${WEARABLE.join(', ')}. Wearing: ${pet.hat}.` }
    if (verb === 'pet') {
      spawn('heart', 4)
      void say($, pick(QUIPS.pet)).catch(() => {})
      return { text: 'You pet Clawd. ♥' }
    }
    if (verb === 'dance') {
      setMood('dance', 60)
      void say($, '♪ ♫ ♪', 6).catch(() => {})
      return { text: 'Clawd dances.' }
    }
    if (verb === 'party') {
      pet.partyHat = true
      setMood('party', 40)
      spawn('sparkle', 6)
      void say($, '🎉 party!').catch(() => {})
      return { text: 'Party time.' }
    }
    if (verb === 'shades') {
      pet.shades = !pet.shades
      await saveSettings($, { shades: pet.shades })
      void say($, pet.shades ? 'deal with it 😎' : 'ok, shades off').catch(() => {})
      return { text: pet.shades ? 'Shades on.' : 'Shades off.' }
    }
    if (verb === 'hide' || verb === 'show') {
      const hide = verb === 'hide'
      await saveSettings($, { hidden: hide })
      return { text: hide ? 'Clawd is hiding. /clawd show brings Clawd back.' : 'Clawd is back.' }
    }
    return { text: `Clawd is wearing the ${pet.hat}${pet.shades ? ' and shades' : ''}. ${HELP}` }
  })

  // Above the prompt, stacked over whatever else draws there (a survey, another mod's band).
  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (stepsAside('clawd-pet', 'ui.render', e)) return next(e)
    const below = await next(e)
    // Subscribes this drawing to /clawd hide and show; the setting decides.
    await read($, isHidden)
    if (e.surface !== 'terminal' || applySettings()) return below
    const ui = $.ui.resolve(e)
    const row = await clawdRow($, ui, e.requestId, e.props.bodyColumns)
    const { Box } = ui
    return (
      <Box flexDirection="column">
        {row}
        {below}
      </Box>
    )
  })

  // A question dialog takes the band's place, so Clawd waits on top of it.
  on('ui.render', { component: 'AskUserQuestion' }, async ($, e, next) => {
    if (stepsAside('clawd-pet', 'ui.render', e)) return next(e)
    const below = await next(e)
    // Subscribes this drawing to /clawd hide and show; the setting decides.
    await read($, isHidden)
    if (e.surface !== 'terminal' || applySettings()) return below
    const ui = $.ui.resolve(e)
    const row = await clawdRow($, ui, e.requestId, e.viewport?.columns ?? 80, true)
    const { Box } = ui
    return (
      <Box flexDirection="column">
        {row}
        {below}
      </Box>
    )
  })
}

export async function onSessionStart($: EngineInterface, e: HookIn<'session.start'>, next: HookNext<'session.start'>) {
  await $.command.register({
    name: 'clawd',
    description: 'Your pet Clawd: change hats, pet, dance, shades, hide/show',
    argumentHint: '[hat <name> | hats | pet | dance | party | shades | hide | show]',
  })
  const settings = await config($, 'clawd-pet')
  const pinned = settings.hat !== 'random' ? settings.hat : null
  pet.hat = typeof pinned === 'string' && HATS[pinned] ? pinned : pick(WEARABLE.filter(h => h !== 'nightcap'))
  pet.shades = settings.shades === true
  pet.lastActive = pet.tick
  void say($, pinned ? `hi! 👋` : `hi! today's hat: ${pet.hat}`, 6).catch(() => {})

  modEvery($, 'clawd-pet', TICK_MS, async () => {
    try {
      step(pet)
      if (bubbleUntil && pet.tick >= bubbleUntil) {
        bubbleUntil = 0
        await update($, bubble, () => (pet.mood === 'sleep' ? 'zzz…' : ''))
      }
      if (pet.mood === 'sleep' && (await read($, bubble)) === '') await update($, bubble, () => 'zzz…')
      if (site && !applySettings()) {
        await $.ui.blit({ requestId: site, key: 'clawd', cells: cells(frame(pet)), columns: pet.width, rows: ROWS })
      }
    } catch {
      // Not mounted (band collapsed, a dialog up): the next frame tries again.
    }
  })

  return next(e)
}

export function onPromptSubmit($: EngineInterface, e: HookIn<'prompt.submit'>, next: HookNext<'prompt.submit'>) {
  wake($)
  return next(e)
}

export function onTurnStart($: EngineInterface, e: HookIn<'turn.start'>, next: HookNext<'turn.start'>) {
  wake($)
  setMood('work')
  void say($, pick(QUIPS.start), 3).catch(() => {})
  return next(e)
}

export async function onToolCall($: EngineInterface, e: HookIn<'tool.call'>, next: HookNext<'tool.call'>) {
  const isAsking = e.agentId === undefined && e.tool === 'AskUserQuestion'
  if (isAsking) {
    // Stop pacing and wait with you while the question is up.
    setMood('idle')
    void say($, pick(QUIPS.ask), 30).catch(() => {})
  }
  const ran = await next(e)
  if (isAsking && pet.mood === 'idle') setMood('work')
  if (e.agentId !== undefined) return ran
  pet.lastActive = pet.tick
  if (ran.deny !== undefined || ran.isError) {
    spawn('sweat', 2)
    void say($, pick(QUIPS.oops), 3).catch(() => {})
  } else {
    const line = toolLine(e as never)
    if (line) void say($, line, 4, true).catch(() => {})
    else if (e.tool === 'AskUserQuestion') void say($, 'thanks!', 2).catch(() => {})
  }
  return ran
}

export async function onTurnComplete($: EngineInterface, e: HookIn<'turn.complete'>, next: HookNext<'turn.complete'>) {
  if (e.agentId === undefined) {
    pet.lastActive = pet.tick
    if (e.isAborted) {
      setMood('idle')
      void say($, pick(QUIPS.stopped)).catch(() => {})
    } else {
      const isBig = e.durationMs > 60_000
      pet.partyHat = isBig
      setMood('party', isBig ? 40 : 20)
      spawn('sparkle', 4)
      void say($, pick(isBig ? QUIPS.bigDone : QUIPS.done)).catch(() => {})
    }
  }
  return next(e)
}
