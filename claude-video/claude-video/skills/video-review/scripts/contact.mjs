#!/usr/bin/env node
// One contact sheet of the whole video: a small still from every second, tiled into a single image with the
// timecode, frame and beat under each tile, so the whole video can be checked from one picture.
// Nothing is rendered to video; one headless Chrome seeks the live page.
//
//   node contact.mjs [--video video] [--every 1] [--width 320] [--cols N] [--max-tiles 60]
//
//   --every      seconds between tiles (default 1). Raised automatically if the sheet would pass --max-tiles.
//   --width      tile width in px (default 320 for landscape, 180 for portrait)
//   --cols       columns (default: chosen so the sheet is roughly 16:10)
//
// The last frame is always included. The first tile of each new beat gets a coloured edge.
// Prints the PNG path (video/.review/contact-sheet.png).

import fs from 'node:fs';
import path from 'node:path';
import {parseArgs, fail, loadProject, startServer, openVideoPage, timecode} from './lib.mjs';

const args = parseArgs(process.argv.slice(2));
let p;
try { p = loadProject(args.video); } catch (e) { fail(e.message); }

const srv = await startServer(p, {port: 0});
let page;
const timer = setTimeout(() => { page?.close(); fail('timed out after 300 s'); }, 300000);
try {
  page = await openVideoPage(srv);
  const {fps, frames, width: W, height: H, beats = [], duration, title} = page.info;
  const maxTiles = Number(args['max-tiles'] ?? 60);
  let every = Number(args.every ?? 1);
  const note = [];
  if (duration / every > maxTiles) {
    every = Math.ceil((duration / maxTiles) * 10) / 10;
    note.push(`every ${every}s to stay within ${maxTiles} tiles`);
  }
  const list = [];
  for (let t = 0; t < duration - 1e-6; t += every) list.push(Math.min(frames - 1, Math.round(t * fps)));
  if (list.at(-1) !== frames - 1) list.push(frames - 1);
  const uniq = [...new Set(list)];

  const tileW = Number(args.width ?? (W >= H ? 320 : 180));
  const tileH = Math.round((H / W) * tileW);
  const labelH = 22, gap = 8, headH = 34;
  const cols = Number(args.cols) || Math.max(3, Math.min(10, Math.round(Math.sqrt((uniq.length * (tileH + labelH) * 1.6) / tileW))));
  const rows = Math.ceil(uniq.length / cols);
  const sheetW = gap + cols * (tileW + gap);
  const sheetH = headH + gap + rows * (tileH + labelH + gap);

  const beatAt = (t) => beats.find((b) => t >= b.start && t < b.end) || beats.at(-1) || null;
  const tiles = [];
  let prevBeat = null;
  for (const f of uniq) {
    await page.seek(f);
    const {data} = await page.send('Page.captureScreenshot', {format: 'jpeg', quality: 85, clip: {x: 0, y: 0, width: W, height: H, scale: tileW / W}});
    const b = beatAt(f / fps);
    tiles.push({f, data, beat: b, cut: !!b && b.id !== prevBeat});
    prevBeat = b?.id ?? null;
  }
  const errors = page.errors.slice();

  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>
    html, body { margin: 0; background: #1b1b1d; color: #d9d7d2; font: 12px/1.2 ui-monospace, Menlo, Consolas, monospace; }
    header { height: ${headH}px; display: flex; align-items: center; padding: 0 ${gap}px; font-size: 14px; color: #f2f0ea; }
    main { display: grid; grid-template-columns: repeat(${cols}, ${tileW}px); gap: ${gap}px; padding: ${gap}px; padding-top: 0; }
    figure { margin: 0; }
    img { display: block; width: ${tileW}px; height: ${tileH}px; outline: 1px solid #333; }
    .cut img { outline: 3px solid #e8a33d; outline-offset: -1px; }
    figcaption { height: ${labelH}px; display: flex; align-items: center; gap: 8px; white-space: nowrap; overflow: hidden; }
    figcaption b { color: #f2f0ea; font-weight: 600; }
    .cut figcaption span { color: #e8a33d; }
  </style></head><body>
  <header>${esc(title || 'video')} · ${W}×${H} @ ${fps} fps · ${duration}s · one tile every ${every}s · orange edge = first tile of a beat</header>
  <main>${tiles.map((x) => `<figure class="${x.cut ? 'cut' : ''}"><img src="data:image/jpeg;base64,${x.data}">
    <figcaption><b>${timecode(x.f, fps)}</b> f${x.f}${x.beat ? ` <span>beat ${esc(x.beat.id)}${x.beat.label ? ' ' + esc(x.beat.label) : ''}</span>` : ''}</figcaption></figure>`).join('')}</main>
  </body></html>`;

  const {frameTree} = await page.send('Page.getFrameTree');
  await page.send('Emulation.setDeviceMetricsOverride', {width: sheetW, height: sheetH, deviceScaleFactor: 1, mobile: false});
  await page.send('Page.setDocumentContent', {frameId: frameTree.frame.id, html});
  await page.evaluate('Promise.all([...document.images].map((i) => i.decode().catch(() => {}))).then(() => true)');
  const {data} = await page.send('Page.captureScreenshot', {format: 'png', clip: {x: 0, y: 0, width: sheetW, height: sheetH, scale: 1}});
  const file = path.join(p.reviewDir, 'contact-sheet.png');
  fs.writeFileSync(file, Buffer.from(data, 'base64'));
  console.log(`CONTACT ${path.relative(process.cwd(), file)}  ${sheetW}x${sheetH}  ${tiles.length} tiles (${cols}×${rows}), ` +
    `one every ${every}s${note.length ? ` (${note.join('; ')})` : ''}, last tile = last frame f${frames - 1}`);
  if (errors.length) console.log(`PAGE ERRORS ${errors.join(' | ')}`);
} catch (e) {
  clearTimeout(timer); page?.close(); srv.close(); fail(e.message);
}
clearTimeout(timer);
page.close();
srv.close();
process.exit(0);
