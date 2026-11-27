#!/usr/bin/env node
// Compose a soundtrack in code from a JSON score. Zero dependencies, deterministic (same score, same WAV).
//
//   node make-music.mjs <score.json> [--out <file.wav>]
//
// Writes a 48 kHz stereo 16-bit WAV (default: soundtrack.wav next to the score) and prints the timing grid
// (BPM, first downbeat, bar times, hit times) for video.md §5 and §10.
// The score format, the instruments and an example are in ../references/music-score.md.

import fs from 'node:fs';
import path from 'node:path';

const fail = (msg) => { console.log(`ERROR ${msg}`); process.exit(1); };
const argv = process.argv.slice(2);
const scorePath = argv.find((a, i) => !a.startsWith('--') && argv[i - 1] !== '--out');
if (!scorePath) fail('usage: node make-music.mjs <score.json> [--out file.wav]');
let S;
try { S = JSON.parse(fs.readFileSync(scorePath, 'utf8')); } catch (e) { fail(`can't read ${scorePath}: ${e.message}`); }
const outArg = argv.indexOf('--out');
const out = path.resolve(outArg >= 0 ? argv[outArg + 1] : path.join(path.dirname(scorePath), 'soundtrack.wav'));

// ---------- grid ----------
const SR = 48000;
const bpm = Number(S.bpm);
const bars = Number(S.bars);
if (!(bpm > 0)) fail('"bpm" is required');
if (!(Number.isInteger(bars) && bars > 0)) fail('"bars" is required (a whole number)');
const beatsPerBar = S.beatsPerBar || 4;
const stepsPerBar = S.stepsPerBar || 16;
const lead = Number(S.lead || 0);
const swing = Math.min(0.5, Math.max(0, Number(S.swing || 0)));
const beatDur = 60 / bpm, barDur = beatDur * beatsPerBar, stepDur = barDur / stepsPerBar;
const musicEnd = lead + bars * barDur;
const length = S.length != null ? Number(S.length) : musicEnd + Number(S.tail ?? 1);
const N = Math.round(length * SR);
const stepTime = (i) => lead + i * stepDur + (i % 2 === 1 ? swing * stepDur : 0);

/** Seconds, or "bar:beat" (1-based; beat may be fractional, e.g. "13:2.5"). */
function at(v) {
  if (typeof v === 'number') return v;
  const m = /^(\d+)(?::([\d.]+))?$/.exec(String(v ?? '').trim());
  if (!m) fail(`bad time "${v}": use seconds (12.5) or "bar:beat" ("7:1")`);
  return lead + (Number(m[1]) - 1) * barDur + ((m[2] ? Number(m[2]) : 1) - 1) * beatDur;
}

// ---------- helpers ----------
const dbToGain = (db) => 10 ** (Number(db || 0) / 20);
const coef = (fc) => 1 - Math.exp((-2 * Math.PI * Math.min(fc, SR * 0.45)) / SR);
function rng(seed) {
  let x = (Math.imul(seed + 1, 2654435761) >>> 0) || 1;
  return () => {
    x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0;
    return (x / 4294967296) * 2 - 1;
  };
}
/** Adds fn(t, k) to buf from time t0 for dur seconds, with a 4 ms fade-out so nothing ends in a click. */
function add(buf, t0, dur, fn) {
  const i0 = Math.round(t0 * SR), n = Math.round(dur * SR), fade = Math.round(0.004 * SR);
  for (let k = 0; k < n; k++) {
    const i = i0 + k;
    if (i < 0) continue;
    if (i >= buf.length) break;
    const v = fn(k / SR, k);
    buf[i] += k > n - fade ? (v * (n - k)) / fade : v;
  }
}
function parseNote(s) {
  const m = /^([A-Ga-g])([#b]?)(-?\d)$/.exec(s);
  if (!m) fail(`bad note "${s}": use names like C3, F#2, Bb4, joined with + for chords (C3+E3+G3)`);
  const pc = {c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11}[m[1].toLowerCase()] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
  return 440 * 2 ** ((12 * (Number(m[3]) + 1) + pc - 69) / 12);
}
function parseChord(tok) {
  let vel = 0.8;
  if (tok.endsWith('!')) { vel = 1; tok = tok.slice(0, -1); } else if (tok.endsWith('?')) { vel = 0.5; tok = tok.slice(0, -1); }
  return {freqs: tok.split('+').map(parseNote), vel};
}

// ---------- instruments ----------
// Each one adds a mono voice to buf. o = the track (or hit) object, for optional tone settings.
const METAL = [205.3, 304.4, 369.6, 522.7, 540, 800].map((f) => f * 2.4);
const INSTRUMENTS = {
  kick(buf, t0, {vel, o, seed}) {
    const hi = o.pitch ?? 150, lo = o.tune ?? 48, dec = o.decay ?? 0.4, r = rng(seed);
    let ph = 0;
    add(buf, t0, dec * 3.2, (t) => {
      ph += (2 * Math.PI * (lo + (hi - lo) * Math.exp(-t / 0.035))) / SR;
      const body = Math.sin(ph) * Math.exp(-t / dec);
      return vel * Math.tanh(1.6 * (body + r() * 0.35 * Math.exp(-t / 0.0015)));
    });
  },
  snare(buf, t0, {vel, o, seed}) {
    const dec = o.decay ?? 0.16, r = rng(seed), hp = coef(1500), lp = coef(8000), tone = o.tune ?? 185;
    let a = 0, b = 0;
    add(buf, t0, dec * 4, (t) => {
      const x = r(); a += hp * (x - a); b += lp * (x - a - b);
      return vel * (0.8 * b * Math.exp(-t / dec) + 0.5 * Math.sin(2 * Math.PI * tone * t) * Math.exp(-t / 0.06));
    });
  },
  clap(buf, t0, {vel, o, seed}) {
    const dec = o.decay ?? 0.14, r = rng(seed), hp = coef(900), lp = coef(3200);
    let a = 0, b = 0;
    add(buf, t0, dec * 4 + 0.03, (t) => {
      const x = r(); a += hp * (x - a); b += lp * (x - a - b);
      let env = 0;
      for (const s of [0, 0.011, 0.022]) if (t >= s) env = Math.max(env, Math.exp(-(t - s) / 0.006));
      if (t >= 0.03) env = Math.max(env, 0.7 * Math.exp(-(t - 0.03) / dec));
      return vel * 1.8 * b * env;
    });
  },
  hat(buf, t0, {vel, o, seed, open}) {
    const dec = open ? (o.open ?? 0.28) : (o.decay ?? 0.035), r = rng(seed), lp = coef(7000);
    let a = 0, a2 = 0;
    add(buf, t0, dec * 4, (t) => {
      let metal = 0;
      for (const f of METAL) metal += Math.sign(Math.sin(2 * Math.PI * f * t));
      const x = 0.5 * r() + 0.08 * metal;
      a += lp * (x - a); const h1 = x - a; a2 += lp * (h1 - a2);
      return vel * 0.7 * (h1 - a2) * Math.exp(-t / dec);
    });
  },
  rim(buf, t0, {vel, o, seed}) {
    const f = o.tune ?? 1700, r = rng(seed);
    add(buf, t0, 0.12, (t) => vel * (0.6 * Math.sin(2 * Math.PI * f * t) * Math.exp(-t / 0.012) +
      0.4 * Math.sin(2 * Math.PI * f * 0.48 * t) * Math.exp(-t / 0.03) + 0.3 * r() * Math.exp(-t / 0.004)));
  },
  shaker(buf, t0, {vel, o, seed}) {
    const dec = o.decay ?? 0.06, r = rng(seed), hp = coef(4000), lp = coef(11000);
    let a = 0, b = 0;
    add(buf, t0, dec * 5, (t) => {
      const x = r(); a += hp * (x - a); b += lp * (x - a - b);
      return vel * 0.9 * b * Math.min(1, t / 0.01) * Math.exp(-t / dec);
    });
  },
  bass(buf, t0, {freq, dur, vel, o}) {
    const drive = o.drive ?? 2.2, cut = o.cutoff ?? 700, rel = 0.03;
    let ph = 0, lp = 0;
    add(buf, t0, dur + rel, (t) => {
      ph += (2 * Math.PI * freq) / SR;
      const raw = Math.tanh(drive * (Math.sin(ph) + 0.5 * Math.sin(2 * ph) * Math.exp(-t / 0.09))) / Math.tanh(drive);
      lp += coef(cut * (1 + 4 * Math.exp(-t / 0.08))) * (raw - lp);
      const env = Math.min(1, t / 0.004) * (0.75 + 0.25 * Math.exp(-t / 0.12)) * (t > dur ? Math.max(0, 1 - (t - dur) / rel) : 1);
      return vel * 0.9 * lp * env;
    });
  },
  pluck(buf, t0, {freq, dur, vel, o, seed}) {
    const L = Math.max(2, Math.round(SR / freq)), d = new Float32Array(L), r = rng(seed), bright = o.bright ?? 0.5;
    let lp = 0;
    for (let i = 0; i < L; i++) { lp += bright * (r() - lp); d[i] = lp; }
    const keep = o.sustain ?? 0.996, ring = o.ring ?? 0.3;
    let idx = 0;
    add(buf, t0, Math.min(dur + ring, 4), (t) => {
      const cur = d[idx];
      d[idx] = keep * 0.5 * (cur + d[(idx + 1) % L]);
      idx = (idx + 1) % L;
      return vel * 2.2 * cur * (t > dur ? Math.exp(-(t - dur) / (ring / 3)) : 1);
    });
  },
  keys(buf, t0, {freq, dur, vel, o}) {
    const bite = o.bite ?? 2.2, dec = o.decay ?? 1.4, rel = 0.12;
    add(buf, t0, dur + rel, (t) => {
      const w = 2 * Math.PI * freq * t;
      const idx = bite * Math.exp(-t / 0.2) + 0.4;
      const tine = freq * 14 < SR / 2 ? 0.12 * Math.sin(w * 14) * Math.exp(-t / 0.02) : 0;
      const env = Math.min(1, t / 0.003) * Math.exp(-t / dec) * (t > dur ? Math.max(0, 1 - (t - dur) / rel) : 1);
      return vel * 0.6 * (Math.sin(w + idx * Math.sin(w)) + tine) * env;
    });
  },
  bell(buf, t0, {freq, dur, vel, o}) {
    const dec = o.decay ?? 2.2, ratio = o.ratio ?? 3.5;
    add(buf, t0, Math.max(dur, dec * 2.5), (t) => {
      const w = 2 * Math.PI * freq * t;
      return vel * 0.45 * Math.sin(w + 3 * Math.exp(-t / 0.5) * Math.sin(w * ratio)) * Math.min(1, t / 0.002) * Math.exp(-t / dec);
    });
  },
  impact(buf, t0, {vel, o, seed}) {
    const dec = o.decay ?? 1.6, r = rng(seed), lp = coef(o.cutoff ?? 400);
    let ph = 0, a = 0;
    add(buf, t0, dec * 2.5, (t) => {
      ph += (2 * Math.PI * (32 + 30 * Math.exp(-t / 0.4))) / SR;
      a += lp * (r() - a);
      return vel * (Math.tanh(1.5 * Math.sin(ph)) * Math.exp(-t / dec) + 1.2 * a * Math.exp(-t / 0.3) + 0.4 * r() * Math.exp(-t / 0.003));
    });
  },
  riser(buf, t0, {dur, vel, seed}) { // t0 is where it starts; it peaks at t0 + dur (the hit)
    const r = rng(seed);
    let a = 0, ph = 0;
    add(buf, t0, dur, (t) => {
      const p = t / dur;
      a += coef(300 * (8000 / 300) ** p) * (r() - a);
      ph += (2 * Math.PI * (200 * 6 ** p)) / SR;
      return vel * p * p * (0.9 * a + 0.15 * Math.sin(ph));
    });
  },
  subdrop(buf, t0, {dur, vel}) {
    let ph = 0;
    add(buf, t0, dur, (t) => {
      ph += (2 * Math.PI * (35 + 55 * Math.exp(-t / (dur / 3)))) / SR;
      return vel * Math.sin(ph) * Math.min(1, t / 0.005) * (1 - t / dur);
    });
  },
};
const DRUMS = new Set(['kick', 'snare', 'clap', 'hat', 'rim', 'shaker']);
const PITCHED = new Set(['bass', 'pluck', 'keys', 'bell']);
const FX = new Set(['impact', 'riser', 'subdrop']);

// ---------- score -> voices ----------
function barList(key) {
  const list = [];
  for (const part of String(key).split(',')) {
    const [a, b] = part.split('-').map((s) => Number(s.trim()));
    if (!Number.isInteger(a) || (b !== undefined && !Number.isInteger(b))) fail(`bad bar range "${key}" (use "1-4", "5" or "1-4,9-12")`);
    for (let i = a; i <= (b ?? a); i++) {
      if (i < 1 || i > bars) fail(`bar ${i} in "${key}" is outside 1–${bars}`);
      list.push(i);
    }
  }
  return list;
}
function trackSteps(tr, label) {
  const steps = new Array(bars * stepsPerBar).fill('.');
  for (const [key, val] of Object.entries(tr.bars || {})) {
    const pats = Array.isArray(val) ? val : [val];
    barList(key).forEach((bar, k) => {
      const pat = String(pats[k % pats.length]);
      const toks = DRUMS.has(tr.inst) ? [...pat.replace(/[\s|]/g, '')] : pat.split(/[\s|]+/).filter(Boolean);
      if (toks.length !== stepsPerBar) fail(`${label}: "${pat}" has ${toks.length} steps, a bar needs ${stepsPerBar}`);
      toks.forEach((tok, s) => { steps[(bar - 1) * stepsPerBar + s] = tok; });
    });
  }
  return steps;
}

const L = new Float32Array(N), R = new Float32Array(N), send = new Float32Array(N);
const kickTimes = [];
let seed = 1;
const summary = [];

function mixVoice(mono, o) {
  const g = dbToGain(o.gain), pan = Math.max(-1, Math.min(1, Number(o.pan || 0))), sendAmt = Number(o.send ?? 0.15);
  const th = ((pan + 1) * Math.PI) / 4, gl = g * Math.cos(th) * Math.SQRT2, gr = g * Math.sin(th) * Math.SQRT2;
  const duck = Number(o.duck || 0);
  let ki = 0;
  for (let i = 0; i < N; i++) {
    let v = mono[i];
    if (!v) continue;
    if (duck) {
      const t = i / SR;
      while (ki + 1 < kickTimes.length && kickTimes[ki + 1] <= t) ki++;
      const tk = kickTimes[ki];
      if (tk != null && t >= tk) v *= 1 - duck * Math.exp(-(t - tk) / 0.13) * Math.min(1, (t - tk) / 0.004 + 0.3);
    }
    L[i] += v * gl; R[i] += v * gr; send[i] += v * g * sendAmt;
  }
}

const tracks = S.tracks || [];
// Kicks first, so other tracks can duck under them.
const ordered = [...tracks.filter((t) => t.inst === 'kick'), ...tracks.filter((t) => t.inst !== 'kick')];
for (const tr of ordered) {
  const label = `track "${tr.name || tr.inst}"`;
  const play = INSTRUMENTS[tr.inst];
  if (!play || FX.has(tr.inst)) fail(`${label}: unknown instrument "${tr.inst}" (tracks use ${[...DRUMS, ...PITCHED].join(', ')}; ${[...FX].join(', ')} go in "hits")`);
  const steps = trackSteps(tr, label);
  const mono = new Float32Array(N);
  let count = 0;
  for (let i = 0; i < steps.length; i++) {
    const tok = steps[i];
    if (tok === '.' || tok === '-') continue;
    const t = stepTime(i);
    if (DRUMS.has(tr.inst)) {
      const vel = {X: 1, x: 0.8, o: 0.4, O: 0.8}[tok];
      if (vel == null) fail(`${label}: unknown step "${tok}" (use X accent, x hit, o ghost, O open hat, . rest)`);
      play(mono, t, {vel, o: tr, seed: seed++, open: tok === 'O'});
      if (tr.inst === 'kick') kickTimes.push(t);
    } else {
      let j = i + 1;
      while (j < steps.length && steps[j] === '-') j++;
      const {freqs, vel} = parseChord(tok);
      for (const freq of freqs) play(mono, t, {freq, dur: stepTime(j) - t, vel: vel / Math.sqrt(freqs.length), o: tr, seed: seed++});
    }
    count++;
  }
  kickTimes.sort((a, b) => a - b);
  mixVoice(mono, tr);
  summary.push(`${tr.name || tr.inst} (${tr.inst}): ${count} notes`);
}

const hitLines = [];
for (const h of S.hits || []) {
  const play = INSTRUMENTS[h.inst];
  if (!play) fail(`hit: unknown instrument "${h.inst}" (use ${Object.keys(INSTRUMENTS).join(', ')})`);
  const t = at(h.at);
  const len = Number(h.len ?? (h.inst === 'riser' ? barDur : h.inst === 'subdrop' ? 1.5 : 1));
  const mono = new Float32Array(N);
  const vel = Number(h.vel ?? 1);
  if (h.inst === 'riser') play(mono, t - len, {dur: len, vel, o: h, seed: seed++});
  else if (PITCHED.has(h.inst)) {
    if (!h.note) fail(`hit "${h.inst}" at ${h.at} needs a "note" (e.g. "C3+G3+C4")`);
    const {freqs} = parseChord(h.note);
    for (const freq of freqs) play(mono, t, {freq, dur: len, vel: vel / Math.sqrt(freqs.length), o: h, seed: seed++});
  } else play(mono, t, {dur: len, vel, o: h, seed: seed++, freq: 0});
  mixVoice(mono, {send: 0.25, ...h});
  hitLines.push(`${h.inst} ${h.inst === 'riser' ? `${(t - len).toFixed(3)}→` : '@ '}${t.toFixed(3)}s${typeof h.at === 'string' ? ` (${h.at})` : ''}`);
}

// ---------- reverb (Freeverb-style) ----------
const room = S.master?.room ?? 0.75, wet = S.master?.reverb ?? 0.22, damp = 0.35;
if (wet > 0) {
  const sc = SR / 44100;
  const combLens = [1116, 1188, 1277, 1356, 1422, 1491, 1557, 1617];
  const apLens = [556, 441, 341, 225];
  for (const [ch, spread] of [[L, 0], [R, 23]]) {
    const combs = combLens.map((n) => ({b: new Float32Array(Math.round((n + spread) * sc)), i: 0, f: 0}));
    const aps = apLens.map((n) => ({b: new Float32Array(Math.round((n + spread) * sc)), i: 0}));
    const fb = 0.7 + 0.28 * room;
    for (let k = 0; k < N; k++) {
      const x = send[k] * 0.015;
      let y = 0;
      for (const c of combs) {
        const o = c.b[c.i];
        c.f = o * (1 - damp) + c.f * damp;
        c.b[c.i] = x + c.f * fb;
        c.i = (c.i + 1) % c.b.length;
        y += o;
      }
      for (const a of aps) {
        const o = a.b[a.i];
        a.b[a.i] = y + o * 0.5;
        a.i = (a.i + 1) % a.b.length;
        y = o - y;
      }
      ch[k] += y * wet * 3;
    }
  }
}

// ---------- master: remove DC, fade the last 10 ms, normalise the peak, write ----------
for (const ch of [L, R]) {
  let x1 = 0, y1 = 0;
  for (let k = 0; k < N; k++) { const x = ch[k]; y1 = x - x1 + 0.9987 * y1; x1 = x; ch[k] = y1; }
}
const fadeN = Math.round(0.01 * SR);
for (let k = 0; k < fadeN && k < N; k++) { const g = k / fadeN; L[N - 1 - k] *= g; R[N - 1 - k] *= g; }
let peak = 0;
for (let k = 0; k < N; k++) {
  if (!Number.isFinite(L[k]) || !Number.isFinite(R[k])) fail('the mix produced an invalid sample (check tone settings)');
  peak = Math.max(peak, Math.abs(L[k]), Math.abs(R[k]));
}
if (peak === 0) fail('the score is silent: no tracks or hits produced sound');
const peakDb = Number(S.master?.peakDb ?? -1);
const scale = dbToGain(peakDb) / peak;
const data = Buffer.alloc(N * 4);
for (let k = 0; k < N; k++) {
  data.writeInt16LE(Math.round(Math.max(-1, Math.min(1, L[k] * scale)) * 32767), k * 4);
  data.writeInt16LE(Math.round(Math.max(-1, Math.min(1, R[k] * scale)) * 32767), k * 4 + 2);
}
const head = Buffer.alloc(44);
head.write('RIFF', 0); head.writeUInt32LE(36 + data.length, 4); head.write('WAVE', 8);
head.write('fmt ', 12); head.writeUInt32LE(16, 16); head.writeUInt16LE(1, 20); head.writeUInt16LE(2, 22);
head.writeUInt32LE(SR, 24); head.writeUInt32LE(SR * 4, 28); head.writeUInt16LE(4, 32); head.writeUInt16LE(16, 34);
head.write('data', 36); head.writeUInt32LE(data.length, 40);
fs.mkdirSync(path.dirname(out), {recursive: true});
fs.writeFileSync(out, Buffer.concat([head, data]));

const rel = (f) => path.relative(process.cwd(), f) || f;
console.log(`WROTE ${rel(out)}  ${length.toFixed(3)} s · 48 kHz stereo 16-bit · peak ${peakDb} dBFS`);
console.log(`GRID  ${bpm} BPM, ${beatsPerBar}/4, bar 1 (first downbeat) at ${lead.toFixed(3)} s, bar ${barDur.toFixed(3)} s, beat ${beatDur.toFixed(3)} s` +
  `${swing ? `, swing ${swing}` : ''}; the last bar ends at ${musicEnd.toFixed(3)} s`);
console.log(`BARS  ${Array.from({length: bars}, (_, i) => `${i + 1}@${(lead + i * barDur).toFixed(2)}`).join('  ')}`);
if (hitLines.length) console.log(`HITS  ${hitLines.join('  ·  ')}`);
console.log(`PARTS ${summary.join('  ·  ')}`);
if (length < musicEnd) console.log(`WARNING length ${length}s cuts the score before its last bar ends (${musicEnd.toFixed(3)}s)`);
console.log(`In the build: M.beatTime(n, ${bpm}, ${lead}) gives beat n in seconds. Loudness is normalised at render time.`);
