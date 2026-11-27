// player.js: browser preview player for an HTML/CSS/JS video. Generic; don't edit per video.
//
// The video defines, before this script loads:
//   window.VIDEO = {
//     width: 1920, height: 1080, fps: 30, duration: 24,          // seconds
//     beats: [{id: '1', start: 0, end: 2.5, label: 'Terminal'}],  // markers on the scrubber
//     music: {src: 'assets/music.mp3', offset: 0, volume: 1},     // offset = track time at video 0
//     render(t) { ... },                                          // draw the frame at time t
//     ready: Promise,                                             // optional: assets still loading
//     inspect(t) { ... },                                         // optional: see below
//   };
// and the stage element: <div id="stage" data-video-root>...</div>
//
// Exposes window.__video = {seek(t), frame, fps, frames, duration, width, height, beats, audio}
// for measurement and for a later frame-by-frame ffmpeg render.
// URL params: ?t=3.5 opens at 3.5 s · ?measure strips the chrome (stage at 1:1, top-left).
(function () {
	const V = window.VIDEO;
	const stage = document.querySelector('[data-video-root]');
	if (!V || !stage) throw new Error('player.js needs window.VIDEO and a [data-video-root] element');
	const fps = V.fps;
	const frames = Math.round(V.duration * fps);
	const beats = V.beats || [];
	const music = V.music && V.music.src ? {offset: 0, volume: 1, ...V.music} : null;
	const params = new URLSearchParams(location.search);
	const measure = params.has('measure');

	Object.assign(stage.style, {width: V.width + 'px', height: V.height + 'px', position: 'relative', overflow: 'hidden'});
	stage.dataset.fps = fps;
	stage.dataset.frames = frames;

	let frame = 0;
	const toFrame = (t) => Math.min(frames - 1, Math.max(0, Math.floor(t * fps + 1e-6)));
	const beatAt = (t) => beats.find((b) => t >= b.start && t < b.end) || beats[beats.length - 1];
	const listeners = [];
	function draw(f) {
		frame = f;
		V.render(f / fps);
		listeners.forEach((fn) => fn());
	}

	// Music: one <audio> element, used as the master clock while it is playing.
	let audio = null;
	const audioInfo = {src: music ? music.src : null, duration: null, error: null};
	if (music) {
		audio = new Audio();
		audio.preload = 'auto';
		audio.src = music.src;
		audio.volume = Math.min(1, music.volume);
		audio.addEventListener('loadedmetadata', () => (audioInfo.duration = audio.duration));
		audio.addEventListener('error', () => (audioInfo.error = `could not load ${music.src} (code ${audio.error && audio.error.code})`));
		document.body.appendChild(audio);
	}

	// window.__video is published only once VIDEO.ready (optional Promise: fonts, models,
	// textures) resolves, so nothing measures or renders a half-loaded frame.
	const api = {
		seek(t) {
			draw(toFrame(t));
		},
		get frame() {
			return frame;
		},
		fps,
		frames,
		duration: V.duration,
		width: V.width,
		height: V.height,
		beats,
		audio: audioInfo,
		// Optional VIDEO.inspect(t) -> plain numbers about canvas/WebGL content the DOM can't
		// see (e.g. three.js camera position, projected object boxes). measure.mjs reads it.
		inspect: typeof V.inspect === 'function' ? () => V.inspect(frame / fps) : null,
	};

	if (measure) {
		document.documentElement.classList.add('measure');
		// Same backdrop as the player view below, so a stage without its own background renders
		// exactly as it previews (and never as pure #000, S-L1).
		Object.assign(document.body.style, {margin: 0, background: '#0b0b0c', overflow: 'hidden'});
		Promise.resolve(V.ready).then(() => {
			draw(0);
			window.__video = api;
		});
		return;
	}

	// ---------- Player chrome ----------
	const css = `
	html, body { margin: 0; height: 100%; background: #0b0b0c; color: #d8d6d0; font: 13px/1.3 ui-monospace, SFMono-Regular, Menlo, monospace; overflow: hidden; }
	.vb-view { position: fixed; inset: 0 0 76px 0; display: grid; place-items: center; overflow: hidden; }
	.vb-fit { transform-origin: 0 0; position: absolute; left: 0; top: 0; box-shadow: 0 0 0 1px #2a2a2c; }
	.vb-bar { position: fixed; left: 0; right: 0; bottom: 0; height: 76px; background: #141416; border-top: 1px solid #242427; display: grid; grid-template-columns: auto 1fr auto; align-items: center; gap: 16px; padding: 0 16px; box-sizing: border-box; }
	.vb-btn { width: 40px; height: 40px; border-radius: 8px; border: 1px solid #333; background: #1d1d20; color: inherit; font-size: 16px; cursor: pointer; }
	.vb-btn:hover { background: #26262a; }
	.vb-track { position: relative; height: 40px; }
	.vb-track input { position: absolute; inset: 0; width: 100%; margin: 0; background: transparent; cursor: pointer; }
	.vb-marks { position: absolute; left: 0; right: 0; top: 0; height: 12px; pointer-events: none; }
	.vb-mark { position: absolute; top: 0; height: 12px; border-left: 1px solid #5a5a60; padding-left: 3px; font-size: 10px; color: #8a8a90; white-space: nowrap; }
	.vb-time { min-width: 240px; text-align: right; font-variant-numeric: tabular-nums; }
	.vb-time b { color: #f3efe6; font-weight: 600; }
	.vb-help { color: #77777d; font-size: 11px; }
	@media (max-width: 720px) { .vb-time { min-width: 0; } .vb-help { display: none; } }
	`;
	const style = document.createElement('style');
	style.textContent = css;
	document.head.appendChild(style);

	const view = document.createElement('div');
	view.className = 'vb-view';
	const fit = document.createElement('div');
	fit.className = 'vb-fit';
	stage.parentNode.insertBefore(view, stage);
	view.appendChild(fit);
	fit.appendChild(stage);

	const bar = document.createElement('div');
	bar.className = 'vb-bar';
	bar.innerHTML = `
		<button class="vb-btn" data-act="play" title="Play / pause (Space)">▶</button>
		<div class="vb-track">
			<div class="vb-marks"></div>
			<input type="range" min="0" max="${frames - 1}" step="1" value="0" aria-label="Scrub">
		</div>
		<div class="vb-time"><div><b class="vb-now"></b> / ${fmt(V.duration)}</div><div class="vb-help">space ␣ · ←/→ frame · ⇧←/→ 1s · [ ] beat · L loop · M mute</div></div>`;
	document.body.appendChild(bar);
	const btn = bar.querySelector('[data-act=play]');
	const range = bar.querySelector('input');
	const now = bar.querySelector('.vb-now');
	const marks = bar.querySelector('.vb-marks');
	beats.forEach((b) => {
		const m = document.createElement('div');
		m.className = 'vb-mark';
		m.style.left = (b.start / V.duration) * 100 + '%';
		m.textContent = b.label ? `${b.id} ${b.label}` : b.id;
		m.title = `${b.id}${b.label ? ' · ' + b.label : ''}: ${fmt(b.start)}–${fmt(b.end)}`;
		marks.appendChild(m);
	});

	function layout() {
		const r = view.getBoundingClientRect();
		const s = Math.min(r.width / V.width, r.height / V.height);
		fit.style.width = V.width + 'px';
		fit.style.height = V.height + 'px';
		fit.style.transform = `translate(${(r.width - V.width * s) / 2}px, ${(r.height - V.height * s) / 2}px) scale(${s})`;
	}
	window.addEventListener('resize', layout);

	function fmt(t) {
		const m = Math.floor(t / 60);
		const s = t - m * 60;
		return `${m}:${s.toFixed(2).padStart(5, '0')}`;
	}
	listeners.push(() => {
		const t = frame / fps;
		const b = beatAt(t);
		now.textContent = `${fmt(t)}  f${frame}${b ? `  beat ${b.id}` : ''}`;
		range.value = frame;
	});

	// ---------- Transport ----------
	let playing = false;
	let loop = false;
	let clockT = 0; // video seconds at wallStart
	let wallStart = 0;
	const audioCovers = (t) => audio && !audio.error && (audioInfo.duration == null || t + music.offset < audioInfo.duration);

	function syncAudio(t) {
		if (!audio) return;
		if (audioCovers(t)) {
			audio.currentTime = t + music.offset;
			if (playing) audio.play().catch(() => {});
		} else audio.pause();
	}
	function play() {
		if (frame >= frames - 1) draw(0);
		playing = true;
		btn.textContent = '❚❚';
		clockT = frame / fps;
		wallStart = performance.now();
		syncAudio(clockT);
		requestAnimationFrame(tick);
	}
	function pause() {
		playing = false;
		btn.textContent = '▶';
		if (audio) audio.pause();
		const u = new URL(location.href);
		u.searchParams.set('t', (frame / fps).toFixed(2));
		history.replaceState(null, '', u);
	}
	function seekFrame(f) {
		draw(Math.min(frames - 1, Math.max(0, f)));
		if (playing) {
			clockT = frame / fps;
			wallStart = performance.now();
			syncAudio(clockT);
		}
	}
	function tick() {
		if (!playing) return;
		let t;
		if (audio && !audio.paused && !audio.ended) t = audio.currentTime - music.offset; // audio is the master clock
		else t = clockT + (performance.now() - wallStart) / 1000;
		clockT = t;
		wallStart = performance.now(); // keep the fallback clock in step so a handover never jumps
		if (t >= V.duration) {
			if (loop) {
				draw(0);
				clockT = 0;
				syncAudio(0);
			} else {
				draw(frames - 1);
				pause();
				return;
			}
		} else draw(toFrame(t));
		requestAnimationFrame(tick);
	}

	btn.addEventListener('click', () => (playing ? pause() : play()));
	let resumeAfterScrub = false;
	range.addEventListener('pointerdown', () => {
		resumeAfterScrub = playing;
		if (playing) pause();
	});
	range.addEventListener('input', () => window.__video === api && seekFrame(Number(range.value)));
	range.addEventListener('change', () => {
		if (resumeAfterScrub) play();
		resumeAfterScrub = false;
	});
	window.addEventListener('keydown', (e) => {
		if (window.__video !== api) return; // still loading
		const k = e.key;
		const t = frame / fps;
		if (k === ' ' || k === 'k') (playing ? pause() : play());
		else if (k === 'ArrowRight') seekFrame(frame + (e.shiftKey ? fps : 1));
		else if (k === 'ArrowLeft') seekFrame(frame - (e.shiftKey ? fps : 1));
		else if (k === 'Home') seekFrame(0);
		else if (k === 'End') seekFrame(frames - 1);
		else if (k === ']') {
			const b = beats.find((b) => b.start > t + 1e-6);
			if (b) seekFrame(toFrame(b.start));
		} else if (k === '[') {
			const prev = beats.filter((b) => b.start < t - 1e-6);
			if (prev.length) seekFrame(toFrame(prev[prev.length - 1].start));
		} else if (k === 'l' || k === 'L') loop = !loop;
		else if (k === 'm' || k === 'M') audio && (audio.muted = !audio.muted);
		else return;
		e.preventDefault();
	});

	layout();
	btn.disabled = true;
	now.textContent = 'loading…';
	Promise.resolve(V.ready)
		.then(() => {
			btn.disabled = false;
			draw(toFrame(Number(params.get('t')) || 0));
			window.__video = api;
		})
		.catch((e) => {
			now.textContent = 'VIDEO.ready failed: ' + e;
			throw e;
		});
})();
