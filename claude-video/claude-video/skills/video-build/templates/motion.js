// motion.js: deterministic animation helpers.
// Every value is a pure function of time t (seconds), so any frame can be drawn in
// any order. That is what makes scrubbing exact and a frame-by-frame ffmpeg render
// match the preview. No CSS transitions/animations, no setTimeout, no Math.random.
(function () {
	const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
	const lerp = (a, b, p) => a + (b - a) * p;

	// CSS-style cubic-bezier(x1, y1, x2, y2) -> easing function p -> eased p.
	function cubicBezier(x1, y1, x2, y2) {
		const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
		const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
		const sx = (t) => ((ax * t + bx) * t + cx) * t;
		const sy = (t) => ((ay * t + by) * t + cy) * t;
		const dsx = (t) => (3 * ax * t + 2 * bx) * t + cx;
		return (x) => {
			if (x <= 0) return 0;
			if (x >= 1) return 1;
			let t = x;
			for (let i = 0; i < 8; i++) {
				const e = sx(t) - x;
				if (Math.abs(e) < 1e-7) return sy(t);
				const d = dsx(t);
				if (Math.abs(d) < 1e-7) break;
				t -= e / d;
			}
			let lo = 0, hi = 1;
			t = x;
			while (hi - lo > 1e-7) {
				if (sx(t) < x) lo = t;
				else hi = t;
				t = (lo + hi) / 2;
			}
			return sy(t);
		};
	}

	const ease = {
		linear: (p) => p, // only for things that must move at constant speed (S-M2)
		out: cubicBezier(0.22, 1, 0.36, 1),
		inOut: cubicBezier(0.65, 0, 0.35, 1),
		in: cubicBezier(0.55, 0, 1, 0.45),
	};

	// Value at time t going v0 -> v1 between t0 and t1, clamped outside.
	function tween(t, t0, t1, v0, v1, easing = ease.out) {
		const p = t1 === t0 ? (t >= t1 ? 1 : 0) : clamp((t - t0) / (t1 - t0));
		return lerp(v0, v1, easing(p));
	}

	// Keyframes: interp(t, [0, 0.4, 1.2], [0, 120, 100], ease.out). Easing per segment
	// can be a single function or an array (one per segment).
	function interp(t, times, values, easing = ease.out) {
		if (t <= times[0]) return values[0];
		const n = times.length - 1;
		if (t >= times[n]) return values[n];
		let i = 0;
		while (t > times[i + 1]) i++;
		const e = Array.isArray(easing) ? easing[i] : easing;
		return tween(t, times[i], times[i + 1], values[i], values[i + 1], e);
	}

	// Damped spring from 0 to 1, closed form (no simulation state, so seekable).
	// t = seconds since the spring started. Same physics as stiffness/damping/mass
	// spring configs elsewhere; damping >= 2*sqrt(stiffness*mass) means no overshoot.
	function spring(t, {stiffness = 120, damping = 20, mass = 1} = {}) {
		if (t <= 0) return 0;
		const w0 = Math.sqrt(stiffness / mass);
		const zeta = damping / (2 * Math.sqrt(stiffness * mass));
		if (zeta < 1) {
			const wd = w0 * Math.sqrt(1 - zeta * zeta);
			return 1 - Math.exp(-zeta * w0 * t) * (Math.cos(wd * t) + ((zeta * w0) / wd) * Math.sin(wd * t));
		}
		if (zeta === 1) return 1 - Math.exp(-w0 * t) * (1 + w0 * t);
		const s = Math.sqrt(zeta * zeta - 1);
		const r1 = -w0 * (zeta - s), r2 = -w0 * (zeta + s);
		return 1 + (r2 * Math.exp(r1 * t) - r1 * Math.exp(r2 * t)) / (r1 - r2);
	}

	// Seeded PRNG: random(seed) -> number in [0, 1). Same seed, same value, every frame.
	function random(seed) {
		let h = typeof seed === 'number' ? seed : [...String(seed)].reduce((a, c) => Math.imul(a ^ c.charCodeAt(0), 2654435761), 1779033703);
		h = (h + 0x6d2b79f5) | 0;
		let x = Math.imul(h ^ (h >>> 15), 1 | h);
		x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
		return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
	}

	// Seconds of a musical beat grid: beatTime(n, bpm, firstDownbeat) -> seconds.
	const beatTime = (n, bpm, offset = 0) => offset + (n * 60) / bpm;

	window.M = {clamp, lerp, cubicBezier, ease, tween, interp, spring, random, beatTime};
})();
