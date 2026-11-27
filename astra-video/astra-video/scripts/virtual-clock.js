(() => {
  // Deterministic page clock: the recorder advances time one frame at a time.
  // Timers, rAF, performance.now, Date and every Web Animation follow this clock.
  const clock = window.filmClock = {now: performance.now(), timers: new Map(), nextId: 1, rafs: new Map(), tracked: new Set(), ticks: 0};
  const RealDate = Date;
  const dateOffset = RealDate.now() - clock.now;
  performance.now = () => clock.now;
  window.Date = class extends RealDate {
    constructor(...args) { super(...(args.length ? args : [clock.now + dateOffset])); }
    static now() { return clock.now + dateOffset; }
  };
  window.setTimeout = (fn, ms = 0, ...args) => { const id = clock.nextId++; clock.timers.set(id, {at: clock.now + Math.max(0, Number(ms) || 0), fn, args}); return id; };
  window.setInterval = (fn, ms = 0, ...args) => { const id = clock.nextId++; const period = Math.max(1, Number(ms) || 0); clock.timers.set(id, {at: clock.now + period, fn, args, period}); return id; };
  window.clearTimeout = window.clearInterval = id => clock.timers.delete(id);
  window.requestAnimationFrame = fn => { const id = clock.nextId++; clock.rafs.set(id, fn); return id; };
  window.cancelAnimationFrame = id => clock.rafs.delete(id);

  const adopt = (animation, reset) => {
    if (animation.playState === 'finished' || animation.playState === 'idle') return;
    animation.pause();
    if (reset) animation.currentTime = 0;
    clock.tracked.add(animation);
  };
  for (const animation of document.getAnimations()) adopt(animation, false);

  clock.tick = dt => {
    for (const animation of document.getAnimations()) if (!clock.tracked.has(animation)) adopt(animation, true);
    clock.now += dt;
    clock.ticks++;
    for (const animation of clock.tracked) {
      if (animation.playState === 'idle') { clock.tracked.delete(animation); continue; }
      try { animation.currentTime += dt; } catch { clock.tracked.delete(animation); }
    }
    for (let guard = 0; guard < 10000; guard++) {
      const due = [...clock.timers].filter(([, timer]) => timer.at <= clock.now).sort((a, b) => a[1].at - b[1].at);
      if (!due.length) break;
      for (const [id, timer] of due) {
        if (timer.period) timer.at += timer.period; else clock.timers.delete(id);
        try { timer.fn(...timer.args); } catch (error) { console.error(error); }
      }
    }
    const frames = [...clock.rafs.values()];
    clock.rafs.clear();
    for (const fn of frames) { try { fn(clock.now); } catch (error) { console.error(error); } }
    return {now: clock.now, pendingImages: [...document.images].filter(image => !image.complete).length};
  };
  return {clock: true, adopted: clock.tracked.size};
})()
