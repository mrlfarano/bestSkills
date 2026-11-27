#!/usr/bin/env node
// Small cropped stills of the live video page, for the rare case where a number from measure.mjs
// can't answer the question. Nothing is rendered; one headless Chrome seeks and clips.
//
//   node snap.mjs --video video --shot <time>[:x,y,w,h] [--shot ...] [--pad 24] [--max 480] [--thumb 320]
//
//   <time>  seconds (4.4) or a frame number with an f prefix (f132)
//   x,y,w,h the area in video pixels (a note's "area" can be pasted as-is). Padded by --pad, clamped to the frame,
//           and scaled down so the long side is at most --max px.
//   no area a whole-frame thumbnail --thumb px wide. Only for finding where something is; prefer an area.
//
// Prints one line per image: path, pixel size, frame.

import fs from 'node:fs';
import path from 'node:path';
import {parseArgs, fail, loadProject, startServer, openVideoPage} from './lib.mjs';

const args = parseArgs(process.argv.slice(2), {shot: 'list'});
if (!args.shot?.length) fail('give at least one --shot <seconds|fN>[:x,y,w,h]');
let p;
try { p = loadProject(args.video); } catch (e) { fail(e.message); }
const pad = Number(args.pad ?? 24), maxSide = Number(args.max ?? 480), thumb = Number(args.thumb ?? 320);
const outDir = path.join(p.reviewDir, 'crops');
fs.mkdirSync(outDir, {recursive: true});

const srv = await startServer(p, {port: 0});
let page;
const timer = setTimeout(() => { page?.close(); fail('timed out after 120 s'); }, 120000);
try {
  page = await openVideoPage(srv);
  const {fps, frames, width: W, height: H} = page.info;
  for (const s of args.shot) {
    const [tRaw, r] = s.split(':');
    const frame = Math.max(0, Math.min(frames - 1, /^f/i.test(tRaw) ? parseInt(tRaw.slice(1), 10) : Math.floor(parseFloat(tRaw) * fps + 1e-6)));
    if (!Number.isFinite(frame)) fail(`bad shot "${s}"`);
    let clip, kind;
    if (r) {
      const [x, y, w, h] = r.split(',').map(Number);
      if ([x, y, w, h].some((v) => !Number.isFinite(v)) || w <= 0 || h <= 0) fail(`bad area in "${s}"`);
      const x0 = Math.max(0, Math.round(x - pad)), y0 = Math.max(0, Math.round(y - pad));
      const x1 = Math.min(W, Math.round(x + w + pad)), y1 = Math.min(H, Math.round(y + h + pad));
      clip = {x: x0, y: y0, width: x1 - x0, height: y1 - y0};
      clip.scale = Math.min(1, maxSide / Math.max(clip.width, clip.height));
      kind = 'crop';
    } else {
      clip = {x: 0, y: 0, width: W, height: H, scale: Math.min(1, thumb / W)};
      kind = 'thumb';
    }
    const got = await page.seek(frame);
    const {data} = await page.send('Page.captureScreenshot', {format: 'png', clip});
    const name = kind === 'thumb' ? `f${frame}-thumb.png` : `f${frame}-${clip.x}_${clip.y}_${clip.width}x${clip.height}.png`;
    const file = path.join(outDir, name);
    fs.writeFileSync(file, Buffer.from(data, 'base64'));
    console.log(`${path.relative(process.cwd(), file)}  ${Math.round(clip.width * clip.scale)}x${Math.round(clip.height * clip.scale)}  ` +
      `f${got} (${(got / fps).toFixed(2)}s)  ${kind === 'thumb' ? 'whole-frame thumbnail' : `area x${clip.x} y${clip.y} ${clip.width}x${clip.height}`}`);
  }
  if (page.errors.length) console.log(`PAGE ERRORS ${page.errors.join(' | ')}`);
} catch (e) {
  clearTimeout(timer); page?.close(); srv.close(); fail(e.message);
}
clearTimeout(timer);
page.close();
srv.close();
process.exit(0);
