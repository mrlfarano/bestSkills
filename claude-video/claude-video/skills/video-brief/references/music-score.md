# Music score format (`make-music.mjs`)

`scripts/make-music.mjs` turns a JSON score into a WAV. It's a small drum machine and synth: drums, a bass, a plucked string, an electric piano, a bell and three effects (impact, riser, sub drop), mixed with panning, a reverb and sidechain ducking. The same score always gives the same WAV.

```bash
node .claude/skills/video-brief/scripts/make-music.mjs video-brief/music/music.json   # → video-brief/music/soundtrack.wav
```

It prints the grid (BPM, the first downbeat, every bar's start time and every hit's time). Copy those numbers into the brief: cuts in §5 land on them, and §10 records them.

## Composing so it doesn't sound like slop

- **Plan it from the shot list.** Choose the BPM and `lead` so the beat starts in §5 fall on bars or beats. At 120 BPM a bar is 2 s; at 100 BPM it's 2.4 s. Move a draft beat boundary by a few frames rather than letting a cut miss the grid (S-A2).
- **Arrange it like the story.** Keep the opening sparse, add parts as the video builds, drop everything in on the hero moment, thin it out for a hold, and end on a resolved hit on the last frame (S-A4). Add or remove a part at each section change; never loop one bar for the whole video (S-S2).
- **Give it a hook.** A 2-bar pluck or keys motif, repeated with one change the second time, is what makes it sound written rather than generated. Write the bass line to fit it.
- **No pads, no wash (S-A1).** There's deliberately no pad instrument. Space comes from the reverb `send`, not from sustained chords under everything.
- **Leave room.** Duck the bass and the hook under the kick (`duck`), keep the hats quiet (−8 to −12 dB) and panned off-centre, and keep the bass and kick out of the reverb (`send: 0`).
- **The last hit is a chord that resolves**, played as a `hits` entry together with an `impact`, ideally after a `riser`. With `lead: L`, `bars: B` and a 4/4 bar of `D` seconds, the downbeat after the last bar is `"B+1:1"`, at `L + B·D` seconds. Set `length` to the video's exact length.

## Top level

| Key | Meaning | Default |
|---|---|---|
| `bpm` | Tempo | required |
| `bars` | Number of bars the tracks cover | required |
| `lead` | Seconds of silence before bar 1, the first downbeat | 0 |
| `length` | Exact length of the WAV in seconds. Set it to the video's length | `lead + bars` + `tail` |
| `tail` | Seconds after the last bar, if `length` isn't set | 1 |
| `beatsPerBar`, `stepsPerBar` | Time signature and grid | 4, 16 (16th notes) |
| `swing` | Delays every second step by this fraction of a step (0–0.5). 0.05–0.15 loosens a groove | 0 |
| `master.reverb` | Reverb level | 0.22 |
| `master.room` | Reverb size, 0–1 | 0.75 |
| `master.peakDb` | Peak level of the WAV. Loudness is normalised later, at render | −1 |

Times (in `hits`) are seconds (`12.5`) or `"bar:beat"`, 1-based (`"7:1"` is bar 7's downbeat, `"7:2.5"` the "and" of beat 2).

## Tracks

```json
{"name": "bass", "inst": "bass", "gain": -3, "pan": 0, "send": 0, "duck": 0.5,
 "bars": {"1-8": ["C2 - . C2 . . Eb2 - . . G1 - . . Bb1 .", "C2 - . C2 . . Eb2 - . . F2 - Eb2 - . ."]}}
```

- `gain` in dB, `pan` −1 (left) to 1 (right), `send` is the reverb amount (0–1, default 0.15), and `duck` (0–1) dips the track under every kick, which is sidechain pumping.
- `bars` maps a bar range (`"1-4"`, `"5"`, `"1-4,9-12"`) to one pattern, or to a list of patterns that cycle bar by bar. Later keys overwrite earlier ones for the same bar, so a fill can override one bar of a longer range. Bars that aren't listed are silent.
- **Drum patterns** have one character per step (spaces and `|` are ignored): `X` accent, `x` hit, `o` ghost, `O` open hat, `.` rest. Example: `"x...x...x...x..."` is four on the floor.
- **Pitched patterns** have one space-separated token per step: a note (`C2`, `F#3`, `Bb4`), a chord (`C3+Eb3+G3`), `-` to hold the previous note, `.` for a rest. Add `!` for an accent (`C2!`) or `?` for a soft note (`G4?`).

## Instruments

| `inst` | What it is | Tone settings (optional, on the track) |
|---|---|---|
| `kick` | Punchy sine kick with a click | `pitch` (start Hz, 150), `tune` (end Hz, 48), `decay` (s, 0.4) |
| `snare` | Noise and body tone | `decay` (0.16), `tune` (185) |
| `clap` | Three-burst clap | `decay` (0.14) |
| `hat` | Metallic hat; `O` steps are open | `decay` (closed, 0.035), `open` (0.28) |
| `rim` | Rim click or wood block | `tune` (1700) |
| `shaker` | Soft noise shaker | `decay` (0.06) |
| `bass` | Driven sine bass with a filter pluck | `drive` (2.2), `cutoff` (Hz, 700) |
| `pluck` | Plucked string (Karplus-Strong), good for hooks | `bright` (0–1, 0.5), `sustain` (0.996), `ring` (s, 0.3) |
| `keys` | FM electric piano, for stabs and chords | `bite` (2.2), `decay` (1.4) |
| `bell` | FM bell, for one or two accents | `decay` (2.2), `ratio` (3.5) |

## Hits

One-off sounds at an exact time, outside the bar patterns:

```json
"hits": [
  {"inst": "riser", "at": "14:1", "len": 2.0, "gain": -8},
  {"inst": "impact", "at": "14:1", "gain": -2},
  {"inst": "keys", "note": "C3+G3+C4+Eb4", "at": "14:1", "len": 0.8, "gain": -4}
]
```

- `impact`: a low boom with a noise burst, for the hero reveal or the final frame.
- `riser`: a noise sweep that **ends** at `at` and starts `len` seconds earlier (default one bar).
- `subdrop`: a falling sub-bass tone, `len` seconds long (default 1.5).
- Any pitched instrument with `note`, held for `len` seconds. Drums work too.
- Each hit takes `gain`, `pan`, `send` (default 0.25) and `vel` (0–1).

## Full example: 30 s, 120 BPM, the music starts at 3 s and resolves at 29 s

```json
{
  "bpm": 120, "bars": 13, "lead": 3.0, "length": 30.0, "swing": 0.08,
  "master": {"reverb": 0.2, "peakDb": -1},
  "tracks": [
    {"name": "kick", "inst": "kick", "bars": {"1-13": "x...x...x...x...", "6": "x...x...x...x.x."}},
    {"name": "clap", "inst": "clap", "gain": -4, "pan": 0.1, "bars": {"3-13": "....x.......x..."}},
    {"name": "hat", "inst": "hat", "gain": -10, "pan": -0.3, "send": 0.05,
      "bars": {"1-2": "..x...x...x...x.", "3-13": "x.xox.xOx.xox.xO"}},
    {"name": "rim", "inst": "rim", "gain": -12, "pan": 0.4, "bars": {"5-13": "...x.....x....x."}},
    {"name": "bass", "inst": "bass", "gain": -3, "duck": 0.5, "send": 0,
      "bars": {"1-13": ["C2 - . C2 . . Eb2 - . . G1 - . . Bb1 .", "C2 - . C2 . . Eb2 - . . F2 - Eb2 - . ."]}},
    {"name": "hook", "inst": "pluck", "gain": -6, "pan": 0.2, "send": 0.3, "duck": 0.3,
      "bars": {"5-13": ["G4 . Eb4 . C4 . . . G4 . Bb4 . G4 . . .", "G4 . Eb4 . C4 . . . F4 . Eb4 . C4 - - ."]}},
    {"name": "stab", "inst": "keys", "gain": -9, "send": 0.35,
      "bars": {"9-13": "C3+Eb3+G3 - - . . . . . . . Bb2+D3+F3 - - . . ."}}
  ],
  "hits": [
    {"inst": "riser", "at": "14:1", "len": 2.0, "gain": -8},
    {"inst": "impact", "at": "14:1", "gain": -2},
    {"inst": "keys", "note": "C3+G3+C4+Eb4", "at": "14:1", "len": 0.6, "gain": -4}
  ]
}
```

Bar 1 lands at 3.0 s and every bar is 2 s, so bar 14's downbeat, the final hit, is at 29.0 s. The hook enters at bar 5 (11.0 s) and the stabs at bar 9 (19.0 s): those are the section changes the cuts should follow.
