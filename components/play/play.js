// Play: the big logo on Home is a game. The pink ball hangs on a string from the A's tip;
// hit it and keep it swinging. Every hit while it's still swinging counts toward the streak.
// Include once per page, with `defer`. Markup and states: components/play/index.html.
//
// It's a real pendulum, not a canned animation: gravity, a little air, and your hit.
// The swing's natural rhythm is the motion token --motion-duration-swing.
// Distances are in logo units (the SVG's viewBox), so it plays the same at every size.
(() => {
  const VIEW = { x: -4, y: -4, w: 212 };   // the logo's viewBox
  const PIVOT = { x: 57.05, y: 2 };        // the A's tip, where the string is tied
  const REST = { x: 57.05, y: 88.54 };     // the ball's place in the A
  const LEN = REST.y - PIVOT.y;            // the string
  const R = 27.55;                         // the ball
  const FIST = 3;                          // the pointer counts as a small fist this wide
  const DAMP = 0.45;                       // per second: how fast a swing dies down
  const DRAG = 0.012;                      // extra air at speed, so big hits don't run away
  const BOUNCE = 0.85;                     // how springy a hit is
  const WEIGHT = 0.55;                     // the ball's heft: share of the fist's speed it can take
  const MAX_SPIN = 7.2;                    // radians per second: the hardest hit swings it high, never over the top
  const MAX_FIST = 1400;                   // fastest pointer that counts, logo units per second
  const MIN_PUNCH = 40;                    // slower than this into the ball is a brush, not a hit
  const MIN_KICK = 0.9;                    // a hit straight down the string still swings it a little
  const COOLDOWN = 150;                    // ms between hits, so one swipe is one hit
  const TAP = 300;                         // a click or tap hits at this speed
  const KEY = 3.2;                         // a key press, in radians per second
  const NUDGE = 0.55;                      // the small sway when the pointer arrives
  const ALIVE = 0.12;                      // radians: below this swing the streak is over
  const STEP = 0.5;                        // reduced motion: how far a hit steps the ball out
  const STEP_HOLD = 1400;                  // reduced motion: ms before it steps back home
  const BEST_KEY = 'alesiagil-play-best';  // your best streak, kept in this browser only

  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const hover = matchMedia('(hover: hover)');
  const ms = v => (v.trim().endsWith('ms') ? parseFloat(v) : parseFloat(v) * 1000) || 1600;
  const period = ms(getComputedStyle(document.documentElement).getPropertyValue('--motion-duration-swing')) / 1000;
  const W2 = (2 * Math.PI / period) ** 2;  // gravity over length, from the swing's rhythm
  const energyAt = angle => W2 * (1 - Math.cos(angle));
  const E_ALIVE = energyAt(ALIVE);
  const E_REST = energyAt(0.004);
  const clamp = (v, m) => Math.max(-m, Math.min(m, v));
  const readBest = () => { try { return +localStorage.getItem(BEST_KEY) || 0; } catch { return 0; } };
  const saveBest = n => { try { localStorage.setItem(BEST_KEY, n); } catch { /* private mode: keep it for this visit */ } };

  document.querySelectorAll('[data-play]').forEach(play => {
    const svg = play.querySelector('svg');
    const balls = play.querySelectorAll('.play__ball');   // the ball and its cut-outs in the masks
    const string = play.querySelector('.play__string');
    const ring = play.querySelector('.play__ring');
    const button = play.querySelector('.play__button');
    const status = play.querySelector('.play__status');
    const live = play.querySelector('.play__live');
    const hero = play.closest('.hero');
    const area = hero || document;
    const forcedStill = play.dataset.playMotion === 'off';   // the demo's reduced-motion preview
    const isStill = () => forcedStill || still.matches;

    let th = 0, om = 0;                 // angle from straight down, and its speed
    let squash = 0, squashAt = 0;       // the ball flattens a little where it's hit
    let raf = 0, last = 0;
    let streak = 0, best = readBest(), bestBefore = best;
    let playing = false, near = false, focused = false, lastHit = -1e9, nextDir = 1;
    let ptr = null, stepTimer = 0, endTimer = 0, scrollAt = 0;

    // ---------- drawing ----------
    const ballAt = () => ({ x: PIVOT.x + LEN * Math.sin(th), y: PIVOT.y + LEN * Math.cos(th) });
    const light = b => {
      if (!hero) return;
      const s = svg.getBoundingClientRect(), h = hero.getBoundingClientRect(), k = s.width / VIEW.w;
      hero.style.setProperty('--hero-light-x', ((s.left - h.left + (b.x - VIEW.x) * k) / h.width * 100).toFixed(2) + '%');
      hero.style.setProperty('--hero-light-y', ((s.top - h.top + (b.y - VIEW.y) * k) / h.height * 100).toFixed(2) + '%');
    };
    const render = () => {
      const b = ballAt();
      let t = `translate(${(b.x - REST.x).toFixed(2)} ${(b.y - REST.y).toFixed(2)})`;
      if (squash > 0.003) {
        const a = (squashAt * 180 / Math.PI).toFixed(1), c = `${REST.x} ${REST.y}`;
        t += ` rotate(${a} ${c}) translate(${c}) scale(${(1 - squash).toFixed(3)} ${(1 + squash * 0.6).toFixed(3)}) translate(${-REST.x} ${-REST.y}) rotate(${-a} ${c})`;
      }
      balls.forEach(g => g.setAttribute('transform', t));
      string.setAttribute('x2', b.x.toFixed(2));
      string.setAttribute('y2', b.y.toFixed(2));
      light(isStill() ? REST : b);
    };

    // ---------- the pendulum ----------
    const energy = () => om * om / 2 + energyAt(th);
    const advance = dt => {
      const n = Math.ceil(dt * 240), h = dt / n;   // small steps keep a fast swing accurate
      for (let i = 0; i < n; i++) {
        om += (-W2 * Math.sin(th) - DAMP * om - DRAG * om * Math.abs(om)) * h;
        th += om * h;
      }
      if (th > Math.PI) th -= 2 * Math.PI; else if (th < -Math.PI) th += 2 * Math.PI;
      squash *= Math.exp(-dt * 14);
    };
    const tick = now => {
      const dt = last ? Math.min((now - last) / 1000, 0.05) : 1 / 60;
      last = now;
      advance(dt);
      if (streak && energy() < E_ALIVE) endStreak();
      if (energy() < E_REST && squash < 0.003) { th = 0; om = 0; squash = 0; render(); raf = 0; last = 0; return; }
      render();
      raf = requestAnimationFrame(tick);
    };
    const run = () => { if (!raf) { last = 0; raf = requestAnimationFrame(tick); } };

    // ---------- status line ----------
    const hint = () => (focused && !near ? 'Space: hit · Esc: stop' : hover.matches ? 'Hit the ball' : 'Tap the ball');
    const say = text => { status.textContent = text; play.classList.add('has-status'); };
    const awake = () => near || focused || playing || !hover.matches;
    const refresh = () => {
      play.classList.toggle('is-awake', awake());
      if (playing) return;
      if (awake()) say(hint()); else play.classList.remove('has-status');
    };

    // ---------- playing ----------
    const startPlay = () => {
      playing = true;
      scrollAt = scrollY;
      document.documentElement.classList.add('is-playing');
      refresh();
    };
    const endPlay = () => {
      clearTimeout(endTimer);
      if (!playing) return;
      playing = false;
      if (streak) endStreak(true);
      document.documentElement.classList.remove('is-playing');
      refresh();
    };
    const score = () => {
      clearTimeout(endTimer);
      streak++;
      if (streak > best) { best = streak; saveBest(best); }
      if (!playing) startPlay();
      say(streak > bestBefore && bestBefore > 0 ? `${streak} in a row · new best` : best > streak ? `${streak} in a row · best ${best}` : `${streak} in a row`);
    };
    function endStreak(quiet) {
      const n = streak;
      streak = 0;
      const record = n > bestBefore && bestBefore > 0;
      bestBefore = best;
      // cleared first, so the same result twice in a row is still read out
      live.textContent = '';
      setTimeout(() => { live.textContent = `Streak over: ${n} ${n === 1 ? 'hit' : 'hits'}.${record ? ' New best.' : ''} Best ${best}.`; }, 50);
      if (quiet) return;
      say(record ? `New best: ${n}` : `${n} in a row · best ${best}`);
      endTimer = setTimeout(endPlay, 2600);
    }
    const flash = () => {
      if (isStill()) return;
      const b = ballAt();
      ring.setAttribute('cx', b.x.toFixed(2));
      ring.setAttribute('cy', b.y.toFixed(2));
      ring.classList.remove('is-on');
      void ring.getBBox();   // restart the ring's animation
      ring.classList.add('is-on');
    };

    // reduced motion: the ball steps out to one side, waits, and steps home
    const stepTo = dir => {
      th = dir * STEP; om = 0; render();
      clearTimeout(stepTimer);
      stepTimer = setTimeout(() => { th = 0; render(); if (streak) endStreak(); }, STEP_HOLD);
    };

    // a hit. (nx, ny): from the fist to the ball's center. (vx, vy): the fist's speed.
    const punch = (nx, ny, vx, vy, now) => {
      if (now - lastHit < COOLDOWN) return;
      const into = vx * nx + vy * ny;                       // how fast the fist moves into the ball
      if (into < MIN_PUNCH) return;                         // brushing past or pulling away
      const tx = Math.cos(th), ty = -Math.sin(th);          // the way the ball can move along its arc
      const closing = om * LEN * (tx * nx + ty * ny) - into; // negative: they're closing in
      if (closing >= 0) return;
      const push = -(1 + BOUNCE) * WEIGHT * closing;
      let kick = push * (tx * nx + ty * ny) / LEN;
      if (Math.abs(kick) < MIN_KICK) kick = MIN_KICK * (Math.sign(vx * tx + vy * ty) || Math.sign(nx) || nextDir);
      lastHit = now;
      if (isStill()) { stepTo(Math.sign(kick)); score(); return; }
      om = clamp(om + kick, MAX_SPIN);
      squash = Math.min(0.22, push / 1800);
      squashAt = Math.atan2(ny, nx);
      flash();
      score();
      run();
    };
    const keyHit = dir => {
      lastHit = -1e9;
      if (isStill()) { stepTo(dir); score(); return; }
      om = clamp(om + dir * KEY, MAX_SPIN);
      squash = 0.12;
      squashAt = dir > 0 ? 0 : Math.PI;
      flash();
      score();
      run();
    };

    // ---------- pointer: mouse, pen and touch ----------
    const toLogo = e => {
      const s = svg.getBoundingClientRect(), k = s.width / VIEW.w;
      return { x: (e.clientX - s.left) / k + VIEW.x, y: (e.clientY - s.top) / k + VIEW.y };
    };
    area.addEventListener('pointermove', e => {
      const p = toLogo(e), t = e.timeStamp;
      if (ptr && t - ptr.t > 0 && t - ptr.t < 120) {   // after a pause, start fresh instead of jumping
        const dt = Math.max((t - ptr.t) / 1000, 1 / 240);
        let vx = (p.x - ptr.x) / dt, vy = (p.y - ptr.y) / dt;
        const speed = Math.hypot(vx, vy);
        if (speed > MAX_FIST) { vx *= MAX_FIST / speed; vy *= MAX_FIST / speed; }
        // the closest the fist came to the ball's center on its way here
        const b = ballAt(), sx = p.x - ptr.x, sy = p.y - ptr.y, l2 = sx * sx + sy * sy;
        const u = l2 ? Math.max(0, Math.min(1, ((b.x - ptr.x) * sx + (b.y - ptr.y) * sy) / l2)) : 1;
        const nx = b.x - (ptr.x + sx * u), ny = b.y - (ptr.y + sy * u), d = Math.hypot(nx, ny);
        if (d <= R + FIST) {
          if (d > 0) punch(nx / d, ny / d, vx, vy, t);
          else if (speed) punch(vx / speed, vy / speed, vx, vy, t);
        }
      }
      ptr = { x: p.x, y: p.y, t };
    });
    area.addEventListener('pointerdown', e => {
      const p = toLogo(e), b = ballAt(), d = Math.hypot(b.x - p.x, b.y - p.y);
      ptr = { x: p.x, y: p.y, t: e.timeStamp };
      if (d > R + FIST * 2) return;
      // a click or tap hits from where you touch it, away from your finger
      const nx = d ? (b.x - p.x) / d : nextDir, ny = d ? (b.y - p.y) / d : 0;
      if (d < R * 0.25) nextDir = -nextDir;
      punch(nx, ny, nx * TAP, ny * TAP, e.timeStamp);
    });

    // the pointer arrives: wake up, and sway a little to show it hangs
    play.addEventListener('pointerenter', e => {
      if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
      near = true;
      refresh();
      if (!isStill() && !raf && !playing) {
        const b = ballAt(), p = toLogo(e);
        om += NUDGE * (p.x < b.x ? 1 : -1);
        run();
      }
    });
    play.addEventListener('pointerleave', e => {
      if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
      near = false;
      refresh();
    });

    // ---------- keyboard and screen readers ----------
    // Space or Enter (and a screen reader's click) keeps it going the way it swings.
    // A click that didn't just land on the ball (voice control, switch access, a tap on the A) hits it too.
    button.addEventListener('click', e => {
      if (e.detail !== 0 && e.timeStamp - lastHit < 400) return;   // the pointer already did the hitting
      const dir = Math.sign(om) || nextDir;
      nextDir = -dir;
      keyHit(dir);
    });
    button.addEventListener('keydown', e => {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); keyHit(e.key === 'ArrowLeft' ? -1 : 1); }
    });
    // Esc stops play from anywhere on the page, not only on the logo
    addEventListener('keydown', e => { if (e.key === 'Escape' && playing) endPlay(); });
    button.addEventListener('focus', () => { focused = button.matches(':focus-visible'); refresh(); });
    button.addEventListener('blur', () => { focused = false; refresh(); });

    // scrolling away ends play, so the page never stays dimmed behind you
    addEventListener('scroll', () => { if (playing && Math.abs(scrollY - scrollAt) > 48) endPlay(); }, { passive: true });
    addEventListener('resize', () => render());
    // reduced motion switched on mid-game: put the ball home at once
    still.addEventListener('change', () => { if (isStill()) { cancelAnimationFrame(raf); raf = 0; th = 0; om = 0; squash = 0; render(); } });
    hover.addEventListener('change', refresh);

    play.classList.add('is-ready');
    render();
    refresh();
  });
})();
