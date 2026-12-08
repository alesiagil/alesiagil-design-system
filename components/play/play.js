// Play: the big logo on Home is a game, after Boxbollen, the boxing reflex ball on an elastic cord.
// The A is the head; the pink ball is tied to its tip. Punch it and it flies away into the screen,
// then the cord snaps it straight back at you. Punch it again as it comes back, while it's big and
// close. Every punch in time counts; miss, and it bops you and the streak is over. The rhythm
// speeds up as your streak grows.
// Include once per page, with `defer`. Markup and states: components/play/index.html.
//
// The cord is a spring: out and back follows a sine, like a real elastic. The first trip out and
// back takes half of --motion-duration-swing, the system's swing rhythm, and each punch in a row
// makes the next one quicker. Distances are in logo units (the SVG's viewBox), so it plays the same
// at every size.
(() => {
  const VIEW = { x: -4, y: -4, w: 212 };   // the logo's viewBox
  const PIVOT = { x: 57.05, y: 2 };        // the A's tip, where the cord is tied
  const REST = { x: 57.05, y: 88.54 };     // the ball's place in the A
  const R = 27.55;                         // the ball
  const FAR = 0.5;                         // at the far end of the cord the ball looks this small
  const NEAR = 1.45;                       // in your face, it looks this big
  const RISE = 0.45;                       // share of the way to the A's tip it rises as it flies off
  const DRIFT = 20;                        // it never comes back quite straight: sideways drift
  const OPEN = 0.72;                       // the window to punch opens this far into the trip...
  const CLOSE = 1.22;                      // ...and closes here, when it reaches your face
  const SPEEDUP = 0.965;                   // each punch in a row makes the next trip this much quicker
  const FASTEST = 480;                     // ms: the quickest trip out and back
  const BOP = 380;                         // ms: the miss, the ball in your face
  const HOME = 420;                        // ms: settling back into the A after a miss
  const WHIFF = 320;                       // ms: punch too early and your fist needs this long to come back
  const FIST = 3;                          // the pointer counts as a small fist this wide
  const MIN_PUNCH = 150;                   // slower than this into the ball is a pointer passing by, not a punch
  const BEST_KEY = 'alesiagil-play-best';  // your best streak, kept in this browser only

  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const hover = matchMedia('(hover: hover)');
  const ms = v => (v.trim().endsWith('ms') ? parseFloat(v) : parseFloat(v) * 1000) || 1600;
  const FIRST = ms(getComputedStyle(document.documentElement).getPropertyValue('--motion-duration-swing')) / 2;
  const readBest = () => { try { return +localStorage.getItem(BEST_KEY) || 0; } catch { return 0; } };
  const saveBest = n => { try { localStorage.setItem(BEST_KEY, n); } catch { /* private mode: keep it for this visit */ } };
  const ease = t => 1 - (1 - t) ** 3;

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

    // phase: rest (in the A), fly (out and back), bop (missed: in your face), home (settling back)
    let phase = 'rest', t0 = 0, trip = FIRST, side = 1, fromZ = 0, fromX = 0;
    let z = 0, x = 0;                      // depth (1 far, 0 home, below 0 coming at you) and sideways drift
    let squash = 0, squashAt = 0, raf = 0;
    let streak = 0, best = readBest(), bestBefore = best;
    let playing = false, near = false, focused = false;
    let lockUntil = 0, lastPress = -1e9, ptr = null, endTimer = 0, scrollAt = 0, nextSide = 1;

    // ---------- where the ball is ----------
    const scaleAt = d => (d >= 0 ? 1 - (1 - FAR) * d : 1 + (NEAR - 1) * Math.min(1, -d / 0.7));
    const ballAt = () => {
      const up = Math.max(z, 0) * RISE, down = Math.max(-z, 0) * 10;
      return { x: REST.x + x, y: REST.y + (PIVOT.y - REST.y) * up + down, s: scaleAt(z) };
    };
    const light = b => {
      if (!hero) return;
      const s = svg.getBoundingClientRect(), h = hero.getBoundingClientRect(), k = s.width / VIEW.w;
      hero.style.setProperty('--hero-light-x', ((s.left - h.left + (b.x - VIEW.x) * k) / h.width * 100).toFixed(2) + '%');
      hero.style.setProperty('--hero-light-y', ((s.top - h.top + (b.y - VIEW.y) * k) / h.height * 100).toFixed(2) + '%');
    };
    const render = () => {
      const b = ballAt(), c = `${REST.x} ${REST.y}`;
      let t = `translate(${(b.x - REST.x).toFixed(2)} ${(b.y - REST.y).toFixed(2)}) translate(${c}) scale(${b.s.toFixed(3)})`;
      if (squash > 0.003) {
        const a = (squashAt * 180 / Math.PI).toFixed(1);
        t += ` rotate(${a}) scale(${(1 - squash).toFixed(3)} ${(1 + squash * 0.6).toFixed(3)}) rotate(${-a})`;
      }
      t += ` translate(${-REST.x} ${-REST.y})`;
      balls.forEach(g => g.setAttribute('transform', t));
      string.setAttribute('x2', b.x.toFixed(2));
      string.setAttribute('y2', b.y.toFixed(2));
      light(isStill() ? REST : b);
    };

    // ---------- the loop ----------
    const tick = now => {
      const t = now - t0;
      if (phase === 'fly') {
        const p = t / trip;
        if (isStill()) {                                   // reduced motion: far, then near. Steps, no flight
          z = p < OPEN ? 1 : -0.35; x = p < OPEN ? side * DRIFT : 0;
        } else {
          z = Math.sin(Math.PI * p);                       // the elastic: out, back, and on toward you
          x = side * DRIFT * Math.sin(Math.PI * Math.min(p, 1));
        }
        if (p > CLOSE) miss(now);
      } else if (phase === 'bop') {
        z = -0.7;
        if (t > BOP) { phase = 'home'; t0 = now; fromZ = z; fromX = x; }
      } else if (phase === 'home') {
        const p = isStill() ? 1 : Math.min(1, t / HOME);
        z = fromZ * (1 - ease(p)); x = fromX * (1 - ease(p));
        if (p >= 1) { phase = 'rest'; z = 0; x = 0; }
      } else {                                             // rest, or the small bob when you arrive
        const p = t / 700;
        z = isStill() || p >= 1 ? 0 : 0.12 * Math.sin(Math.PI * 2 * p) * (1 - p);
      }
      squash *= 0.8;
      render();
      raf = phase === 'rest' && z === 0 && squash < 0.003 ? 0 : requestAnimationFrame(tick);
    };
    const run = () => { if (!raf) raf = requestAnimationFrame(tick); };

    // ---------- status line ----------
    const hint = () => (focused && !near ? 'Space: punch · Esc: stop' : hover.matches ? 'Punch the ball' : 'Tap the ball');
    const say = text => { status.textContent = text; play.classList.add('has-status'); };
    const awake = () => near || focused || playing || !hover.matches;
    const refresh = () => {
      play.classList.toggle('is-awake', awake());
      if (playing) return;
      if (awake()) say(hint()); else play.classList.remove('has-status');
    };
    // cleared first, so the same result twice in a row is still read out
    const announce = text => { live.textContent = ''; setTimeout(() => { live.textContent = text; }, 50); };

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
      if (phase === 'fly') { phase = 'home'; t0 = performance.now(); fromZ = z; fromX = x; run(); }
      document.documentElement.classList.remove('is-playing');
      refresh();
    };
    function endStreak(quiet) {
      const n = streak, record = n > bestBefore && bestBefore > 0;
      streak = 0;
      bestBefore = best;
      announce(`Streak over: ${n} ${n === 1 ? 'punch' : 'punches'}.${record ? ' New best.' : ''} Best ${best}.`);
      if (quiet) return;
      say(record ? `New best: ${n}` : `Missed · ${n} in a row`);
      endTimer = setTimeout(endPlay, 2600);
    }
    const miss = now => {
      phase = 'bop'; t0 = now; trip = FIRST;
      if (!isStill()) { play.classList.remove('is-bopped'); void play.offsetWidth; play.classList.add('is-bopped'); }
      if (streak) endStreak();
    };
    const flash = sweet => {
      if (isStill()) return;
      const b = ballAt();
      ring.setAttribute('cx', b.x.toFixed(2));
      ring.setAttribute('cy', b.y.toFixed(2));
      ring.setAttribute('r', (R * b.s).toFixed(2));
      ring.classList.toggle('is-sweet', sweet);
      ring.classList.remove('is-on');
      void ring.getBBox();   // restart the ring's animation
      ring.classList.add('is-on');
    };

    // A punch. dir: which way it sends the ball (-1 left, 1 right). at: the angle it's hit from, for the squash.
    const punch = (dir, at, now) => {
      if (now < lockUntil || phase === 'bop' || phase === 'home') return false;
      const p = (now - t0) / trip;
      if (phase === 'fly' && p < OPEN) { lockUntil = now + WHIFF; say('Too early'); return false; }   // a whiff
      clearTimeout(endTimer);
      const sweet = phase === 'fly' && Math.abs(p - 1) < 0.08;                     // right as it gets home
      trip = phase === 'fly' ? Math.max(FASTEST, trip * SPEEDUP) : FIRST;
      phase = 'fly'; t0 = now; side = dir || nextSide; nextSide = -side;
      squash = isStill() ? 0 : 0.22; squashAt = at;
      flash(sweet);
      streak++;
      if (streak > best) { best = streak; saveBest(best); }
      if (!playing) startPlay();
      say(streak > bestBefore && bestBefore > 0 ? `${streak} in a row · new best` : best > streak ? `${streak} in a row · best ${best}` : `${streak} in a row`);
      run();
      return true;
    };

    // ---------- pointer: mouse, pen and touch ----------
    const toLogo = e => {
      const s = svg.getBoundingClientRect(), k = s.width / VIEW.w;
      return { x: (e.clientX - s.left) / k + VIEW.x, y: (e.clientY - s.top) / k + VIEW.y };
    };
    // a swipe through the ball is a punch
    area.addEventListener('pointermove', e => {
      const p = toLogo(e), t = e.timeStamp;
      if (ptr && t - ptr.t > 0 && t - ptr.t < 120) {   // after a pause, start fresh instead of jumping
        const dt = Math.max((t - ptr.t) / 1000, 1 / 240);
        const vx = (p.x - ptr.x) / dt, vy = (p.y - ptr.y) / dt;
        // the closest the fist came to the ball's center on its way here
        const b = ballAt(), sx = p.x - ptr.x, sy = p.y - ptr.y, l2 = sx * sx + sy * sy;
        const u = l2 ? Math.max(0, Math.min(1, ((b.x - ptr.x) * sx + (b.y - ptr.y) * sy) / l2)) : 1;
        const nx = b.x - (ptr.x + sx * u), ny = b.y - (ptr.y + sy * u), d = Math.hypot(nx, ny);
        // only once the ball is awake (you came to the logo, or you're playing), so a pointer on its way elsewhere never starts a game
        if ((near || playing) && d > 0 && d <= R * b.s + FIST && (vx * nx + vy * ny) / d > MIN_PUNCH) {
          if (punch(Math.sign(vx) || nextSide, Math.atan2(ny, nx), t)) lastPress = t;
        }
      }
      ptr = { x: p.x, y: p.y, t };
    });
    // so is a click or tap on it
    area.addEventListener('pointerdown', e => {
      const p = toLogo(e), b = ballAt(), d = Math.hypot(b.x - p.x, b.y - p.y);
      ptr = { x: p.x, y: p.y, t: e.timeStamp };
      if (d > R * b.s + FIST * 2) return;
      lastPress = e.timeStamp;
      punch(Math.sign(b.x - p.x) || nextSide, Math.atan2(b.y - p.y, b.x - p.x), e.timeStamp);
    });

    // the pointer arrives: wake up, and bob once on the cord to show it's elastic
    play.addEventListener('pointerenter', e => {
      if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
      near = true;
      refresh();
      if (phase === 'rest' && !raf && !isStill()) { t0 = performance.now(); run(); }
    });
    play.addEventListener('pointerleave', e => {
      if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
      near = false;
      refresh();
    });

    // ---------- keyboard, voice control and screen readers ----------
    // Space or Enter, or any click that didn't just land on the ball, is a punch.
    // Space and Enter punch on key down, not on release, so they're as quick as a click.
    // Holding a key down doesn't repeat punches.
    let keyed = false;
    button.addEventListener('keydown', e => {
      if (e.key !== ' ' && e.key !== 'Enter') return;
      e.preventDefault();
      if (e.key === ' ') keyed = true;   // Space still sends a click on release: it's the same punch
      if (!e.repeat) punch(nextSide, nextSide > 0 ? Math.PI : 0, performance.now());
    });
    button.addEventListener('keyup', e => { if (e.key === ' ') e.preventDefault(); });
    button.addEventListener('click', e => {
      if (keyed) { keyed = false; return; }
      if (e.detail !== 0 && e.timeStamp - lastPress < 400) return;   // the pointer already punched
      punch(nextSide, nextSide > 0 ? Math.PI : 0, performance.now());
    });
    // Esc stops play from anywhere on the page
    addEventListener('keydown', e => { if (e.key === 'Escape' && playing) endPlay(); });
    button.addEventListener('focus', () => { focused = button.matches(':focus-visible'); refresh(); });
    button.addEventListener('blur', () => { focused = false; refresh(); });

    // scrolling away ends play, so the page never stays stepped back behind you
    addEventListener('scroll', () => { if (playing && Math.abs(scrollY - scrollAt) > 48) endPlay(); }, { passive: true });
    addEventListener('resize', () => render());
    hover.addEventListener('change', refresh);

    play.classList.add('is-ready');
    render();
    refresh();
  });
})();
