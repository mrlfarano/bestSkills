// Deterministic shot recorder: headless Chrome over CDP, one screenshot per virtual frame.
//
//   node record-frames.mjs --dir <shots dir> --shot 01 [--take 01] [--static]
//
// <shots dir>/shots.json     — base URL, viewport, fps, one entry per locked shot
// <shots dir>/shot-program.js — an expression evaluated in the page with window.captureShot
//                               and window.captureMode ('prepare' then 'perform') set.
// Writes <shots dir>/shot-NN/take-NN.mp4. Refuses to overwrite a take.
//
// Why this and not a screen recording: the page clock is frozen and advanced one frame at a
// time, so every frame is a distinct settled page state. Real-time recording of a moving
// camera is what produces shaky footage and zooms that miss the plan.
import {spawn, spawnSync} from 'node:child_process';
import {readFileSync, mkdirSync, mkdtempSync, rmSync, existsSync, globSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import os from 'node:os';

const here = path.dirname(fileURLToPath(import.meta.url));

const args = {};
for (let i = 2; i < process.argv.length; i++) {
  const flag = process.argv[i];
  if (!flag.startsWith('--')) continue;
  const next = process.argv[i + 1];
  if (next && !next.startsWith('--')) { args[flag.slice(2)] = next; i++; } else { args[flag.slice(2)] = true; }
}
const dir = path.resolve(args.dir || process.cwd());
const shot = String(args.shot ?? '');
const take = String(args.take || '01').padStart(2, '0');
if (!shot) throw new Error('--shot is required, e.g. --shot 01');

const spec = JSON.parse(readFileSync(path.join(dir, 'shots.json'), 'utf8'));
const entry = spec.shots?.[shot];
if (!entry) throw new Error(`shots.json has no shot "${shot}" (has: ${Object.keys(spec.shots || {}).join(', ')})`);

const FPS = Number(args.fps || entry.fps || spec.fps || 60);
const WIDTH = Number(spec.width || 1920), HEIGHT = Number(spec.height || 1080);
const DT = 1000 / FPS;
const HANDLE_FRAMES = 24;                                   // tail kept after the shot resolves
const MAX_FRAMES = Math.round(FPS * Number(args['max-seconds'] || spec.maxSeconds || 40));

const chrome = process.env.FILM_CHROME
  || globSync(path.join(os.homedir(), '.agent-browser/browsers/chrome-*/*.app/Contents/MacOS/*'))[0]
  || ['/Applications/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing',
      '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(p => existsSync(p));
if (!chrome) throw new Error('No Chrome found. Run: npx agent-browser install (or set FILM_CHROME)');

const outDir = path.join(dir, `shot-${shot}`);
mkdirSync(outDir, {recursive: true});
const output = path.join(outDir, `take-${take}.mp4`);
if (existsSync(output)) throw new Error(`${output} exists; choose another --take`);

const profile = mkdtempSync(path.join(os.tmpdir(), 'film-capture-'));
const browser = spawn(chrome, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`,
  `--window-size=${WIDTH},${HEIGHT}`, '--hide-scrollbars', '--force-device-scale-factor=1',
  '--no-first-run', '--no-default-browser-check', '--disable-extensions', 'about:blank'],
  {stdio: ['ignore', 'ignore', 'pipe']});
const port = await new Promise((resolve, reject) => {
  let text = '';
  browser.stderr.on('data', chunk => { text += chunk; const m = text.match(/DevTools listening on ws:\/\/127\.0\.0\.1:(\d+)/); if (m) resolve(m[1]); });
  browser.on('exit', code => reject(new Error(`Chrome exited early (${code}): ${text}`)));
});
const target = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find(t => t.type === 'page');

const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
const pending = new Map(), listeners = new Map();
let nextId = 1;
ws.onmessage = ({data}) => {
  const message = JSON.parse(data);
  if (message.id) {
    const {resolve, reject} = pending.get(message.id);
    pending.delete(message.id);
    message.error ? reject(new Error(message.error.message)) : resolve(message.result);
  } else for (const fn of listeners.get(message.method) || []) fn(message.params);
};
const send = (method, params = {}) => new Promise((resolve, reject) => { const id = nextId++; pending.set(id, {resolve, reject}); ws.send(JSON.stringify({id, method, params})); });
const once = method => new Promise(resolve => {
  const fn = params => { listeners.set(method, (listeners.get(method) || []).filter(f => f !== fn)); resolve(params); };
  listeners.set(method, [...(listeners.get(method) || []), fn]);
});
const evaluate = async (expression, awaitPromise = true) => {
  const {result, exceptionDetails} = await send('Runtime.evaluate', {expression, awaitPromise, returnByValue: true});
  if (exceptionDetails) throw new Error(exceptionDetails.exception?.description || exceptionDetails.text);
  return result.value;
};
const navigate = async url => { const loaded = once('Page.loadEventFired'); await send('Page.navigate', {url}); await loaded; };

const runtime = readFileSync(path.join(here, 'film-runtime.js'), 'utf8');
const clock = readFileSync(path.join(here, 'virtual-clock.js'), 'utf8');
const program = readFileSync(path.join(dir, 'shot-program.js'), 'utf8').trim().replace(/;$/, '');
const config = JSON.stringify({
  origin: new URL(spec.base).origin, width: WIDTH, height: HEIGHT,
  background: spec.background, cursorFill: spec.cursorFill, cursorStroke: spec.cursorStroke,
  demoLabel: spec.demoLabel,
});
const install = `window.filmConfig = ${config}; ${runtime}`;

await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', {width: WIDTH, height: HEIGHT, deviceScaleFactor: 1, mobile: false});

try {
  // Optional pre-step: reach a state the shot needs (a filled cart, a signed-in session)
  // in this isolated profile before navigating to the shot's own route.
  if (entry.setup) {
    await navigate(new URL(entry.setup.route, spec.base).href);
    await evaluate(install);
    console.log('SETUP', JSON.stringify(await evaluate(entry.setup.script)));
  }

  await navigate(new URL(entry.route, spec.base).href);
  console.log('RUNTIME', JSON.stringify(await evaluate(install)));
  if (args.static) await evaluate('window.captureStatic = true');
  console.log('PREPARE', JSON.stringify(await evaluate(`window.captureShot=${JSON.stringify(shot)}; window.captureMode='prepare'; ${program}`)));
  console.log('CLOCK', JSON.stringify(await evaluate(clock, false)));
  await evaluate(`window.captureMode='perform'; window.captureResult=undefined; (${program}).then(r => {window.captureResult = r;}, e => {window.captureResult = {error: e.message, stack: e.stack};}); 'started'`, false);

  const encoder = spawn('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'image2pipe',
    '-framerate', String(FPS), '-vcodec', 'png', '-i', 'pipe:0', '-c:v', 'libx264', '-preset', 'medium',
    '-crf', '14', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', output], {stdio: ['pipe', 'inherit', 'inherit']});
  const write = buffer => new Promise(resolve => { if (!encoder.stdin.write(buffer)) encoder.stdin.once('drain', resolve); else resolve(); });

  let frames = 0, tail = null, result;
  while (frames < MAX_FRAMES) {
    const tick = await evaluate(`filmClock.tick(${DT})`, false);
    if (tick.pendingImages) await evaluate('Promise.all([...document.images].map(image => image.decode().catch(() => {})))');
    const {data} = await send('Page.captureScreenshot', {format: 'png'});
    await write(Buffer.from(data, 'base64'));
    frames++;
    result ??= await evaluate('window.captureResult', false);
    if (result && tail === null) tail = frames + HANDLE_FRAMES;
    if (tail !== null && frames >= tail) break;
  }
  encoder.stdin.end();
  await new Promise(resolve => encoder.on('exit', resolve));

  // Four evenly spaced frames, for the review page and for your own eyes before you show it.
  const sheet = output.replace(/\.mp4$/, '-frames.jpg');
  spawnSync('ffmpeg', ['-v', 'error', '-y', '-i', output, '-vf',
    `select='not(mod(n\\,${Math.max(1, Math.floor(frames / 4))}))',scale=640:-1,tile=2x2`,
    '-frames:v', '1', sheet], {stdio: 'inherit'});

  console.log('RESULT', JSON.stringify(result));

  // The take carries handles: a lead-in before film.begin() and a settle after the planned
  // end. film.finish() marks the planned window; frame index is tick - 1 (±1 frame).
  const window_ = result?.startTick && result?.endTick
    ? {in_s: +((result.startTick - 1) / FPS).toFixed(3), out_s: +((result.endTick - 1) / FPS).toFixed(3)}
    : null;
  console.log('FRAMES', JSON.stringify({
    frames, seconds: +(frames / FPS).toFixed(3), planned: entry.seconds,
    planned_window: window_,
    trim: window_ && `ffmpeg -i ${path.basename(output)} -ss ${window_.in_s} -to ${window_.out_s} -c:v libx264 -crf 14 -pix_fmt yuv420p trimmed.mp4`,
    output, sheet,
  }));
  console.log('PROBE', spawnSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries',
    'stream=codec_name,width,height,r_frame_rate,nb_frames,duration', '-of', 'csv=p=0', output], {encoding: 'utf8'}).stdout.trim());
  if (!result || result.error) process.exitCode = 1;
} finally {
  ws.close();
  browser.kill();
  rmSync(profile, {recursive: true, force: true});
}
