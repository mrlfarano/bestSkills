# Libraries in an HTML video

Any browser library is fine (three.js, GSAP, Lottie, d3, PixiJS, p5, matter.js and so on) as long as it obeys the one rule of this build:

> **The frame at time `t` depends only on `t`.** `VIDEO.render(t)` must draw the same pixels whether it's called in order, backwards, twice, or after a jump. Scrubbing depends on it, and so does the later frame-by-frame ffmpeg render.

So every library is driven by `render(t)`, never by its own clock.

## Getting the library

Vendor a pinned version into `video/vendor/`, so the video works offline and renders identically later:

```bash
curl -sfL -o video/vendor/three.module.min.js https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js
curl -sfL -o video/vendor/gsap.min.js https://cdn.jsdelivr.net/npm/gsap@3.12.5/dist/gsap.min.js
```

Use an exact version, never `@latest`. ES modules are imported from `video.js` (it is a module: `import * as THREE from './vendor/three.module.min.js'`). UMD builds go in a classic `<script>` tag before `video.js`. Addons that import `'three'` by bare name (GLTFLoader and others) need an import map in `index.html`:

```html
<script type="importmap">{"imports": {"three": "./vendor/three.module.min.js", "three/addons/": "./vendor/addons/"}}</script>
```

Anything that loads asynchronously (models, textures, Lottie JSON, fonts used in canvas) goes into `VIDEO.ready`, a Promise. The player waits for it before it draws the first frame or exposes `window.__video`.

## Banned clocks

| Library | Don't | Do |
|---|---|---|
| any | `requestAnimationFrame` loops, `setInterval`, `setTimeout`, `performance.now()`, `Date.now()` | compute from `t` inside `render(t)` |
| any | `Math.random()` | `M.random(seed)` (same seed, same value every frame) |
| CSS | `transition`, `animation`, `@keyframes` | set the style from `t` in `render` |
| three.js | `THREE.Clock`, `renderer.setAnimationLoop`, `mixer.update(delta)` | `mixer.setTime(t - beatStart)`, then `renderer.render(scene, camera)` inside `render(t)` |
| GSAP | `gsap.to(...)` on its own (it plays on the ticker) | one `gsap.timeline({paused: true})`, built once; `tl.seek(t, false)` in `render` |
| Lottie | `autoplay: true`, `anim.play()` | `autoplay: false`; `anim.goToAndStop((t - start) * 1000, false)` |
| d3 | `d3-transition` | scales, shapes and interpolators evaluated at `t` |
| physics (matter.js, cannon) | stepping live in a loop | step a fixed-timestep simulation once up front, store positions per frame, look them up by frame |
| `<video>` footage | playing it | `muted`, paused, `el.currentTime = t - start` in `render`. Seeking is async, so the preview can lag a frame on fast scrubs: mention it in the hand-off |

## three.js setup

```js
import * as THREE from './vendor/three.module.min.js';
const W = 1920, H = 1080;
const renderer = new THREE.WebGLRenderer({
  canvas: document.querySelector('#gl'),
  antialias: true,
  preserveDrawingBuffer: true, // the later frame capture reads the canvas
});
renderer.setPixelRatio(1);      // the stage is 1:1 video pixels; the player scales it
renderer.setSize(W, H, false);  // false: CSS sets the canvas box (width: 1920px; height: 1080px)
renderer.outputColorSpace = THREE.SRGBColorSpace;
// Inside render(t), only when a 3D beat is visible:
//   set camera, objects and lights from t, then renderer.render(scene, camera)
```

Light it like the brief's §7 "Light and depth" (S-L3, S-H2, S-H3): key, rim and fill, a ground or contact shadow, materials matching the real product.

## Making canvas content measurable: `VIDEO.inspect(t)`

The DOM can't see inside a canvas, so `measure.mjs` asks the video. Return plain numbers: camera state, plus projected screen boxes for the objects that matter. Two flags turn on checks:

- `mustFit: true`: the object must stay inside the frame (S-C7).
- `noTextOver: true`: no DOM text may overlap the object (S-T4).

The inspect output is also part of the "did anything change" signature, so a 3D-only shot isn't reported as a dead stretch (S-M5).

```js
function projectBox(obj, camera) {
  const b = new THREE.Box3().setFromObject(obj);
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) for (const z of [b.min.z, b.max.z]) {
    const v = new THREE.Vector3(x, y, z).project(camera);
    const sx = ((v.x + 1) / 2) * W, sy = ((1 - v.y) / 2) * H;
    x0 = Math.min(x0, sx); y0 = Math.min(y0, sy); x1 = Math.max(x1, sx); y1 = Math.max(y1, sy);
  }
  return {x: Math.round(x0), y: Math.round(y0), w: Math.round(x1 - x0), h: Math.round(y1 - y0)};
}

window.VIDEO = {
  // ...
  inspect(t) {
    if (t < beats[2].start || t >= beats[2].end) return null;
    return {
      camera: camera.position.toArray().map((n) => +n.toFixed(3)),
      objects: [{name: 'device', box: projectBox(device, camera), mustFit: true, noTextOver: true}],
    };
  },
};
```

For a 2D canvas or Pixi scene, return the boxes you already know from your own drawing code. For Lottie (SVG renderer) nothing is needed: its SVG is in the DOM and gets measured directly.
