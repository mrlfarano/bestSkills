#!/usr/bin/env node
// Screenshot a page chapter-by-chapter at one or more viewports and dump layout metrics.
// Drives local Chrome over the DevTools protocol directly, so it needs no npm deps.
// Usage: node shoot.mjs <url|file.html> <outDir> [WxH ...]   (default 1280x800)
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [target, outDir, ...sizes] = process.argv.slice(2);
if (!target || !outDir) {
  console.error('usage: node shoot.mjs <url|file.html> <outDir> [WxH ...]');
  process.exit(1);
}
const url = /^https?:/.test(target) ? target : pathToFileURL(resolve(target)).href;
const viewports = (sizes.length ? sizes : ['1280x800']).map((s) => s.split('x').map(Number));
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const profile = mkdtempSync(join(tmpdir(), 'shoot-'));
const chrome = spawn(
  CHROME,
  ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--hide-scrollbars', '--no-first-run', 'about:blank'],
  { stdio: 'ignore' },
);
const cleanup = () => {
  chrome.kill();
  try { rmSync(profile, { recursive: true, force: true }); } catch {} // Chrome may still hold files; it's tmp
};
process.on('exit', cleanup);

let port;
for (let i = 0; i < 100 && !port; i++) {
  await sleep(100);
  const f = join(profile, 'DevToolsActivePort');
  if (existsSync(f)) port = readFileSync(f, 'utf8').split('\n')[0];
}
if (!port) throw new Error(`Chrome did not start (set CHROME=/path/to/chrome)`);

const { webSocketDebuggerUrl } = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })).json();
const ws = new WebSocket(webSocketDebuggerUrl);
await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });

let seq = 0;
const pending = new Map();
const waiters = [];
ws.onmessage = (e) => {
  const m = JSON.parse(e.data);
  if (m.id) {
    const p = pending.get(m.id);
    pending.delete(m.id);
    m.error ? p.j(new Error(`${p.method}: ${m.error.message}`)) : p.r(m.result);
  } else {
    for (const w of waiters.filter((w) => w.method === m.method)) { waiters.splice(waiters.indexOf(w), 1); w.r(m.params); }
  }
};
const send = (method, params = {}) => new Promise((r, j) => {
  pending.set(++seq, { r, j, method });
  ws.send(JSON.stringify({ id: seq, method, params }));
});
const once = (method) => new Promise((r) => waiters.push({ method, r }));
const evaluate = async (expression) => {
  const { result, exceptionDetails } = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
  return result.value;
};

// Runs in the page. Section contract from brief.md: section#ch-N[data-chapter] + labeled film-burn dividers.
const METRICS = `(() => {
  const vw = document.documentElement.clientWidth;
  const name = (el) => el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') +
    [...el.classList].slice(0, 3).map((c) => '.' + c).join('');
  const shown = (el) => { const s = getComputedStyle(el); const r = el.getBoundingClientRect();
    return s.display !== 'none' && s.visibility !== 'hidden' && +s.opacity !== 0 && r.width > 0 && r.height > 0; };
  const all = [...document.body.querySelectorAll('*')];
  const textEls = all.filter((el) => [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && shown(el));
  const scrollWidth = document.documentElement.scrollWidth;
  const sections = [...document.querySelectorAll('section[id^="ch-"]')].map((s) => {
    const r = s.getBoundingClientRect();
    return { id: s.id, chapter: s.dataset.chapter ?? null, top: Math.round(r.top + scrollY), height: Math.round(r.height) };
  });
  const small = textEls.map((el) => ({ el, px: parseFloat(getComputedStyle(el).fontSize) })).filter((t) => t.px < 12);
  return {
    viewportWidth: vw,
    scrollWidth,
    horizontalOverflow: scrollWidth > vw,
    overflowOffenders: scrollWidth > vw
      ? all.filter((el) => el.getBoundingClientRect().right > vw + 1 && shown(el)).slice(0, 10)
          .map((el) => ({ el: name(el), right: Math.round(el.getBoundingClientRect().right) }))
      : [],
    docHeight: document.documentElement.scrollHeight,
    sections,
    dividerLabels: textEls.map((el) => el.textContent.trim()).filter((t) => /→.*·.*→/.test(t)),
    minFontPx: Math.min(...textEls.map((el) => parseFloat(getComputedStyle(el).fontSize))),
    textUnder12px: small.slice(0, 10).map((t) => ({ el: name(t.el), px: t.px, text: t.el.textContent.trim().slice(0, 40) })),
    smallTapTargets: [...document.querySelectorAll('a, button, [role=button], input, select, summary')]
      .filter(shown).map((el) => ({ el: name(el), r: el.getBoundingClientRect() }))
      .filter((t) => t.r.width < 44 || t.r.height < 44).slice(0, 10)
      .map((t) => ({ el: t.el, w: Math.round(t.r.width), h: Math.round(t.r.height) })),
  };
})()`;

// Runs in the page, per frame. Collects visible text in the viewport (stashed on window for MEASURE)
// and flags text-on-text overlaps and text clipped by an overflow container.
const SCAN = `(() => {
  const vw = innerWidth, vh = innerHeight;
  const name = (el) => el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') +
    [...el.classList].slice(0, 3).map((c) => '.' + c).join('');
  // Canvas resolves any CSS color (oklch, color-mix, ...) to sRGB.
  const cx = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true });
  const rgba = (c) => { cx.clearRect(0, 0, 1, 1); cx.fillStyle = '#000'; cx.fillStyle = c; cx.fillRect(0, 0, 1, 1);
    const d = cx.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
  const items = [];
  for (const el of document.body.querySelectorAll('*')) {
    const nodes = [...el.childNodes].filter((n) => n.nodeType === 3 && /[\\p{L}\\p{N}]/u.test(n.textContent)); // skip "|", "//"
    if (!nodes.length) continue;
    const s = getComputedStyle(el);
    if (s.display === 'none' || s.visibility === 'hidden') continue;
    let opacity = 1;
    for (let a = el; a; a = a.parentElement) opacity *= +getComputedStyle(a).opacity;
    if (opacity < 0.05) continue; // not revealed yet
    const range = document.createRange();
    const rects = nodes.flatMap((n) => { range.selectNodeContents(n); return [...range.getClientRects()]; }).filter((r) => r.width && r.height);
    if (!rects.length) continue;
    const full = { l: Math.min(...rects.map((r) => r.left)), t: Math.min(...rects.map((r) => r.top)),
      r: Math.max(...rects.map((r) => r.right)), b: Math.max(...rects.map((r) => r.bottom)) };
    const x = Math.max(0, Math.floor(full.l)), y = Math.max(0, Math.floor(full.t));
    const w = Math.min(vw, Math.ceil(full.r)) - x, h = Math.min(vh, Math.ceil(full.b)) - y;
    if (w < 2 || h < 2) continue; // off-screen this frame
    let clippedBy = null;
    for (let a = el; a && a !== document.body; a = a.parentElement) {
      const o = getComputedStyle(a);
      if (o.overflowX === 'visible' && o.overflowY === 'visible') continue;
      const ar = a.getBoundingClientRect();
      if (full.l < ar.left - 1 || full.r > ar.right + 1 || full.t < ar.top - 1 || full.b > ar.bottom + 1) clippedBy = name(a);
      break;
    }
    const px = parseFloat(s.fontSize), weight = +s.fontWeight;
    items.push({ node: el, el: name(el), text: el.textContent.trim().replace(/\\s+/g, ' ').slice(0, 50),
      rect: [x, y, w, h], color: rgba(s.webkitTextFillColor || s.color), opacity, px,
      large: px >= 24 || (px >= 18.66 && weight >= 700), shadow: s.textShadow !== 'none', clippedBy });
  }
  const overlaps = [];
  for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) {
    const a = items[i], b = items[j];
    if (a.node.contains(b.node) || b.node.contains(a.node)) continue;
    const ix = Math.min(a.rect[0] + a.rect[2], b.rect[0] + b.rect[2]) - Math.max(a.rect[0], b.rect[0]);
    const iy = Math.min(a.rect[1] + a.rect[3], b.rect[1] + b.rect[3]) - Math.max(a.rect[1], b.rect[1]);
    if (ix > 0 && iy > 0 && ix * iy > 0.2 * Math.min(a.rect[2] * a.rect[3], b.rect[2] * b.rect[3]))
      overlaps.push({ a: a.el, aText: a.text, b: b.el, bText: b.text });
  }
  window.__shootText = items.filter((t) => t.color[3] > 0); // alpha 0 = gradient/clip text, can't measure
  return {
    overlaps: overlaps.slice(0, 15),
    clipped: items.filter((t) => t.clippedBy).slice(0, 15).map(({ el, text, clippedBy }) => ({ el, text, clippedBy })),
    unmeasurable: items.filter((t) => t.color[3] === 0).slice(0, 15).map(({ el, text }) => ({ el, text })),
  };
})()`;

// Hide all text so the next screenshot shows only what's behind it.
const HIDE_TEXT = `<style id="__shoot_hide">*, *::before, *::after { color: transparent !important;
  -webkit-text-fill-color: transparent !important; text-shadow: none !important;
  -webkit-text-stroke-color: transparent !important; text-decoration-color: transparent !important; }</style>`;

// Runs in the page with the text-hidden screenshot: WCAG contrast of each SCAN item against the real
// pixels behind it (footage, gradients, grain). 10th-percentile pixel = near-worst case, robust to noise.
const MEASURE = (png) => `(async () => {
  const bytes = Uint8Array.from(atob(${JSON.stringify(png)}), (c) => c.charCodeAt(0));
  const bmp = await createImageBitmap(new Blob([bytes], { type: 'image/png' }));
  const ctx = new OffscreenCanvas(bmp.width, bmp.height).getContext('2d');
  ctx.drawImage(bmp, 0, 0);
  const lin = (v) => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  const lum = (r, g, b) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  const out = [];
  for (const t of window.__shootText) {
    const [x, y, w, h] = t.rect;
    const d = ctx.getImageData(x, y, w, h).data;
    const step = Math.max(1, Math.floor(Math.sqrt((w * h) / 400)));
    const a = t.color[3] * t.opacity;
    const ratios = [];
    for (let yy = 0; yy < h; yy += step) for (let xx = 0; xx < w; xx += step) {
      const k = (yy * w + xx) * 4;
      const bg = [d[k], d[k + 1], d[k + 2]];
      const fg = t.color.slice(0, 3).map((c, i) => c * a + bg[i] * (1 - a));
      const L1 = lum(...fg), L2 = lum(...bg);
      ratios.push((Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05));
    }
    ratios.sort((p, q) => p - q);
    const ratio = ratios[Math.floor(ratios.length * 0.1)];
    const need = t.large ? 3 : 4.5;
    if (ratio < need) out.push({ el: t.el, text: t.text, ratio: +ratio.toFixed(2), need, px: t.px,
      opacity: +t.opacity.toFixed(2), shadow: t.shadow, rect: t.rect });
  }
  return out.sort((p, q) => p.ratio - q.ratio).slice(0, 20);
})()`;

await send('Page.enable');
const report = { url, viewports: {} };
for (const [w, h] of viewports) {
  const mobile = w < 768;
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile });
  await send('Emulation.setTouchEmulationEnabled', { enabled: mobile });
  const loaded = once('Page.loadEventFired');
  await send('Page.navigate', { url });
  await loaded;
  await evaluate('document.fonts.ready.then(() => true)');
  await sleep(1500); // hydration, preloader, intro animations

  const m = await evaluate(METRICS);
  const dir = join(outDir, `${w}x${h}`);
  mkdirSync(dir, { recursive: true });

  // Frames: top of each chapter, plus middle and end of tall (pinned/scrubbed) ones.
  // No section contract → fall back to one frame per viewport height.
  const shots = [];
  const blocks = m.sections.length ? m.sections : [{ id: 'page', top: 0, height: m.docHeight }];
  for (const s of blocks) {
    const stops = m.sections.length
      ? [s.top, ...(s.height > h * 1.5 ? [s.top + (s.height - h) / 2, s.top + s.height - h] : [])]
      : Array.from({ length: Math.min(40, Math.ceil(s.height / h)) }, (_, i) => i * h);
    stops.forEach((y, i) => shots.push({ name: `${s.id}-${String(i + 1).padStart(2, '0')}`, y: Math.round(y) }));
  }
  let cur = 0;
  m.frames = [];
  // Persistent HUD repeats in every frame, so roll issues up per viewport: first frame seen,
  // and lowest contrast seen.
  const worst = new Map();
  const overlaps = new Map();
  const clipped = new Map();
  for (const s of shots) {
    // Step through intermediate positions so scroll-triggered reveals fire.
    for (let y = cur; Math.abs(s.y - y) > h; y += Math.sign(s.y - y) * h) {
      await evaluate(`scrollTo(0, ${y})`);
      await sleep(60);
    }
    await evaluate(`scrollTo(0, ${s.y})`);
    cur = s.y;
    await sleep(800);
    const png = join(dir, `${s.name}.png`);
    const { data } = await send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(png, Buffer.from(data, 'base64'));

    const text = await evaluate(SCAN);
    await evaluate(`document.head.insertAdjacentHTML('beforeend', ${JSON.stringify(HIDE_TEXT)})`);
    await sleep(50);
    const { data: bg } = await send('Page.captureScreenshot', { format: 'png' });
    await evaluate(`document.getElementById('__shoot_hide').remove()`);
    text.lowContrast = await evaluate(MEASURE(bg));
    for (const c of text.lowContrast) {
      const key = `${c.el}|${c.text}`;
      if (!worst.has(key) || worst.get(key).ratio > c.ratio) worst.set(key, { ...c, frame: png });
    }
    for (const o of text.overlaps) { const k = `${o.a}|${o.aText}|${o.b}|${o.bText}`; if (!overlaps.has(k)) overlaps.set(k, { ...o, frame: png }); }
    for (const c of text.clipped) { const k = `${c.el}|${c.text}`; if (!clipped.has(k)) clipped.set(k, { ...c, frame: png }); }
    m.frames.push({ png, ...text });
  }
  m.lowContrast = [...worst.values()].sort((p, q) => p.ratio - q.ratio);
  m.textOverlaps = [...overlaps.values()];
  m.clippedText = [...clipped.values()];
  report.viewports[`${w}x${h}`] = m;
  console.log(`${w}x${h}: ${m.sections.length} sections, ${shots.length} frames, overflow=${m.horizontalOverflow}, ` +
    `minFont=${m.minFontPx}px, smallTaps=${m.smallTapTargets.length}, lowContrast=${m.lowContrast.length}, ` +
    `textOverlaps=${m.textOverlaps.length}, clippedText=${m.clippedText.length}`);
}
writeFileSync(join(outDir, 'metrics.json'), JSON.stringify(report, null, 2));
console.log(`→ ${join(outDir, 'metrics.json')}`);
process.exit(0);
