// Shared plumbing for the video-review skill. Zero dependencies (Node 22+: global fetch + WebSocket).
//
// The video is a video-build page: <video-dir>/index.html defines window.VIDEO and, opened with
// ?measure, exposes window.__video = {seek(t), frame, fps, frames, duration, width, height, beats, audio}
// with the stage drawn 1:1 at the top-left. Review data lives in <video-dir>/.review/.

import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';

export const SKILL_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const VIEWER = path.join(SKILL_DIR, 'assets', 'viewer.html');
const BUILD_TEMPLATES = path.resolve(SKILL_DIR, '..', 'video-build', 'templates');
const SHARED = new Set(['/player.js', '/motion.js']);

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.map': 'application/json',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif',
  '.webp': 'image/webp', '.avif': 'image/avif', '.ico': 'image/x-icon',
  '.woff': 'font/woff', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.otf': 'font/otf',
  '.mp4': 'video/mp4', '.webm': 'video/webm', '.mov': 'video/quicktime',
  '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.m4a': 'audio/mp4', '.aac': 'audio/aac', '.ogg': 'audio/ogg', '.flac': 'audio/flac',
  '.glb': 'model/gltf-binary', '.gltf': 'model/gltf+json', '.hdr': 'application/octet-stream', '.txt': 'text/plain; charset=utf-8',
};

export function parseArgs(argv, spec = {}) {
  const out = {_: []};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith('--')) { out._.push(a); continue; }
    const eq = a.indexOf('=');
    const k = eq > 0 ? a.slice(2, eq) : a.slice(2);
    const inline = eq > 0 ? a.slice(eq + 1) : undefined;
    if (spec[k] === 'bool') { out[k] = inline === undefined ? true : inline !== 'false'; continue; }
    const v = inline ?? argv[++i];
    if (spec[k] === 'list') (out[k] ??= []).push(v); else out[k] = v;
  }
  return out;
}

export const fail = (msg) => { console.log(`ERROR ${msg}`); process.exit(1); };

// ---------- project ----------

export function loadProject(videoDirArg) {
  const videoDir = path.resolve(videoDirArg || 'video');
  if (!fs.existsSync(path.join(videoDir, 'index.html'))) {
    throw new Error(`No ${path.join(videoDir, 'index.html')}. Pass --video <dir> (the folder video-build made).`);
  }
  const reviewDir = path.join(videoDir, '.review');
  const roundsDir = path.join(reviewDir, 'rounds');
  fs.mkdirSync(roundsDir, {recursive: true});
  return {videoDir, reviewDir, roundsDir, projectDir: path.dirname(videoDir)};
}

const pad2 = (n) => String(n).padStart(2, '0');
export const roundFile = (p, round, kind) => path.join(p.roundsDir, `round-${pad2(round)}.${kind}.json`);
export const readJson = (file) => { try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return null; } };

export function lastRound(p) {
  let max = 0;
  for (const f of fs.readdirSync(p.roundsDir)) {
    const m = /^round-(\d+)\.notes\.json$/.exec(f);
    if (m) max = Math.max(max, Number(m[1]));
  }
  return max;
}

export function timecode(frame, fps) {
  if (frame == null) return 'whole video';
  const s = Math.floor(frame / fps);
  return `${Math.floor(s / 60)}:${pad2(s % 60)}.${pad2(frame - s * fps)}`;
}

/** Newest modification time of the video's source files (ignores dot-folders such as .review and .measure). */
export function newestSourceChange(p) {
  let newest = {t: 0, file: null};
  const walk = (dir) => {
    for (const e of fs.readdirSync(dir, {withFileTypes: true})) {
      if (e.name.startsWith('.')) continue;
      const f = path.join(dir, e.name);
      if (e.isDirectory()) walk(f);
      else { const t = fs.statSync(f).mtimeMs; if (t > newest.t) newest = {t, file: f}; }
    }
  };
  walk(p.videoDir);
  return newest;
}

/** Normalise notes submitted by the viewer: sort by time, renumber, attach beat info. */
export function finaliseNotes(round, payload) {
  const fps = Number(payload.fps) || 30;
  const beats = Array.isArray(payload.beats) ? payload.beats : [];
  const beatAt = (t) => beats.find((b) => t >= b.start && t < b.end) || (t >= (beats.at(-1)?.start ?? Infinity) ? beats.at(-1) : null);
  const notes = (payload.notes || [])
    .filter((n) => String(n.text || '').trim())
    .map((n) => ({frame: Number.isFinite(n.frame) ? Math.round(n.frame) : null, text: String(n.text).trim(),
      region: n.region && n.region.w > 0 && n.region.h > 0
        ? {x: Math.round(n.region.x), y: Math.round(n.region.y), w: Math.round(n.region.w), h: Math.round(n.region.h)} : null}))
    .sort((a, b) => (a.frame ?? -1) - (b.frame ?? -1))
    .map((n, i) => {
      const t = n.frame == null ? null : +(n.frame / fps).toFixed(3);
      const b = t == null ? null : beatAt(t);
      return {id: `n${i + 1}`, frame: n.frame, t, time: timecode(n.frame, fps),
        beat: b ? String(b.id) : null, beatLabel: b?.label || null, beatTime: b ? +(t - b.start).toFixed(3) : null,
        region: n.region, text: n.text};
    });
  return {round, decision: payload.decision === 'approve' && notes.length === 0 ? 'approve' : 'changes', source: 'viewer',
    submittedAt: new Date().toISOString(), fps, size: {width: payload.width, height: payload.height}, duration: payload.duration, notes};
}

// ---------- HTTP server: viewer at /, the video at /video/ ----------

function send(res, status, body, type = 'text/plain; charset=utf-8') {
  res.writeHead(status, {'Content-Type': type, 'Cache-Control': 'no-store'});
  res.end(body);
}
const sendJson = (res, obj, status = 200) => send(res, status, JSON.stringify(obj), MIME['.json']);

function serveFile(req, res, root, rel) {
  if (rel.endsWith('/')) rel += 'index.html';
  let file = path.resolve(root, '.' + path.posix.normalize('/' + rel));
  if (file !== root && !file.startsWith(root + path.sep)) return send(res, 403, 'forbidden');
  // player.js and motion.js live in video-build's templates unless the video folder has its own copy.
  if (SHARED.has(rel) && !fs.existsSync(file)) file = path.join(BUILD_TEMPLATES, rel);
  let stat;
  try { stat = fs.statSync(file); } catch { return send(res, 404, 'not found: ' + rel); }
  if (!stat.isFile()) return send(res, 404, 'not found: ' + rel);
  const size = stat.size;
  const headers = {'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream', 'Accept-Ranges': 'bytes', 'Cache-Control': 'no-store'};
  const m = /bytes=(\d*)-(\d*)/.exec(req.headers.range || ''); // Range: Chrome needs it to seek audio
  if (m) {
    const start = m[1] ? Number(m[1]) : size - Number(m[2]);
    const end = m[1] && m[2] ? Math.min(Number(m[2]), size - 1) : size - 1;
    if (start >= size || start > end) { res.writeHead(416, {'Content-Range': `bytes */${size}`}); return res.end(); }
    res.writeHead(206, {...headers, 'Content-Range': `bytes ${start}-${end}/${size}`, 'Content-Length': end - start + 1});
    return req.method === 'HEAD' ? res.end() : fs.createReadStream(file, {start, end}).pipe(res);
  }
  res.writeHead(200, {...headers, 'Content-Length': size});
  return req.method === 'HEAD' ? res.end() : fs.createReadStream(file).pipe(res);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (c) => { data += c; if (data.length > 5e6) reject(new Error('body too large')); });
    req.on('end', () => { try { resolve(JSON.parse(data || '{}')); } catch (e) { reject(e); } });
  });
}

/**
 * opts: {port, round, onSubmit(record)}  — without onSubmit the server is read-only (used for crops and renders).
 */
export function startServer(p, opts = {}) {
  const round = opts.round ?? lastRound(p) + 1;
  let lastClientPing = 0;
  let submitted = false;

  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://x');
    const route = decodeURIComponent(url.pathname);
    try {
      if (route === '/' || route === '/index.html') return send(res, 200, fs.readFileSync(VIEWER), MIME['.html']);
      if (route === '/video') { res.writeHead(302, {Location: '/video/'}); return res.end(); }
      if (route.startsWith('/video/')) return serveFile(req, res, p.videoDir, route.slice('/video'.length));
      if (route === '/__review/ping') {
        if (url.searchParams.get('client')) lastClientPing = Date.now();
        return sendJson(res, {app: 'video-review', round, accepting: !!opts.onSubmit && !submitted});
      }
      if (route === '/__review/state') {
        const prev = round > 1 ? readJson(roundFile(p, round - 1, 'changes')) : null;
        const prevNotes = round > 1 ? readJson(roundFile(p, round - 1, 'notes')) : null;
        const draft = readJson(path.join(p.reviewDir, 'draft.json'));
        return sendJson(res, {round, previous: prev, previousNotes: prevNotes, interactive: !!opts.onSubmit,
          draft: draft && draft.round === round ? draft : null});
      }
      if (req.method === 'POST' && route === '/__review/draft') {
        const body = await readBody(req);
        fs.writeFileSync(path.join(p.reviewDir, 'draft.json'), JSON.stringify({round, notes: body.notes || []}, null, 2));
        return sendJson(res, {ok: true});
      }
      if (req.method === 'POST' && route === '/__review/submit') {
        if (!opts.onSubmit) return sendJson(res, {ok: false, error: 'this server is read-only'}, 400);
        if (submitted) return sendJson(res, {ok: false, error: 'already submitted'}, 409);
        const record = finaliseNotes(round, await readBody(req));
        fs.writeFileSync(roundFile(p, round, 'notes'), JSON.stringify(record, null, 2));
        fs.rmSync(path.join(p.reviewDir, 'draft.json'), {force: true});
        submitted = true;
        sendJson(res, {ok: true, decision: record.decision, count: record.notes.length});
        setTimeout(() => opts.onSubmit(record), 150);
        return;
      }
      if (req.method === 'POST' && route === '/__review/shutdown') {
        sendJson(res, {ok: true});
        setTimeout(() => { server.close(); process.exit(0); }, 50);
        return;
      }
      send(res, 404, 'not found');
    } catch (e) {
      send(res, 500, String(e?.stack || e));
    }
  });

  return new Promise((resolve, reject) => {
    const listen = (port, left) => {
      server.once('error', (e) => (e.code === 'EADDRINUSE' && left > 0 ? listen(port + 1, left - 1) : reject(e)));
      server.listen(port, '127.0.0.1', () => {
        const actual = server.address().port;
        resolve({round, port: actual, url: `http://localhost:${actual}/`,
          clientSeenSince: (t) => lastClientPing >= t, close: () => server.close()});
      });
    };
    listen(opts.port ?? 0, opts.port ? 10 : 0);
  });
}

/** Ask a review server still running on this port to exit. Returns true if one was there. */
export async function stopRunningServer(port) {
  try {
    const j = await (await fetch(`http://127.0.0.1:${port}/__review/ping`, {signal: AbortSignal.timeout(800)})).json();
    if (j.app !== 'video-review') return false;
    await fetch(`http://127.0.0.1:${port}/__review/shutdown`, {method: 'POST'}).catch(() => {});
    await new Promise((r) => setTimeout(r, 400));
    return true;
  } catch { return false; }
}

// ---------- headless Chrome over the DevTools protocol ----------

function findChrome() {
  return [process.env.CHROME_PATH,
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser',
    process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, 'Google', 'Chrome', 'Application', 'chrome.exe'),
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  ].find((x) => x && fs.existsSync(x));
}

/**
 * Open <server>/video/index.html?measure in headless Chrome at exactly width×height and wait for window.__video.
 * Returns {send, evaluate, info, seek(frame), close}.
 */
export async function openVideoPage(srv) {
  const chromePath = findChrome();
  if (!chromePath) throw new Error('No Chrome/Chromium found. Set CHROME_PATH.');
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'video-review-chrome-'));
  const chrome = spawn(chromePath, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`,
    '--no-first-run', '--no-default-browser-check', '--hide-scrollbars', '--mute-audio',
    '--autoplay-policy=no-user-gesture-required', '--force-color-profile=srgb', 'about:blank'], {stdio: ['ignore', 'ignore', 'pipe']});
  const close = () => { try { chrome.kill('SIGKILL'); } catch {} try { fs.rmSync(profile, {recursive: true, force: true, maxRetries: 5, retryDelay: 100}); } catch {} };
  process.on('exit', close);

  const wsBrowser = await new Promise((resolve, reject) => {
    let buf = '';
    const to = setTimeout(() => reject(new Error('Chrome did not start')), 20000);
    chrome.stderr.on('data', (d) => {
      buf += d;
      const m = /DevTools listening on (ws:\/\/\S+)/.exec(buf);
      if (m) { clearTimeout(to); resolve(m[1]); }
    });
    chrome.on('exit', (code) => reject(new Error(`Chrome exited (${code}): ${buf.slice(-400)}`)));
  });
  const {host} = new URL(wsBrowser);
  const page = (await (await fetch(`http://${host}/json/list`)).json()).find((t) => t.type === 'page');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = () => j(new Error('CDP websocket error')); });
  let id = 0;
  const pending = new Map();
  const errors = [];
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) {
      const {res, rej} = pending.get(m.id);
      pending.delete(m.id);
      m.error ? rej(new Error(m.error.message)) : res(m.result);
    } else if (m.method === 'Runtime.exceptionThrown') {
      errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
    }
  };
  const send = (method, params = {}) => new Promise((res, rej) => {
    const i = ++id; pending.set(i, {res, rej}); ws.send(JSON.stringify({id: i, method, params}));
  });
  const evaluate = async (expression) => {
    const r = await send('Runtime.evaluate', {expression, awaitPromise: true, returnByValue: true});
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
    return r.result.value;
  };

  await send('Page.enable');
  await send('Runtime.enable');
  // Load once to learn the size, then fix the viewport to it.
  const load = async () => {
    await send('Page.navigate', {url: `${srv.url}video/index.html?measure`});
    const t0 = Date.now();
    while (!(await evaluate('!!window.__video').catch(() => false))) {
      if (Date.now() - t0 > 30000) throw new Error(`window.__video never appeared (30 s). Page errors: ${errors.join(' | ') || 'none'}`);
      await new Promise((r) => setTimeout(r, 100));
    }
  };
  await send('Emulation.setDeviceMetricsOverride', {width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false});
  await load();
  const info = await evaluate(`(() => { const v = window.__video; return {fps: v.fps, frames: v.frames, duration: v.duration,
    width: v.width, height: v.height, beats: v.beats, audio: v.audio, music: window.VIDEO && window.VIDEO.music || null, title: document.title}; })()`);
  if (info.width !== 1920 || info.height !== 1080) {
    await send('Emulation.setDeviceMetricsOverride', {width: info.width, height: info.height, deviceScaleFactor: 1, mobile: false});
    await load();
  }

  // Seek, then wait until fonts, images and any <video> footage have caught up and a frame has painted.
  const seek = (frame) => evaluate(`(async () => {
    window.__video.seek(${frame} / window.__video.fps);
    await document.fonts.ready;
    const vids = [...document.querySelectorAll('video')];
    const t0 = performance.now();
    while (vids.some(v => v.seeking || v.readyState < 2) && performance.now() - t0 < 3000) await new Promise(r => setTimeout(r, 10));
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    return window.__video.frame;
  })()`);

  return {send, evaluate, info, seek, errors, close: () => { try { ws.close(); } catch {} close(); }};
}
