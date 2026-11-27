#!/usr/bin/env node
// Final render of an approved video-build page to MP4: every frame through window.__video.seek(),
// captured by headless Chrome, encoded with ffmpeg, then the brief's music muxed in with
// two-pass loudness normalisation.
//
//   node render.mjs [--video video] --out out/<name>.mp4 [--crf 18] [--lufs -14] [--tp -1] [--no-loudnorm]
//
// Refuses to run unless the latest review round is an approval and nothing in the video folder
// changed after it. That is the "render only when the user says approved" rule, enforced.

import {spawn, spawnSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {parseArgs, fail, loadProject, lastRound, roundFile, readJson, newestSourceChange, startServer, openVideoPage} from './lib.mjs';

const args = parseArgs(process.argv.slice(2), {'no-loudnorm': 'bool'});
let p;
try { p = loadProject(args.video); } catch (e) { fail(e.message); }
if (!args.out) fail('give --out <path>.mp4 (use the deliverable path from video.md §2 if it names one)');
const out = path.resolve(args.out);
const crf = Number(args.crf ?? 18), lufs = Number(args.lufs ?? -14), tp = Number(args.tp ?? -1);
const rel = (f) => path.relative(process.cwd(), f);

// ---- approval gate ----
const n = lastRound(p);
const rec = n ? readJson(roundFile(p, n, 'notes')) : null;
if (!rec || rec.decision !== 'approve') {
  fail(n ? `round ${n} was not an approval (${rec?.decision}). Open another review round; render only after the user approves.`
    : 'no review rounds yet. Run review.mjs and render only after the user approves.');
}
const changed = newestSourceChange(p);
if (changed.t > Date.parse(rec.submittedAt) + 2000) {
  fail(`${rel(changed.file)} changed after the approval (round ${n}, ${rec.submittedAt}). The user approved a different version: open a new review round.`);
}
if (spawnSync('ffmpeg', ['-version']).status !== 0) fail('ffmpeg not found');

// ---- frames ----
fs.mkdirSync(path.dirname(out), {recursive: true});
const tmpVideo = path.join(p.reviewDir, 'render-video-only.mp4');
const srv = await startServer(p, {port: 0});
let page;
try { page = await openVideoPage(srv); } catch (e) { srv.close(); fail(e.message); }
const {fps, frames, width, height, duration, music} = page.info;
if (page.info.audio?.error) console.log(`WARNING music: ${page.info.audio.error}`);
console.log(`RENDER ${width}x${height} @ ${fps} fps, ${frames} frames (${duration}s), approved in round ${n}`);

const enc = spawn('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'png', '-i', '-',
  '-c:v', 'libx264', '-preset', 'slow', '-crf', String(crf), '-pix_fmt', 'yuv420p', '-r', String(fps), '-movflags', '+faststart', tmpVideo],
  {stdio: ['pipe', 'inherit', 'inherit']});
const encDone = new Promise((r) => enc.on('exit', r));
const t0 = Date.now();
let nextReport = 0.1;
try {
  for (let f = 0; f < frames; f++) {
    const got = await page.seek(f);
    if (got !== f) throw new Error(`asked for frame ${f}, page drew ${got}`);
    const {data} = await page.send('Page.captureScreenshot', {format: 'png', clip: {x: 0, y: 0, width, height, scale: 1}, optimizeForSpeed: true});
    if (!enc.stdin.write(Buffer.from(data, 'base64'))) await new Promise((r) => enc.stdin.once('drain', r));
    if ((f + 1) / frames >= nextReport) {
      console.log(`  ${Math.round(((f + 1) / frames) * 100)}% (${f + 1}/${frames}, ${((Date.now() - t0) / 1000).toFixed(0)}s)`);
      nextReport += 0.1;
    }
  }
} catch (e) {
  enc.stdin.destroy(); page.close(); srv.close(); fail(`frame capture failed: ${e.message}`);
}
enc.stdin.end();
const encCode = await encDone;
const pageErrors = page.errors.slice();
page.close();
srv.close();
if (encCode !== 0) fail('ffmpeg encode failed (see above)');
if (pageErrors.length) console.log(`WARNING page errors during render: ${pageErrors.join(' | ')}`);

// ---- music ----
const musicFile = music?.src ? path.resolve(p.videoDir, music.src) : null;
if (!musicFile) {
  fs.renameSync(tmpVideo, out);
  console.log('NOTE no music in VIDEO.music: rendered silent');
} else {
  if (!fs.existsSync(musicFile)) fail(`music file missing: ${musicFile}`);
  const offset = Number(music.offset || 0);
  let af = 'aresample=48000';
  if (!args['no-loudnorm']) {
    const target = `I=${lufs}:TP=${tp}:LRA=11`;
    const pass1 = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-ss', String(offset), '-t', String(duration), '-i', musicFile,
      '-af', `loudnorm=${target}:print_format=json`, '-f', 'null', '-'], {encoding: 'utf8'});
    const m = /\{[^{}]*"input_i"[^{}]*\}/s.exec(pass1.stderr || '');
    if (!m) fail(`loudness analysis failed:\n${(pass1.stderr || '').slice(-600)}`);
    const L = JSON.parse(m[0]);
    af = `loudnorm=${target}:measured_I=${L.input_i}:measured_TP=${L.input_tp}:measured_LRA=${L.input_lra}:` +
      `measured_thresh=${L.input_thresh}:offset=${L.target_offset}:linear=true,aresample=48000`;
  }
  const mux = spawnSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', tmpVideo, '-ss', String(offset), '-t', String(duration), '-i', musicFile,
    '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-af', af, '-c:a', 'aac', '-b:a', '320k', '-t', String(duration), '-movflags', '+faststart', out],
    {encoding: 'utf8'});
  if (mux.status !== 0) fail(`mux failed:\n${mux.stderr}`);
  fs.rmSync(tmpVideo, {force: true});
}

// ---- verify ----
const probe = JSON.parse(spawnSync('ffprobe', ['-v', 'error', '-show_entries',
  'format=duration,size:stream=codec_type,codec_name,width,height,r_frame_rate,nb_frames', '-of', 'json', out], {encoding: 'utf8'}).stdout || '{}');
const v = probe.streams?.find((s) => s.codec_type === 'video');
const a = probe.streams?.find((s) => s.codec_type === 'audio');
console.log(`DONE ${rel(out)}  ${(Number(probe.format?.size || 0) / 1e6).toFixed(1)} MB  ${Number(probe.format?.duration || 0).toFixed(3)}s`);
console.log(`  video ${v?.codec_name} ${v?.width}x${v?.height} ${v?.r_frame_rate} fps, ${v?.nb_frames} frames (expected ${frames})`);
if (a) {
  const r128 = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-i', out, '-map', '0:a', '-af', 'ebur128=peak=true', '-f', 'null', '-'], {encoding: 'utf8'}).stderr || '';
  const I = /I:\s+(-?[\d.]+) LUFS/.exec(r128.slice(r128.lastIndexOf('Summary')))?.[1];
  const P = /Peak:\s+(-?[\d.]+) dBFS/.exec(r128.slice(r128.lastIndexOf('Summary')))?.[1];
  console.log(`  audio ${a.codec_name}, integrated ${I} LUFS, true peak ${P} dBTP`);
}
fs.writeFileSync(path.join(p.reviewDir, 'render.json'), JSON.stringify({out: rel(out), approvedRound: n, renderedAt: new Date().toISOString(),
  frames, fps, width, height}, null, 2));
process.exit(0);
