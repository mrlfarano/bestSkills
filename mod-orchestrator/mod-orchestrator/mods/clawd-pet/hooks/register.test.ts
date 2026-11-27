import { test, expect, mock } from 'claude-code/testing'

import { fillGaps, settingsIn } from '../../../tests/world'
import { HATS, cells, frame, pet, step } from './register'

const BAND = { hasSurvey: false, isWorking: false, maxRows: 20, bodyColumns: 100 } as never

test('every hat is 12 pixels wide and fits in the three rows above the head', () => {
  for (const [name, rows] of Object.entries(HATS)) {
    expect({ name, ok: rows.every(r => r.length === 12) && rows.length <= 3 }).toEqual({ name, ok: true })
  }
})

test('frames encode to the raster size for every mood', () => {
  for (const mood of ['idle', 'work', 'party', 'dance', 'sleep'] as const) {
    const p = { ...pet, mood, width: 30, shades: true, particles: [] }
    for (let i = 0; i < 12; i++) step(p)
    const px = frame(p)
    expect(px.length).toBe(8)
    expect(px.every(r => r.length === 30)).toBe(true)
    expect(atob(cells(px)).length).toBe(30 * 4 * 12)
  }
})

test('work walks, party ends back at idle, long idle naps', () => {
  const p = { ...pet, tick: 0, x: 0, dir: 1, width: 40, mood: 'work' as const, moodUntil: 0, particles: [] }
  for (let i = 0; i < 10; i++) step(p)
  expect(p.x).toBeGreaterThan(0)

  const q = { ...pet, tick: 0, mood: 'party' as const, moodUntil: 5, lastActive: 0, particles: [] }
  for (let i = 0; i < 6; i++) step(q)
  expect(q.mood).toBe('idle')

  const r = { ...pet, tick: 0, mood: 'idle' as const, moodUntil: 0, lastActive: 0, particles: [] }
  for (let i = 0; i < 3001; i++) step(r)
  expect(r.mood).toBe('sleep')
})

for (const surface of ['terminal'] as const) {
  test(`draws Clawd above the band beneath it, and /clawd commands work (${surface})`, async ($, on) => {
    mock.clock(on)
    // Another plugin's band, beneath this one.
    on('ui.render', () => ({ type: 'Text', props: {}, children: ['other band'] }) as never)
    // mod-orchestrator: the hat is a setting in mods.json now, not saved data.
    const files = fillGaps(on, { skip: ['clock', 'ui.render'] })

    const ui = await $.ui.mount({ plugin: 'mod-orchestrator', surface, component: 'AbovePrompt', props: BAND, requestId: 'band' })
    expect(await ui.find({ type: 'Raster' })).toBeDefined()
    expect(await ui.find({ text: 'other band' })).toBeDefined()

    const hat = await $.command.run({ command: 'clawd', args: 'hat wizard' } as never)
    expect(JSON.stringify(hat)).toContain('wizard')
    expect(settingsIn(files, 'clawd-pet')?.hat).toBe('wizard')
    const bad = await $.command.run({ command: 'clawd', args: 'hat sombrero' } as never)
    expect(JSON.stringify(bad)).toContain('No hat called')
    expect(await ui.find({ text: /how do I look/ })).toBeDefined()

    await $.command.run({ command: 'clawd', args: 'hide' } as never)
    expect(await ui.find({ type: 'Raster' })).toBeUndefined()
    expect(await ui.find({ text: 'other band' })).toBeDefined()
  })
}
