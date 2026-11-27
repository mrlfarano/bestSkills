#!/usr/bin/env node
// Measure an HTML/CSS/JS video page frame by frame, without screenshots.
// Drives headless Chrome over the DevTools protocol (no npm dependencies), seeks with
// window.__video.seek(t) and reads the DOM: text boxes, effective font sizes, fonts that
// failed to load, colours, opacity, shadows, overlaps, dwell times, dead stretches,
// beat starts and whether the music loads. All numbers are in video pixels.
//
// Usage:
//   node measure.mjs <page-url> [--step 3] [--safe 96 | --safe top,right,bottom,left]
//                    [--min-font 32] [--at 0,2.5,7.25] [--only-at] [--beat 2,3] [--area x,y,w,h]
//                    [--out report.json]
//
// <page-url>  the served page, e.g. http://localhost:8080/  (?measure is added for you)
// --step      sample every N frames for the timeline checks (default: fps/10)
// --at        seconds to dump the full layout of: the stand-in for looking at a still
// --only-at   skip the timeline sweep, only dump the --at moments
// --beat      print only the --at elements inside these beats (ids, comma-separated)
// --area      print only the --at elements touching this box, in video pixels
//             (--beat and --area narrow what is printed; the JSON report keeps everything)

import {spawn} from 'node:child_process';
import {writeFileSync, existsSync, mkdtempSync, mkdirSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join, resolve, dirname} from 'node:path';

// ---------- args ----------
const argv = process.argv.slice(2);
const pageUrl = argv.find((a) => !a.startsWith('--') && /^https?:|^file:/.test(a));
const opt = {};
for (let i = 0; i < argv.length; i++)
	if (argv[i].startsWith('--')) opt[argv[i].slice(2)] = argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[++i] : 'true';
if (!pageUrl) {
	console.error('Usage: node measure.mjs <page-url> [--step N] [--safe px] [--min-font px] [--at s,s] [--only-at] [--out file]');
	process.exit(2);
}
const minFont = Number(opt['min-font'] || 32);
const sp = String(opt.safe || 96).split(',').map(Number);
const safe = sp.length === 4 ? {top: sp[0], right: sp[1], bottom: sp[2], left: sp[3]} : {top: sp[0], right: sp[0], bottom: sp[0], left: sp[0]};
const atTimes = opt.at ? String(opt.at).split(',').map(Number) : [];
const onlyAt = opt['only-at'] === 'true';
const beatFilter = opt.beat && opt.beat !== 'true' ? new Set(String(opt.beat).split(',').map((s) => s.trim())) : null;
const areaFilter = opt.area && opt.area !== 'true' ? String(opt.area).split(',').map(Number) : null;
if (areaFilter && (areaFilter.length !== 4 || areaFilter.some((n) => !Number.isFinite(n)))) {
	console.error('--area takes x,y,w,h in video pixels');
	process.exit(2);
}
const shown = (e) =>
	(!beatFilter || beatFilter.has(String(e.beat))) &&
	(!areaFilter ||
		(e.box.x < areaFilter[0] + areaFilter[2] && e.box.x + e.box.w > areaFilter[0] &&
			e.box.y < areaFilter[1] + areaFilter[3] && e.box.y + e.box.h > areaFilter[1]));
const out = opt.out || 'measure-report.json';

// ---------- launch Chrome + CDP ----------
const chrome = [
	process.env.CHROME_PATH,
	'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
	'/Applications/Chromium.app/Contents/MacOS/Chromium',
	'/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
	'/usr/bin/google-chrome',
	'/usr/bin/google-chrome-stable',
	'/usr/bin/chromium',
	'/usr/bin/chromium-browser',
	process.env.LOCALAPPDATA && join(process.env.LOCALAPPDATA, 'Google', 'Chrome', 'Application', 'chrome.exe'),
	'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
	'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
	'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
].find((p) => p && existsSync(p));
if (!chrome) {
	console.error('No Chrome found. Set CHROME_PATH.');
	process.exit(2);
}
const profile = mkdtempSync(join(tmpdir(), 'vb-measure-'));
const proc = spawn(chrome, [
	'--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run',
	'--no-default-browser-check', '--mute-audio', '--autoplay-policy=no-user-gesture-required',
	'--hide-scrollbars', 'about:blank',
]);
const cleanup = () => {
	try { proc.kill(); } catch {}
	try { rmSync(profile, {recursive: true, force: true}); } catch {}
};
process.on('exit', cleanup);

const browserWs = await new Promise((res, rej) => {
	let buf = '';
	const to = setTimeout(() => rej(new Error('Chrome did not start')), 20000);
	proc.stderr.on('data', (d) => {
		buf += d;
		const m = buf.match(/DevTools listening on (ws:\/\/\S+)/);
		if (m) { clearTimeout(to); res(m[1]); }
	});
});
const port = new URL(browserWs).port;
const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
const pageTarget = targets.find((t) => t.type === 'page');
const ws = new WebSocket(pageTarget.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener('open', r, {once: true}));
let seq = 0;
const pending = new Map();
const pageErrors = [];
ws.addEventListener('message', (ev) => {
	const msg = JSON.parse(ev.data);
	if (msg.id && pending.has(msg.id)) {
		const {res, rej} = pending.get(msg.id);
		pending.delete(msg.id);
		msg.error ? rej(new Error(msg.error.message)) : res(msg.result);
	} else if (msg.method === 'Runtime.exceptionThrown') {
		const d = msg.params.exceptionDetails;
		pageErrors.push((d.exception && d.exception.description) || d.text);
	} else if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
		pageErrors.push(msg.params.args.map((a) => a.value ?? a.description).join(' '));
	} else if (msg.method === 'Log.entryAdded' && msg.params.entry.level === 'error' && !/favicon\.ico/.test(msg.params.entry.url || '')) {
		pageErrors.push(`${msg.params.entry.text}${msg.params.entry.url ? ' ' + msg.params.entry.url : ''}`);
	}
});
const send = (method, params = {}) =>
	new Promise((res, rej) => {
		const id = ++seq;
		pending.set(id, {res, rej});
		ws.send(JSON.stringify({id, method, params}));
	});
async function evaluate(fnOrExpr, arg) {
	const expression = typeof fnOrExpr === 'function' ? `(${fnOrExpr})(${JSON.stringify(arg ?? null)})` : fnOrExpr;
	const r = await send('Runtime.evaluate', {expression, awaitPromise: true, returnByValue: true});
	if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
	return r.result.value;
}

await send('Runtime.enable');
await send('Log.enable');
await send('Page.enable');
const u = new URL(pageUrl);
u.searchParams.set('measure', '');
await send('Page.navigate', {url: u.toString()});

let ready = false;
for (let i = 0; i < 200 && !ready; i++) {
	await new Promise((r) => setTimeout(r, 100));
	ready = await evaluate(`!!(window.__video && document.querySelector('[data-video-root]') && document.readyState === 'complete')`).catch(() => false);
}
if (!ready) {
	console.error(`The page never exposed window.__video. Is it served at ${pageUrl} and does it load player.js?`);
	if (pageErrors.length) console.error('Page errors:\n  ' + [...new Set(pageErrors)].join('\n  '));
	process.exit(1);
}
const meta = await evaluate(() => {
	const v = window.__video;
	return {width: v.width, height: v.height, fps: v.fps, frames: v.frames, duration: v.duration, beats: v.beats};
});
await send('Emulation.setDeviceMetricsOverride', {width: meta.width, height: meta.height, deviceScaleFactor: 1, mobile: false});
// Give the music up to 5 s to report its metadata.
for (let i = 0; i < 50; i++) {
	const a = await evaluate(`window.__video.audio`);
	if (!a.src || a.duration != null || a.error) break;
	await new Promise((r) => setTimeout(r, 100));
}
const audio = await evaluate(`window.__video.audio`);
const musicOffset = await evaluate(`Number((window.VIDEO && window.VIDEO.music && window.VIDEO.music.offset) || 0)`);
const {fps, frames: durationInFrames} = meta;
const step = Math.max(1, Number(opt.step || Math.round(fps / 10)));

async function seek(frame) {
	await evaluate(async (f) => {
		window.__video.seek(f / window.__video.fps);
		await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
		await document.fonts.ready;
	}, frame);
}

// ---------- in-page snapshot ----------
function snapshot() {
	const root = document.querySelector('[data-video-root]');
	const rootRect = root.getBoundingClientRect();
	const scale = rootRect.width / root.offsetWidth || 1;
	const toBox = (r) => ({
		x: Math.round((r.left - rootRect.left) / scale),
		y: Math.round((r.top - rootRect.top) / scale),
		w: Math.round(r.width / scale),
		h: Math.round(r.height / scale),
	});
	const effOpacity = (el) => {
		let o = 1;
		for (let n = el; n && n !== root.parentElement; n = n.parentElement) {
			const cs = getComputedStyle(n);
			if (cs.display === 'none' || cs.visibility === 'hidden') return 0;
			o *= Number(cs.opacity);
		}
		return o;
	};
	// Font availability: does "Family, fallback" measure differently from the fallback alone?
	const probe = document.createElement('canvas').getContext('2d');
	const fontOk = {};
	const fontLoaded = (family, weight) => {
		const k = family + '|' + weight;
		if (k in fontOk) return fontOk[k];
		const s = 'Hamburgefonstiv 0123456789';
		fontOk[k] = ['monospace', 'serif', 'sans-serif'].some((fb) => {
			probe.font = `${weight} 40px ${fb}`;
			const a = probe.measureText(s).width;
			probe.font = `${weight} 40px "${family}", ${fb}`;
			return probe.measureText(s).width !== a;
		});
		return fontOk[k];
	};
	const texts = [];
	const boxes = [];
	const seen = new Set();
	const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
	for (let n = walker.nextNode(); n; n = walker.nextNode()) {
		if (!n.textContent.trim()) continue;
		const el = n.parentElement;
		if (seen.has(el)) continue;
		seen.add(el);
		const opacity = effOpacity(el);
		if (opacity < 0.05) continue;
		const range = document.createRange();
		range.selectNodeContents(el);
		const r = range.getBoundingClientRect();
		if (r.width < 1 || r.height < 1) continue;
		const box = toBox(r);
		if (box.x + box.w <= 0 || box.y + box.h <= 0 || box.x >= root.offsetWidth || box.y >= root.offsetHeight) continue;
		const cs = getComputedStyle(el);
		const elRect = el.getBoundingClientRect();
		const elScale = el.offsetWidth ? elRect.width / el.offsetWidth / scale : 1;
		const family = cs.fontFamily.split(',')[0].replace(/["']/g, '').trim();
		const text = (el.innerText || el.textContent).replace(/\s+/g, ' ').trim();
		texts.push({
			id: el.closest('[data-measure-id]')?.dataset.measureId || null,
			beat: el.closest('[data-beat]')?.dataset.beat || null,
			text,
			words: text.split(' ').filter(Boolean).length,
			box,
			fontPx: Math.round(parseFloat(cs.fontSize) * elScale * 10) / 10,
			fontFamily: family,
			fontWeight: cs.fontWeight,
			fontLoaded: fontLoaded(family, cs.fontWeight),
			color: cs.color,
			opacity: Math.round(opacity * 100) / 100,
			textShadow: cs.textShadow !== 'none' ? cs.textShadow : null,
		});
	}
	for (const el of root.querySelectorAll('*')) {
		const cs = getComputedStyle(el);
		const hasBg = cs.backgroundColor !== 'rgba(0, 0, 0, 0)' || cs.backgroundImage !== 'none';
		const hasShadow = cs.boxShadow !== 'none';
		const hasFilter = cs.filter !== 'none' || cs.backdropFilter !== 'none';
		const media = ['IMG', 'VIDEO', 'CANVAS', 'svg'].includes(el.tagName);
		if (!hasBg && !hasShadow && !hasFilter && !media) continue;
		const opacity = effOpacity(el);
		if (opacity < 0.05) continue;
		const r = el.getBoundingClientRect();
		if (r.width < 1 || r.height < 1) continue;
		boxes.push({
			tag: el.tagName.toLowerCase(),
			id: el.dataset.measureId || el.id || null,
			beat: el.closest('[data-beat]')?.dataset.beat || null,
			box: toBox(r),
			opacity: Math.round(opacity * 100) / 100,
			background: hasBg ? (cs.backgroundImage !== 'none' ? cs.backgroundImage.slice(0, 160) : cs.backgroundColor) : null,
			boxShadow: hasShadow ? cs.boxShadow : null,
			filter: cs.filter !== 'none' ? cs.filter : null,
			backdropFilter: cs.backdropFilter !== 'none' ? cs.backdropFilter : null,
			transform: cs.transform !== 'none' ? cs.transform : null,
			src: el.currentSrc || el.getAttribute('src') || null,
			broken: el.tagName === 'IMG' ? !(el.complete && el.naturalWidth > 0) : false,
		});
	}
	// Canvas/WebGL content (three.js etc.) is invisible to the DOM, so the video can report
	// it through VIDEO.inspect(t): {objects: [{name, box: {x, y, w, h}}], ...any numbers}.
	let inspect = null;
	try {
		inspect = window.__video.inspect ? window.__video.inspect() : null;
	} catch (e) {
		inspect = {error: String(e)};
	}
	const sig = [
		JSON.stringify(inspect),
		...texts.map((t) => `${t.text}|${t.box.x},${t.box.y},${t.box.w},${t.box.h}|${t.opacity}|${t.color}`),
		...boxes.map((b) => `${b.tag}|${b.box.x},${b.box.y},${b.box.w},${b.box.h}|${b.opacity}|${b.transform}|${b.background}`),
	].join(';');
	const beats = [...new Set([...root.querySelectorAll('[data-beat]')].filter((e) => effOpacity(e) > 0 && e.getBoundingClientRect().width > 0).map((e) => e.dataset.beat))];
	return {texts, boxes, sig, beats, inspect, rootBg: getComputedStyle(root).backgroundColor};
}

// ---------- checks ----------
const fmtT = (f) => `${(f / fps).toFixed(2)}s (f${f})`;
const violations = [];
const add = (id, frame, msg) => violations.push({id, t: frame == null ? null : +(frame / fps).toFixed(2), frame, msg});
const reported = new Set();
const once = (key, fn) => { if (!reported.has(key)) { reported.add(key); fn(); } };
const q = (s) => `"${s.length > 40 ? s.slice(0, 40) + '…' : s}"`;
const isPure = (c, which) => {
	const m = c && c.match(/^rgba?\(([^)]+)\)$/);
	if (!m) return false;
	const [r, g, b, a = 1] = m[1].split(',').map((x) => parseFloat(x));
	if (a < 0.99) return false;
	return which === 'black' ? r + g + b === 0 : r === 255 && g === 255 && b === 255;
};
const glowy = (shadow) =>
	!!shadow &&
	shadow.split(/,(?![^(]*\))/).some((s) => {
		const px = (s.match(/-?[\d.]+px/g) || []).map(parseFloat);
		return px.length >= 3 && px[0] === 0 && px[1] === 0 && px[2] > 0;
	});
const overlap = (a, b) => {
	const w = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
	const h = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
	return w > 2 && h > 2;
};

if (audio.src) {
	if (audio.error) add('MUSIC', null, audio.error);
	else if (audio.duration == null) add('MUSIC', null, `${audio.src} never reported a duration (still loading or not served with Range support)`);
	else if (audio.duration - musicOffset < meta.duration - 1e-3)
		add('MUSIC', null, `music runs out at ${(audio.duration - musicOffset).toFixed(2)}s of a ${meta.duration}s video (track ${audio.duration.toFixed(2)}s, offset ${musicOffset}s)`);
} else add('MUSIC', null, 'VIDEO.music.src is not set: the video has no music');

const families = new Map();
const dwell = new Map();
const beatStarts = new Map();
const timeline = [];
if (!onlyAt) {
	const list = [];
	for (let f = 0; f < durationInFrames; f += step) list.push(f);
	if (list.at(-1) !== durationInFrames - 1) list.push(durationInFrames - 1);
	let lastSig = null;
	let lastChange = 0;
	for (const f of list) {
		await seek(f);
		const s = await evaluate(snapshot);
		for (const b of s.beats) if (!beatStarts.has(b)) beatStarts.set(b, f);
		for (const t of s.texts) {
			families.set(t.fontFamily, (families.get(t.fontFamily) || 0) + 1);
			const key = t.id || `${t.beat ?? '-'}:${t.text}`;
			let d = dwell.get(key);
			if (!d) dwell.set(key, (d = {text: t.text, words: t.words, first: f, last: f, prev: f, runs: 1, firstBox: t.box, firstOpacity: t.opacity, firstFont: t.fontPx, settled: false}));
			if (f - d.prev > step) d.runs += 1;
			d.last = d.prev = f;
			if (!d.settled && t.opacity >= 0.95) {
				d.settled = true;
				const same = (a, b) => Math.abs(a - b) <= 2;
				if (d.firstOpacity < 0.95 && same(d.firstBox.x, t.box.x) && same(d.firstBox.y, t.box.y) && same(d.firstFont, t.fontPx))
					add('S-M1', d.first, `${q(t.text)} enters with an opacity fade only (no movement, scale or reveal measured)`);
			}
			if (!t.fontLoaded) once(`fontload:${t.fontFamily}:${t.fontWeight}`, () => add('FONT', f, `"${t.fontFamily}" ${t.fontWeight} is not loaded; ${q(t.text)} renders in a fallback face`));
			if (t.fontPx < minFont) once(`font:${key}`, () => add('S-T3', f, `${q(t.text)} is ${t.fontPx}px (< ${minFont}px)`));
			const b = t.box;
			const off = [];
			if (b.x < safe.left) off.push(`left ${b.x}px`);
			if (b.y < safe.top) off.push(`top ${b.y}px`);
			if (b.x + b.w > meta.width - safe.right) off.push(`right ${meta.width - b.x - b.w}px`);
			if (b.y + b.h > meta.height - safe.bottom) off.push(`bottom ${meta.height - b.y - b.h}px`);
			if (off.length) once(`safe:${key}`, () => add('S-C7', f, `${q(t.text)} is outside the safe area (${off.join(', ')} from the edge)`));
			const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
			if ((cx < meta.width * 0.2 || cx > meta.width * 0.8) && (cy < meta.height * 0.18 || cy > meta.height * 0.82) && b.w < meta.width * 0.25)
				once(`corner:${key}`, () => add('S-C2', f, `${q(t.text)} sits in a corner at (${b.x}, ${b.y})`));
			if (isPure(t.color, 'white')) once(`white:${key}`, () => add('S-L1', f, `${q(t.text)} is pure #FFF`));
			if (glowy(t.textShadow)) once(`glowt:${key}`, () => add('S-D1', f, `${q(t.text)} has a glow text-shadow: ${t.textShadow}`));
		}
		for (let i = 0; i < s.texts.length; i++)
			for (let j = i + 1; j < s.texts.length; j++) {
				const a = s.texts[i], b = s.texts[j];
				if (overlap(a.box, b.box)) once(`ov:${a.text}|${b.text}`, () => add('S-T4', f, `${q(a.text)} overlaps ${q(b.text)}`));
			}
		for (const bx of s.boxes) {
			const key = `${bx.tag}:${bx.id ?? ''}:${bx.beat ?? ''}`;
			const label = `<${bx.tag}${bx.id ? ' #' + bx.id : ''}> ${bx.box.w}×${bx.box.h}`;
			if (bx.broken) once(`img:${bx.src}`, () => add('ASSET', f, `image failed to load: ${bx.src}`));
			if (glowy(bx.boxShadow)) once(`glowb:${key}`, () => add('S-D1', f, `${label} has a glow box-shadow: ${bx.boxShadow}`));
			if (bx.backdropFilter) once(`glass:${key}`, () => add('S-D5', f, `${label} uses backdrop-filter: ${bx.backdropFilter}`));
			if (bx.background && /gradient/.test(bx.background) && bx.box.w >= meta.width * 0.9 && bx.box.h >= meta.height * 0.9)
				once(`grad:${key}`, () => add('S-C1/S-D4', f, `full-frame gradient background on ${label}: ${bx.background.slice(0, 80)}`));
			if (bx.background && isPure(bx.background, 'black') && bx.box.w >= meta.width * 0.9 && bx.box.h >= meta.height * 0.9)
				once(`black:${key}`, () => add('S-L1', f, `${label} is a full-frame pure #000 background`));
		}
		if (isPure(s.rootBg, 'black')) once('rootblack', () => add('S-L1', f, 'stage background is pure #000'));
		if (s.inspect && s.inspect.error) once('inspecterr', () => add('INSPECT', f, `VIDEO.inspect threw: ${s.inspect.error}`));
		for (const o of (s.inspect && s.inspect.objects) || []) {
			const b = o.box;
			if (!b) continue;
			const off = b.x < 0 || b.y < 0 || b.x + b.w > meta.width || b.y + b.h > meta.height;
			if (off && o.mustFit) once(`obj:${o.name}`, () => add('S-C7', f, `3D object "${o.name}" leaves the frame (${b.x}, ${b.y}, ${b.w}×${b.h})`));
			for (const t of s.texts)
				if (o.noTextOver && overlap(b, t.box)) once(`objtxt:${o.name}|${t.text}`, () => add('S-T4', f, `${q(t.text)} overlaps 3D object "${o.name}"`));
		}
		if (s.sig !== lastSig) {
			if (lastSig !== null && (f - lastChange) / fps > 4)
				add('S-M5', lastChange, `nothing changes from ${fmtT(lastChange)} to ${fmtT(f)} (${((f - lastChange) / fps).toFixed(1)}s)`);
			lastChange = f;
			lastSig = s.sig;
		}
		timeline.push({frame: f, t: +(f / fps).toFixed(3), beats: s.beats, texts: s.texts.map((t) => ({text: t.text, box: t.box, fontPx: t.fontPx, opacity: t.opacity}))});
	}
	if ((durationInFrames - 1 - lastChange) / fps > 4) add('S-M5', lastChange, `nothing changes from ${fmtT(lastChange)} to the end`);
	for (const d of dwell.values()) {
		const seconds = (d.last - d.first + step) / fps;
		const need = Math.max(1, d.words / 3);
		if (seconds + 1e-6 < need) add('S-T1', d.first, `${q(d.text)} (${d.words} words) is on screen ${seconds.toFixed(2)}s, needs ≥ ${need.toFixed(2)}s`);
		if (d.words > 12) add('S-T2', d.first, `${q(d.text)} puts ${d.words} words on screen at once`);
	}
	if (families.size > 2) add('S-T5', null, `${families.size} typefaces on screen: ${[...families.keys()].join(', ')}`);
	// Declared beats vs what is actually visible.
	for (const b of meta.beats || []) {
		const seen = beatStarts.get(String(b.id));
		if (seen == null) add('BEAT', null, `beat ${b.id} (${b.start}s) never becomes visible: is its element tagged data-beat="${b.id}"?`);
		else if (Math.abs(seen / fps - b.start) > step / fps + 1e-6)
			add('BEAT', seen, `beat ${b.id} is declared at ${b.start}s but first shows at ${(seen / fps).toFixed(3)}s`);
	}
}

const moments = [];
for (const sec of atTimes) {
	const f = Math.min(Math.max(0, Math.floor(sec * fps + 1e-6)), durationInFrames - 1);
	await seek(f);
	const s = await evaluate(snapshot);
	moments.push({t: sec, frame: f, beats: s.beats, rootBg: s.rootBg, texts: s.texts, boxes: s.boxes, inspect: s.inspect});
}
ws.close();
cleanup();

const report = {
	video: {url: pageUrl, width: meta.width, height: meta.height, fps, frames: durationInFrames, duration: meta.duration},
	settings: {step, safe, minFont},
	music: audio,
	fonts: Object.fromEntries(families),
	beatStarts: Object.fromEntries([...beatStarts].map(([b, f]) => [b, {frame: f, t: +(f / fps).toFixed(3)}])),
	violations,
	pageErrors: [...new Set(pageErrors)],
	moments,
	timeline,
};
mkdirSync(dirname(resolve(out)), {recursive: true});
writeFileSync(out, JSON.stringify(report, null, 2));

// ---------- summary ----------
console.log(`${meta.width}×${meta.height} @ ${fps}fps, ${meta.duration}s (${durationInFrames} frames); sampled every ${step} frame(s)`);
console.log(`Music: ${audio.src ? `${audio.src} · ${audio.error ? 'ERROR' : audio.duration != null ? audio.duration.toFixed(2) + 's' : 'no metadata'}` : 'none'}`);
if (families.size) console.log(`Typefaces: ${[...families.keys()].join(', ')}`);
if (beatStarts.size) console.log(`Beat starts (±${step - 1}f): ${[...beatStarts].map(([b, f]) => `${b}@${(f / fps).toFixed(2)}s`).join('  ')}`);
if (report.pageErrors.length) console.log(`\nPage errors (${report.pageErrors.length}):\n  ${report.pageErrors.join('\n  ')}`);
console.log(violations.length ? `\nViolations (${violations.length}):` : onlyAt ? '' : '\nNo violations found by measurement.');
for (const v of violations) console.log(`  ${v.id.padEnd(9)} ${v.t == null ? '' : `@${v.t}s `}${v.msg}`);
for (const m of moments) {
	console.log(`\n@${m.t}s (f${m.frame}) beat ${m.beats.join(',') || '-'} · stage bg ${m.rootBg}`);
	const hidden = m.texts.length + m.boxes.length - m.texts.filter(shown).length - m.boxes.filter(shown).length;
	if (hidden) console.log(`  (${hidden} element(s) outside --beat/--area not shown)`);
	for (const t of m.texts.filter(shown))
		console.log(`  text ${q(t.text)}  x${t.box.x} y${t.box.y} ${t.box.w}×${t.box.h}  ${t.fontPx}px ${t.fontFamily} ${t.fontWeight}${t.fontLoaded ? '' : ' (NOT LOADED)'}  ${t.color}  op ${t.opacity}`);
	for (const b of m.boxes.filter(shown))
		console.log(`  box  <${b.tag}${b.id ? ' #' + b.id : ''}>  x${b.box.x} y${b.box.y} ${b.box.w}×${b.box.h}  op ${b.opacity}${b.background ? '  bg ' + b.background.slice(0, 60) : ''}${b.transform ? '  ' + b.transform : ''}${b.src ? '  src ' + b.src : ''}`);
	if (m.inspect) console.log(`  inspect ${JSON.stringify(m.inspect)}`);
}
console.log(`\nFull report: ${resolve(out)}`);
process.exit(0);
