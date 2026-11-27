(() => {
  // In-page film runtime: camera, cursor, typing and asset-readiness helpers.
  // The recorder sets window.filmConfig before evaluating this file.
  const cfg = Object.assign({
    origin: location.origin,      // capture is refused anywhere else
    width: 1920,
    height: 1080,
    background: '#ffffff',        // shown where the camera pulls past the page edge
    cursorFill: '#ffffff',
    cursorStroke: '#111111',
    demoLabel: null,              // e.g. 'DEMO CHECKOUT' — only drawn if film.labelDemo() is called
  }, window.filmConfig || {});

  if (location.origin !== cfg.origin) throw new Error(`Capture is restricted to ${cfg.origin}`);
  if (innerWidth !== cfg.width || innerHeight !== cfg.height) throw new Error(`Capture viewport must be ${cfg.width}×${cfg.height}, got ${innerWidth}×${innerHeight}`);

  const style = document.createElement('style');
  style.textContent = `nextjs-portal{display:none!important}html{overflow:hidden!important;scroll-behavior:auto!important;background:${cfg.background}}body{width:${cfg.width}px!important;margin:0!important;position:relative!important;transform-origin:0 0!important;cursor:none!important}body *{cursor:none!important}#film-cursor{position:fixed;left:0;top:0;width:52px;height:64px;pointer-events:none;z-index:2147483647;filter:drop-shadow(0 3px 3px #00000044);transform:translate(-100px,-100px)}#film-demo-label{position:fixed;top:28px;right:32px;z-index:2147483646;background:#222;color:#fff;padding:10px 18px;font:500 16px system-ui,sans-serif;letter-spacing:.08em;pointer-events:none}`;
  document.head.append(style);

  const cursor = document.createElement('div');
  cursor.id = 'film-cursor';
  cursor.setAttribute('aria-hidden', 'true');
  cursor.innerHTML = `<svg viewBox="0 0 52 64" width="52" height="64"><path d="M4 3L43 36L26 38L35 56L25 61L16 42L4 54Z" fill="${cfg.cursorFill}" stroke="${cfg.cursorStroke}" stroke-width="2.5" stroke-linejoin="round"/></svg>`;
  document.documentElement.append(cursor);
  window.scrollTo(0, 0);

  const W = cfg.width, H = cfg.height;

  const film = window.film = {
    config: cfg, log: [], cursor, point: {x: W - 130, y: H - 180}, pose: {z: 1, x: 0, y: 0},

    sleep: ms => new Promise(resolve => setTimeout(resolve, ms)),

    async wait(check, label, timeout = 45000) {
      const start = performance.now();
      while (!check()) {
        if (performance.now() - start > timeout) throw new Error(`Timed out: ${label}`);
        await film.sleep(40);
      }
    },

    button(name) {
      const element = [...document.querySelectorAll('button')].find(button => (button.getAttribute('aria-label') || button.textContent.trim()).toLowerCase() === name.toLowerCase());
      if (!element) throw new Error(`Missing button: ${name}`);
      return element;
    },

    // Fonts resolved and every image decoded. Call before the first recorded frame:
    // a late-arriving image is a visible pop in an otherwise deterministic capture.
    async ready() {
      await document.fonts.ready;
      if (!film.editorial) await film.wait(() => document.images.length > 0, 'page images to mount', 20000);
      const images = [...document.images];
      for (const image of images) image.loading = 'eager';
      await Promise.race([
        Promise.all(images.map(image => image.decode())),
        film.sleep(45000).then(() => { throw new Error('Image decode timeout'); })
      ]);
      if (images.some(image => !image.complete || !image.naturalWidth)) throw new Error('An image failed to load');
      film.log.push({event: 'assets-ready', images: images.length, fonts: document.fonts.status});
      return images.length;
    },

    // Jump every finite entrance animation to its end (for shots that start mid-page).
    settle() {
      for (const animation of document.getAnimations()) {
        if (Number.isFinite(animation.effect?.getComputedTiming().endTime)) {
          try { animation.finish(); } catch {}
        }
      }
    },

    // The page is rasterised once at the shot's largest zoom (film.raster); the camera is a
    // compositor transform on top, so motion is sub-pixel smooth and never re-lays out text.
    // This is why you zoom in-page instead of cropping the recording afterwards.
    setCamera(pose) {
      film.pose = pose;
      const r = film.raster ??= pose.z;
      const body = document.body.style;
      if (body.zoom !== String(r)) { body.zoom = String(r); body.willChange = 'transform'; }
      body.transform = `translate(${pose.x / r}px, ${pose.y / r}px) scale(${pose.z / r})`;
    },

    // Pose that puts page point (cx, cy) at the centre of the frame at zoom z.
    poseAt(cx, cy, z) { return {z, x: W / 2 - cx * z, y: H / 2 - cy * z}; },

    // Page-space box of an element, independent of the current camera.
    pageBox(element) {
      const saved = film.pose;
      film.setCamera({z: 1, x: 0, y: 0});
      const b = element.getBoundingClientRect();
      film.setCamera(saved);
      return {x: b.x, y: b.y, width: b.width, height: b.height, cx: b.x + b.width / 2, cy: b.y + b.height / 2};
    },

    // Set film.raster to the shot's LARGEST z before the first setCamera call, or the
    // shot rasterises at its opening zoom and looks soft once it pushes in.
    camera(from, to, seconds) {
      film.setCamera(from);
      if (window.captureStatic) return Promise.resolve();   // diagnostic: hold the opening pose
      let start;
      return new Promise(resolve => {
        function frame(now) {
          start ??= now;
          const t = Math.min(1, (now - start) / (seconds * 1000));
          const p = t * (1.12 - .12 * t);
          film.setCamera(Object.fromEntries(['z', 'x', 'y'].map(key => [key, from[key] + (to[key] - from[key]) * p])));
          if (t < 1) requestAnimationFrame(frame); else resolve();
        }
        requestAnimationFrame(frame);
      });
    },

    showCursor(x = W - 130, y = H - 180) {
      film.point = {x, y};
      cursor.style.transform = `translate3d(${x}px,${y}px,0)`;
    },

    // Travel to the target, then click. A click with no travel reads as a jump cut.
    async glide(target, seconds = .55, click = true) {
      const element = typeof target === 'function' ? target() : target;
      if (!element?.isConnected) throw new Error('Cursor target is missing');
      const origin = {...film.point};
      let start;
      await new Promise(resolve => {
        function frame(now) {
          start ??= now;
          const t = Math.min(1, (now - start) / (seconds * 1000));
          const p = t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
          const box = element.getBoundingClientRect();
          const targetPoint = {x: box.x + box.width / 2, y: box.y + box.height / 2};
          film.showCursor(origin.x + (targetPoint.x - origin.x) * p, origin.y + (targetPoint.y - origin.y) * p);
          if (t < 1) requestAnimationFrame(frame); else resolve();
        }
        requestAnimationFrame(frame);
      });
      const box = element.getBoundingClientRect();
      if (box.width <= 0 || box.height <= 0 || film.point.x < 0 || film.point.x > W || film.point.y < 0 || film.point.y > H) {
        throw new Error(`Cursor target is outside capture: ${element.textContent.trim()}`);
      }
      if (click) {
        cursor.firstElementChild.animate([{transform: 'scale(1)'}, {transform: 'scale(.87)'}, {transform: 'scale(1)'}], {duration: 190});
        element.click();
        film.log.push({event: 'click', label: element.getAttribute('aria-label') || element.textContent.trim(), at: performance.now() - film.actionStart});
        await film.sleep(60);
      }
    },

    async setInput(selector, value) {
      const input = document.querySelector(selector);
      if (!input) throw new Error(`Missing field: ${selector}`);
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
      setter.call(input, value);
      input.dispatchEvent(new Event('input', {bubbles: true}));
      await film.sleep(30);
    },

    async type(selector, text, delay = 55) {
      const input = document.querySelector(selector);
      await film.glide(input, .25);
      input.focus();
      let value = input.value;
      for (const char of text) {
        value += char;
        await film.setInput(selector, value);
        await film.sleep(delay);
      }
      film.log.push({event: 'typed-fictional-detail', field: selector, characters: text.length});
    },

    // Mark a fake checkout / payment screen on camera so the footage can't read as real.
    labelDemo(text = cfg.demoLabel || 'DEMO') {
      if (!document.querySelector('#film-demo-label')) {
        const label = document.createElement('div');
        label.id = 'film-demo-label';
        label.textContent = text;
        document.documentElement.append(label);
      }
    },

    async begin() {
      await film.sleep(200);                            // lead-in, kept as a head handle
      film.actionStart = performance.now();
      film.startTick = window.filmClock?.ticks ?? null;
    },

    // Pad the shot out to its planned length, and mark the window the plan asked for so the
    // take can be trimmed to it exactly. What's outside that window is head/tail handles.
    async finish(seconds, checks = {}) {
      const remaining = seconds * 1000 - (performance.now() - film.actionStart);
      if (remaining > 0) await film.sleep(remaining);
      const elapsed = (performance.now() - film.actionStart) / 1000;
      film.endTick = window.filmClock?.ticks ?? null;
      await film.sleep(180);                            // settle, kept as a tail handle
      return {plannedSeconds: seconds, actionElapsedSeconds: elapsed,
              startTick: film.startTick, endTick: film.endTick, checks, log: film.log};
    }
  };

  return {installed: true, viewport: [innerWidth, innerHeight], url: location.href};
})()
