// Play: the big logo on Home is a game, after Boxbollen, the boxing reflex ball on an elastic cord,
// seen from above. The A is the head. The pink ball is tied to the middle of the A's base.
//
// Tapping the logo turns the hero into the court: the text steps aside, the G and the pill fade out,
// the A moves to the middle, and the ball drops out of it on its cord with a soft bounce. Click or
// tap the ball to punch it: it goes the way you hit it, the cord stretches and snaps it back, and it
// swings within a pendulum's range below the A. Punch it again before it springs back into the A.
// Every punch in a row counts; let it hit the A, or let it come to a stop, and the streak is over.
// Levels: 12 in a row, then 24, then 32 and up. The level is kept for this visit.
// Done or Esc ends the game.
// Include once per page, with `defer`. Markup and states: components/play/index.html.
//
// Distances are in logo units (the SVG's viewBox), so it plays the same at every size.
(() => {
  const VIEW = { x: -4, y: -4, w: 212 };   // the logo's viewBox
  const REST = { x: 57.05, y: 88.54 };     // the ball's place in the A
  const ANCHOR = { x: 57.05, y: 100.7 };   // the cord is tied to the middle of the A's base
  const CORD = 60;                         // the cord's length before it starts to stretch
  const SAG = 30;                          // the ball is heavy: hanging, it already stretches the cord this much
  const STRETCH = 2.8;                     // it stretches to at most this many times its length
  const HANG = { x: ANCHOR.x, y: ANCHOR.y + CORD + SAG };
  const R = 27.55;                         // the ball
  const A_SHAPE = [[57.1, 2], [112.5, 100.7], [1.6, 100.7]];   // the head, for the miss
  const SPRING = 12;                       // how hard a stretched cord pulls back
  const AIR = 0.3;                         // per second: how fast the ball slows down
  const BOUNCE = 0.7;                      // how much speed it keeps at the edge of its range
  const PUNCH = 250;                       // a punch dead center sends the ball off this fast (logo units a second)
  const GLANCE = 0.35;                     // a punch on the ball's edge loses this share of its power
  const COUNTER = 0.8;                     // a punch into a ball coming back at you gains up to this much: its own speed
  const BREEZE = 6;                        // hanging, the ball never quite stops: a faint sway (logo units a second²)
  const STOPPED = 18;                      // a ball slower than this for half a second has stopped
  const REACH = 6;                         // a click this close outside the ball still lands
  const LINKS = 14;                        // the cord is simulated as this many linked pieces
  // nobody has found the game yet: the logo shows its invitation once, at HINT_AT ms, for HINT_SHOW ms
  const HINT_AT = 4000, HINT_SHOW = 1600;
  const STEP_OUT = 700, STEP_BACK = 750;   // reduced motion: ms out, then ms near the A before it hits
  const BEST_KEY = 'alesiagil-play-best';  // your best streak, kept in this browser only
  const LEVEL_KEY = 'alesiagil-play-level'; // your level, kept for this visit only
  const LEVELS = [12, 24, 32, 48, 64, 96];  // punches in a row to clear each level; after that, 32 more each
  const goalOf = n => n <= LEVELS.length ? LEVELS[n - 1] : LEVELS[LEVELS.length - 1] + 32 * (n - LEVELS.length);
  // a finger is a blunt glove on a small court. On touch screens the punch drives the ball out and the
  // cord snaps it straight back at you, like the real ball, instead of swinging it side to side:
  // - steer: the widest angle a punch can go (radians). A steep punch turns the ball into a pendulum
  //   that swings across and never comes back, so a finger's punch stays within about 35°. (The swing
  //   people saw on iPhone was a second, phantom punch from Safari's late click, not the angle.)
  // - aim: how much where you tap on the ball steers it. spread: how far off your aim it can go.
  // - swing: how fast any sideways motion dies away, so it comes back along the line it went out on.
  // - vary: how much each punch's strength changes, so it comes back sooner or later than the last
  //   one (about 0.9 s at level 1, simulated, faster with each level): time to see it and react.
  const FEEL = {
    // mouse: quicker than it was, now that the phone game is harder. It comes back about a fifth sooner and
    // each punch varies a little, so you can't settle into one rhythm.
    mouse: { spring: SPRING * 1.6, punch: PUNCH * 1.3, aim: 1, spread: 0, swing: 0, vary: 0.12, steer: Infinity, paced: true },
    touch: { spring: SPRING * 2, punch: PUNCH * 1.5, aim: 1, spread: 0.1, swing: 3, vary: 0.15, steer: 0.6, paced: true },
  };
  // keys, switches, voice control and screen readers: the original, gentler pace, the same at every level
  FEEL.keys = { spring: SPRING, punch: PUNCH, aim: 1, spread: 0, swing: 0, vary: 0, steer: Infinity, paced: false };
  // each level is a little faster for pointers: the cord pulls harder and the punch flies faster, up to 40% by level 8
  const paceOf = n => Math.min(1.4, 1 + 0.06 * (n - 1));
  const jitter = amount => (Math.random() * 2 - 1) * amount;

  const still = matchMedia('(prefers-reduced-motion: reduce)');
  // shown inside another page's frame (embed.html): swipes there should still move that page
  let framed = false;
  try { framed = window.self !== window.top; } catch { framed = true; }
  if (framed) document.documentElement.classList.add('is-framed');
  // how far the ball swings either side of straight down, like a pendulum. The court's sides are
  // walls too, so a narrow phone doesn't have to shrink everything to fit the widest swing.
  const range = () => 75 * Math.PI / 180;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const readBest = () => { try { return +localStorage.getItem(BEST_KEY) || 0; } catch { return 0; } };
  const saveBest = n => { try { localStorage.setItem(BEST_KEY, n); } catch { /* private mode: keep it for this visit */ } };
  const readLevel = () => { try { return Math.max(1, +sessionStorage.getItem(LEVEL_KEY) || 1); } catch { return 1; } };
  const saveLevel = n => { try { sessionStorage.setItem(LEVEL_KEY, n); } catch { /* keep it in memory */ } };
  const ms = name => { const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim(); return v.endsWith('ms') ? parseFloat(v) : parseFloat(v) * 1000 || 0; };
  const easeOut = t => 1 - (1 - t) ** 3;
  const drop = t => {                       // falls, then one soft bounce
    if (t < 0.6) return (t / 0.6) ** 2;
    return 1 - 0.12 * Math.sin(Math.PI * (t - 0.6) / 0.4);
  };

  // the closest point on the A to (x, y), and whether (x, y) is inside it
  const nearestOnA = (x, y) => {
    let best = null, inside = true;
    for (let i = 0; i < 3; i++) {
      const [ax, ay] = A_SHAPE[i], [bx, by] = A_SHAPE[(i + 1) % 3];
      if ((bx - ax) * (y - ay) - (by - ay) * (x - ax) < 0) inside = false;
      const l2 = (bx - ax) ** 2 + (by - ay) ** 2;
      const u = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / l2));
      const px = ax + (bx - ax) * u, py = ay + (by - ay) * u, d = Math.hypot(x - px, y - py);
      if (!best || d < best.d) best = { x: px, y: py, d };
    }
    return { ...best, inside };
  };

  document.querySelectorAll('[data-play]').forEach(play => {
    const svg = play.querySelector('svg');
    const balls = play.querySelectorAll('.play__ball');   // the ball and its cut-outs in the masks
    const cord = play.querySelector('.play__cord');
    const ring = play.querySelector('.play__ring');
    const start = play.querySelector('.play__start');
    const court = play.querySelector('.play__court');
    const board = play.querySelector('.play__board');
    const count = play.querySelector('.play__count');
    const label = play.querySelector('.play__label');
    const done = play.querySelector('.play__done');
    const live = play.querySelector('.play__live');
    const hero = play.closest('.hero') || play.parentElement;
    const forcedStill = play.dataset.playMotion === 'off';   // the demo's reduced-motion preview
    const isStill = () => forcedStill || still.matches;
    // the goal, at the top of the court where the eye lands first: two testers needed it said out loud
    const rules = document.createElement('p');
    rules.className = 'play__rules';
    const levelTag = document.createElement('span');
    levelTag.className = 'play__level';
    const goalText = document.createElement('span');
    goalText.className = 'play__goal';
    // how far into this level's goal you are; the A's "3 of 12" says it in words, so this is a picture only
    const meter = document.createElement('span');
    meter.className = 'play__meter';
    meter.setAttribute('aria-hidden', 'true');
    meter.append(document.createElement('span'));
    rules.append(levelTag, meter, ' ', goalText);   // the space keeps "Level 1" and the rule apart when read aloud
    // screen readers hear the goal too: it's read with the court's own help, goal first
    const help = court.getAttribute('aria-describedby');
    rules.id = (help || 'play') + '-goal';
    court.setAttribute('aria-describedby', help ? `${rules.id} ${help}` : rules.id);
    // the court button, the scoreboard, the goal and Done belong to the whole hero, not to the logo
    hero.append(court, board, rules, done);

    // phase: rest (in the A), drop (falling out on its cord), ready (hanging), live (in play),
    // home (going back into the A).
    // Reduced motion uses out and back instead of live.
    let phase = 'rest', t0 = 0, from = { ...REST };
    let x = REST.x, y = REST.y, vx = 0, vy = 0;
    let raf = 0, last = 0, slowSince = 0;
    let streak = 0, best = readBest(), bestBefore = best;
    let level = readLevel(), feel = FEEL.mouse;
    const pace = () => feel.paced ? paceOf(level) : 1;
    const setRules = () => {
      levelTag.textContent = `Level ${level}`;
      goalText.textContent = `Punch the ball ${goalOf(level)} times in a row, before it swings back into the A.`;
      progress();
    };
    const progress = () => rules.style.setProperty('--play-progress', Math.min(1, streak / goalOf(level)).toFixed(3));
    setRules();
    let aWidth = 0, labelH = 0, walls = null, staged = false, scrollAt = 0, stepDir = { x: 0, y: 1 }, nextAngle = 0.3;
    let rope = [];

    // ---------- the court, in logo units ----------
    const units = () => { const s = svg.getBoundingClientRect(); return { s, k: s.width / VIEW.w }; };
    const toLogo = e => { const { s, k } = units(); return { x: (e.clientX - s.left) / k + VIEW.x, y: (e.clientY - s.top) / k + VIEW.y }; };

    // ---------- the cord: a chain of short links, so it bends when slack and trails the ball ----------
    const resetRope = () => {
      rope = Array.from({ length: LINKS + 1 }, (_, i) => {
        const t = i / LINKS, px = ANCHOR.x + (x - ANCHOR.x) * t, py = ANCHOR.y + (y - ANCHOR.y) * t;
        return { x: px, y: py, px, py };
      });
    };
    const stepRope = () => {
      const n = rope.length - 1;
      for (let i = 1; i < n; i++) {                 // each link keeps a little of its own motion
        const p = rope[i], dx = (p.x - p.px) * 0.94, dy = (p.y - p.py) * 0.94;
        p.px = p.x; p.py = p.y; p.x += dx; p.y += dy;
      }
      const d = Math.hypot(x - ANCHOR.x, y - ANCHOR.y);
      const seg = Math.max(CORD, d) / n;            // slack: the links bend. Stretched: they pull straight.
      for (let k = 0; k < 16; k++) {
        rope[0].x = ANCHOR.x; rope[0].y = ANCHOR.y; rope[n].x = x; rope[n].y = y;
        for (let i = 0; i < n; i++) {
          const a = rope[i], b = rope[i + 1], ex = b.x - a.x, ey = b.y - a.y, l = Math.hypot(ex, ey) || 1e-6;
          const f = (l - seg) / l / 2;
          if (i > 0) { a.x += ex * f; a.y += ey * f; }
          if (i + 1 < n) { b.x -= ex * f; b.y -= ey * f; }
        }
      }
      rope[n].x = x; rope[n].y = y;
    };
    const drawRope = () => {
      let d = `M${rope[0].x.toFixed(2)} ${rope[0].y.toFixed(2)}`;
      for (let i = 1; i < rope.length - 1; i++) {
        const a = rope[i], b = rope[i + 1];
        d += ` Q${a.x.toFixed(2)} ${a.y.toFixed(2)} ${((a.x + b.x) / 2).toFixed(2)} ${((a.y + b.y) / 2).toFixed(2)}`;
      }
      d += ` L${x.toFixed(2)} ${y.toFixed(2)}`;
      cord.setAttribute('d', d);
      // a real elastic gets thinner as it stretches
      const len = Math.hypot(x - ANCHOR.x, y - ANCHOR.y);
      cord.style.strokeWidth = (3 * Math.sqrt(CORD / Math.max(len, CORD))).toFixed(2);
    };

    // ---------- drawing ----------
    const light = () => {
      if (!hero.classList.contains('hero')) return;
      const p = isStill() ? (staged ? HANG : REST) : { x, y };
      const { s, k } = units(), h = hero.getBoundingClientRect();
      hero.style.setProperty('--hero-light-x', ((s.left - h.left + (p.x - VIEW.x) * k) / h.width * 100).toFixed(2) + '%');
      hero.style.setProperty('--hero-light-y', ((s.top - h.top + (p.y - VIEW.y) * k) / h.height * 100).toFixed(2) + '%');
    };
    const render = () => {
      const t = `translate(${(x - REST.x).toFixed(2)} ${(y - REST.y).toFixed(2)})`;
      balls.forEach(g => g.setAttribute('transform', t));
      drawRope();
      light();
    };

    // ---------- the scoreboard ----------
    const show = (n, text, state = '') => {
      if (n !== null && count.textContent !== String(n)) {
        count.textContent = n;
        if (!isStill()) { count.classList.remove('is-up'); void count.offsetWidth; count.classList.add('is-up'); }
      }
      if (n === null) count.textContent = '';
      label.textContent = text;
      board.dataset.state = state;
    };
    // cleared first, so the same result twice is still read; a beat later, so a focus move doesn't cut it off
    const announce = text => { live.textContent = ''; setTimeout(() => { live.textContent = text; }, 250); };
    const endStreak = why => {
      if (!streak) return;
      const n = streak, record = n > bestBefore && bestBefore > 0;
      streak = 0;
      progress();
      bestBefore = best;
      show(n, record ? 'new best' : why.toLowerCase(), record ? 'best' : 'over');
      announce(`${why}. ${n} ${n === 1 ? 'punch' : 'punches'}.${record ? ' New best.' : ''} Best ${best}.`);
    };
    const flash = strong => {
      if (isStill()) return;
      ring.classList.toggle('is-strong', !!strong);
      ring.setAttribute('cx', x.toFixed(2));
      ring.setAttribute('cy', y.toFixed(2));
      ring.classList.remove('is-on');
      void ring.getBBox();   // restart the ring's animation
      ring.classList.add('is-on');
    };
    const bop = () => {
      if (!isStill()) { play.classList.remove('is-bopped'); void play.offsetWidth; play.classList.add('is-bopped'); }
      endStreak('Missed');
    };

    // ---------- the physics ----------
    const step = dt => {
      let dx = x - ANCHOR.x, dy = y - ANCHOR.y, d = Math.hypot(dx, dy);
      // the cord only pulls when it's stretched past its length
      const spring = feel.spring * pace();
      if (d > CORD) { const f = spring * (d - CORD) / d; vx -= dx * f * dt; vy -= dy * f * dt; }
      vy += spring * SAG * dt;   // the ball's weight pulls it down, away from the A, and hangs it at HANG
      if (phase === 'ready') vx += BREEZE * Math.sin(performance.now() / 900) * dt;   // a faint sway, off the swing's own beat
      const air = Math.exp(-AIR * dt);
      vx *= air; vy *= air;
      x += vx * dt; y += vy * dt;
      dx = x - ANCHOR.x; dy = y - ANCHOR.y; d = Math.hypot(dx, dy);
      if (d > 1) {
        const rx = dx / d, ry = dy / d, tx = ry, ty = -rx;   // along the cord, and across it
        let vr = vx * rx + vy * ry, vt = vx * tx + vy * ty;
        vt *= Math.exp(-feel.swing * dt);   // touch: the side-to-side swing dies sooner, so the snap back is the threat
        // the cord can only stretch so far
        if (d > CORD * STRETCH) { d = CORD * STRETCH; x = ANCHOR.x + rx * d; y = ANCHOR.y + ry * d; if (vr > 0) vr *= -0.4; }
        // and the ball only swings so far either side, like a pendulum
        const angle = Math.atan2(dx, dy), RANGE = range();
        if (Math.abs(angle) > RANGE) {
          const a = Math.sign(angle) * RANGE;
          x = ANCHOR.x + Math.sin(a) * d; y = ANCHOR.y + Math.cos(a) * d;
          const nx = Math.cos(a), ny = -Math.sin(a);           // across the cord, at the edge of the range
          const ux = Math.sin(a), uy = Math.cos(a);            // along the cord
          vr = vx * ux + vy * uy; vt = vx * nx + vy * ny;
          if (vt * Math.sign(angle) > 0) vt = -vt * BOUNCE;
          vx = ux * vr + nx * vt; vy = uy * vr + ny * vt;
        } else { vx = rx * vr + tx * vt; vy = ry * vr + ty * vt; }
      }
      // the court's sides: it bounces off them
      if (walls) {
        if (x - R < walls.left && vx < 0) { x = walls.left + R; vx = -vx * BOUNCE; }
        if (x + R > walls.right && vx > 0) { x = walls.right - R; vx = -vx * BOUNCE; }
      }
      // into the A: the head. That's a miss.
      const a = nearestOnA(x, y);
      if (a.inside || a.d < R) {
        let nx = x - a.x, ny = y - a.y; const nd = Math.hypot(nx, ny) || 1;
        nx /= nd; ny /= nd;
        if (a.inside) { nx = -nx; ny = -ny; }
        x = a.x + nx * R; y = a.y + ny * R;
        const into = vx * nx + vy * ny;
        if (into < 0) { vx -= 1.6 * into * nx; vy -= 1.6 * into * ny; bop(); }
      }
    };

    const tick = now => {
      const dt = last ? Math.min((now - last) / 1000, 0.05) : 1 / 60;
      last = now;
      const t = now - t0;
      if (phase === 'drop') {
        const p = isStill() ? 1 : Math.min(1, t / 650);
        x = HANG.x; y = REST.y + (HANG.y - REST.y) * drop(p);
        if (p >= 1) { phase = 'ready'; x = HANG.x; y = HANG.y; }
      } else if (phase === 'ready' && !isStill()) {
        for (let i = 0; i < 4; i++) step(dt / 4);   // hanging: it still swings, bobs and sways on its cord
      } else if (phase === 'live') {
        for (let i = 0; i < 4; i++) step(dt / 4);   // small steps keep a fast ball from passing through the A
        if (Math.hypot(vx, vy) < STOPPED) {
          if (!slowSince) slowSince = now;
          else if (now - slowSince > 500) {
            endStreak('Stopped');
            phase = 'ready';   // it keeps hanging and swinging on its own: no glide back to a set spot
          }
        } else slowSince = 0;
      } else if (phase === 'out' || phase === 'back') {           // reduced motion: steps, no flight
        const far = phase === 'out' ? CORD * 2.2 : CORD * 0.5;
        x = ANCHOR.x + stepDir.x * far; y = ANCHOR.y + stepDir.y * far;
        if (phase === 'out' && t > STEP_OUT) { phase = 'back'; t0 = now; }
        else if (phase === 'back' && t > STEP_BACK) { bop(); phase = 'ready'; x = HANG.x; y = HANG.y; }
      } else if (phase === 'home') {
        const p = isStill() ? 1 : Math.min(1, t / 420);
        x = from.x + (REST.x - from.x) * easeOut(p); y = from.y + (REST.y - from.y) * easeOut(p);
        if (p >= 1) { phase = 'rest'; x = REST.x; y = REST.y; }
      }
      if (isStill()) resetRope(); else stepRope();
      render();
      // in the game it never stops (the ball hangs and sways); at rest, a moment more for the cord
      const moving = (staged && !(isStill() && phase === 'ready')) || ['drop', 'home'].includes(phase);   // reduced motion, waiting: no loop
      raf = moving || now - t0 < 600 ? requestAnimationFrame(tick) : 0;
      if (!raf) last = 0;
    };
    const run = () => { if (!raf) { last = 0; raf = requestAnimationFrame(tick); } };

    // ---------- a punch ----------
    // angle: where the punch sends the ball, from straight down (away from the A). power: 1 is full.
    const punch = (angle, power, now) => {
      if (!staged || phase === 'drop' || phase === 'home') return;
      const lim = Math.min(range(), feel.steer), a = clamp(angle, -lim, lim), dx = Math.sin(a), dy = Math.cos(a);
      if (isStill()) {
        if (phase === 'out') { show(streak, 'too early', 'early'); announce('Too early.'); return; }   // still far away: a whiff
        stepDir = { x: dx, y: dy }; phase = 'out'; t0 = now;
      } else {
        // a counter: punching into a ball that's coming back at you adds its speed to the punch,
        // so a well-timed punch sends it off harder, and it comes back sooner
        const d = Math.hypot(x - ANCHOR.x, y - ANCHOR.y) || 1;
        const incoming = -(vx * (x - ANCHOR.x) + vy * (y - ANCHOR.y)) / d;
        const speed = feel.punch * pace();
        const counter = clamp(incoming / speed, 0, COUNTER);
        const hit = speed * power * (1 + counter) * (1 + jitter(feel.vary));
        phase = 'live';
        vx = dx * hit; vy = dy * hit;
        flash(counter > 0.3);
      }
      slowSince = 0;
      streak++;
      if (streak > best) { best = streak; saveBest(best); }
      if (streak >= goalOf(level)) {
        // level cleared: the streak keeps going, toward the next goal
        const tall = rules.offsetHeight;
        level++; saveLevel(level); setRules();
        if (rules.offsetHeight !== tall) center();   // a longer goal that wraps: make room for it
        show(streak, `level ${level}`, 'best');
        announce(`Level ${level - 1} cleared, ${streak} in a row. Level ${level}: reach ${goalOf(level)}.`);
        if (!isStill()) flash(true);
      } else show(streak, `of ${goalOf(level)}`, '');
      progress();
      run();
    };
    // the keyboard punches down, to alternating sides; the left and right arrows aim
    const keyPunch = key => {
      feel = FEEL.keys;   // keys, switches and screen readers keep the calmer feel and pace, even on a touch screen
      const lim = range();
      if (key === 'ArrowLeft') return punch(-0.8 * lim, 1, performance.now());
      if (key === 'ArrowRight') return punch(0.8 * lim, 1, performance.now());
      nextAngle = -nextAngle;
      punch(nextAngle * lim, 1, performance.now());
    };

    // ---------- starting and stopping ----------
    // move the A to the middle of the court, scaled to fill it: the A and the ball's whole range
    const center = () => {
      play.style.removeProperty('--play-x'); play.style.removeProperty('--play-y'); play.style.removeProperty('--play-s');
      const { s, k } = units(), h = hero.getBoundingClientRect();
      const nav = hero.classList.contains('hero--under-nav') ? parseFloat(getComputedStyle(hero).getPropertyValue('--nav-h')) || 0 : 0;
      const gap = 16, bottom = done.getBoundingClientRect().top - gap / 2;   // between the goal (or the nav, where the goal is hidden) and Done
      const head = rules.offsetParent ? rules.getBoundingClientRect().bottom - h.top : nav;
      const reach = CORD * STRETCH;
      // the width only needs most of the swing: the court's sides are walls the ball bounces off
      const span = { w: 2 * (Math.sin(range()) * reach * 0.7 + R), top: 2, bottom: ANCHOR.y + reach + R };
      // room: space kept free above the A for the score's words, when they sit over its tip
      const place = room => {
        const top = h.top + head + gap + room;
        const fit = Math.min((bottom - top) / ((span.bottom - span.top) * k), h.width * 0.92 / (span.w * k));
        const scale = Math.max(0.3, Math.min(1.8, fit));
        const my = (span.top + span.bottom) / 2, cx = h.left + h.width / 2;
        // centered between the nav and Done, but never with the A's tip above the top (at the smallest size it can overflow)
        const cy = Math.max((top + bottom) / 2, top + (my - span.top) * scale * k);
        return { scale, tx: cx - s.left - scale * (ANCHOR.x - VIEW.x) * k, ty: cy - s.top - scale * (my - VIEW.y) * k };
      };
      let L = place(0);
      // making room shrinks the A, which can move the words (or the whole board) above its tip: repeat until it settles
      for (let room = 0, i = 0; i < 3 && fitBoard(L.scale * k) && labelH + 8 > room; i++) { room = labelH + 8; L = place(room); }
      const { scale, tx, ty } = L, px = scale * k;   // px: logo units to screen pixels
      play.style.setProperty('--play-s', scale.toFixed(3));
      // the court's sides, in logo units, once the A has moved
      const toX = x => (x - (s.left + tx)) / px + VIEW.x;
      walls = { left: toX(h.left), right: toX(h.right) };
      play.style.setProperty('--play-x', tx.toFixed(1) + 'px');
      play.style.setProperty('--play-y', ty.toFixed(1) + 'px');
      // the scoreboard sits inside the A, a little below its middle
      aWidth = (A_SHAPE[1][0] - A_SHAPE[2][0]) * px;
      hero.style.setProperty('--board-x', (s.left + tx + px * (ANCHOR.x - VIEW.x) - h.left).toFixed(1) + 'px');
      hero.style.setProperty('--board-y', (s.top + ty + px * (64 - VIEW.y) - h.top).toFixed(1) + 'px');
    };
    // A small A (a phone, a short screen) can't hold the number and the words together. Then the
    // number stays inside, shrunk only as far as it must be, and the words move above the A's tip.
    const widthAt = y => (y - A_SHAPE[0][1]) / (A_SHAPE[1][1] - A_SHAPE[0][1]) * (A_SHAPE[1][0] - A_SHAPE[2][0]);
    const fitBoard = px => {
      hero.classList.remove('is-board-split', 'is-board-above');
      hero.style.removeProperty('--board-fit');
      // measured with a two-digit score and the longest words, so the layout doesn't flip mid-game
      const was = [count.textContent, label.textContent];
      count.textContent = '88'; label.textContent = 'space · esc';
      const bw = board.offsetWidth, bh = board.offsetHeight;
      labelH = label.offsetHeight;
      // the board is centered on y 64: its widest row must fit the A at the board's top edge, with a margin
      if (bw > widthAt(64 - bh / 2 / px) * px * 0.85) {
        hero.classList.add('is-board-split');
        hero.style.setProperty('--board-tip', ((64 - A_SHAPE[0][1]) * px).toFixed(1) + 'px');
        const nRoom = widthAt(64 - count.offsetHeight / 2 / px) * px * 0.8;
        const f = nRoom / count.offsetWidth;
        // under half size it would spill off the A: then the whole board goes above the tip
        if (f < 0.5) { hero.classList.add('is-board-above'); labelH = 0; labelH = board.offsetHeight; }
        else if (f < 1) hero.style.setProperty('--board-fit', f.toFixed(3));
      }
      [count.textContent, label.textContent] = was;
      return hero.classList.contains('is-board-split');
    };
    const begin = e => {
      if (staged) return;
      staged = true;
      play.classList.remove('is-awake');   // the hover look belongs to the logo at rest, not to the game
      // bring the whole court into view first, so nothing sits under a sticky nav. Framed in another
      // page, it's the frame that has to come into view, so Done is on screen.
      if (framed) frameElement?.scrollIntoView({ block: 'nearest', behavior: 'instant' });
      const heroTop = hero.getBoundingClientRect().top;
      if (Math.abs(heroTop) > 1) scrollTo({ top: scrollY + heroTop, behavior: 'instant' });
      scrollAt = scrollY;
      hero.classList.add('is-court');
      center();
      // short: it sits inside the A. The keys' hint gets Esc too where there's room for it.
      const keys = aWidth > 200 ? 'space · esc' : 'space';
      show(null, e && e.detail === 0 ? keys : 'punch it');
      document.documentElement.classList.add('is-playing');
      court.focus({ preventScroll: true });
      resetRope();
      // the ball drops out of the A once the A has arrived
      setTimeout(() => { if (staged) { phase = 'drop'; t0 = performance.now(); run(); } }, isStill() ? 0 : ms('--motion-duration-slow'));
    };
    // scrolled: true when scrolling away ended it, so "Tap the logo to play" scrolls back into view with focus
    const end = (scrolled = false) => {
      if (!staged) return;
      const hadFocus = hero.contains(document.activeElement) && document.activeElement !== start;
      staged = false;
      // scrolled away: no animation, it's already leaving the screen. Done or Esc: it glides home.
      phase = 'home'; t0 = performance.now() - (scrolled ? 1e4 : 0); from = { x, y }; vx = vy = 0;
      if (scrolled) { svg.style.transition = 'none'; play.classList.add('is-snap'); }
      hero.classList.remove('is-court');
      document.documentElement.classList.remove('is-playing');
      play.style.removeProperty('--play-x'); play.style.removeProperty('--play-y'); play.style.removeProperty('--play-s');
      if (hadFocus) start.focus({ preventScroll: !scrolled });
      wake(play.matches(':hover') || keyFocus());   // awake again only if the pointer or the keyboard is really on it
      if (scrolled) { void svg.offsetWidth; svg.style.transition = ''; requestAnimationFrame(() => play.classList.remove('is-snap')); }
      endStreak('Done');   // read after focus has moved
      run();
    };
    start.addEventListener('click', begin);
    done.addEventListener('click', () => end());
    // Esc ends the game; over the logo at rest, it puts the logo back to sleep
    addEventListener('keydown', e => { if (e.key !== 'Escape') return; if (staged) end(); else play.classList.remove('is-awake'); });
    addEventListener('scroll', () => { if (staged && Math.abs(scrollY - scrollAt) > 48) end(true); }, { passive: true });
    // framed in another page (embed.html): the page scrolls, not the frame. So the game ends when the
    // frame is mostly scrolled out of view, or when focus leaves the frame (a click or Tab elsewhere),
    // so it never keeps running somewhere you've left, and Esc is never needed from outside it
    if (framed) {
      new IntersectionObserver(([e]) => { if (staged && e.intersectionRatio < 0.5) end(true); }, { threshold: [0.5] }).observe(hero);
      addEventListener('blur', () => { if (staged) end(); });
    }

    // ---------- pointer: a click or tap on the ball punches it away from where you hit it ----------
    // pressedAt: when the last pointer press began. The click a press sends when it lifts is the same
    // punch, not a second one. Safari on iPhone sends that click well after the finger lifts, so it's
    // judged by time, not by "the press just ended": any click within a second of a press is its echo.
    // assistId: a press that assistive tech made (see below), so its lift doesn't silence its click.
    let pressedAt = -Infinity, miss = null, assistId = null;
    const inPlay = () => phase === 'live' || phase === 'out' || phase === 'back';
    hero.addEventListener('pointerdown', e => {
      if (!staged || e.target.closest('.play__done')) return;
      const p = toLogo(e);
      const off = Math.hypot(x - p.x, y - p.y) > Math.max(R + REACH, 22 / units().k);
      // iPhone Voice Control and Switch Control "tap" by pressing the exact middle of the court, then
      // clicking. If that press misses the ball, it isn't a swing: let its click punch instead.
      const c = court.getBoundingClientRect();
      const center = Math.abs(e.clientX - (c.left + c.width / 2)) < 2 && Math.abs(e.clientY - (c.top + c.height / 2)) < 2;
      if (off && center) { assistId = e.pointerId; return; }
      if (e.target.closest('.play__court')) pressedAt = performance.now();
      // a second finger means a pinch, not a swing: forget any miss the first finger started
      if (!e.isPrimary) { miss = null; return; }
      if (e.button !== 0) return;   // a right-click or a pen's side button is not a punch
      // the ball is always at least 44px to hit, however small the court gets
      if (off) {
        // swung and missed: in a streak, that ends it, as in the real game. But only a real swing:
        // it's judged when the finger lifts, and a pan, a pinch or zooming in doesn't count.
        if (streak && inPlay() && !hero.classList.contains('is-zoomed')) miss = { id: e.pointerId, x: e.clientX, y: e.clientY };
        return;
      }
      // like a glove on the real ball: dead center sends it straight down and hardest;
      // hit its left side and it goes right, its right side and it goes left, a little softer
      // the feel follows the punch, not the device. A press at the court's exact middle is assistive
      // (Voice Control, Switch Control) even when the ball is there: it keeps the gentle pace.
      feel = center ? FEEL.keys : e.pointerType === 'touch' ? FEEL.touch : FEEL.mouse;
      const side = clamp((x - p.x) / R * feel.aim, -1, 1);
      punch(side * Math.min(range(), feel.steer) + jitter(feel.spread), 1 - GLANCE * Math.abs(side), performance.now());
    });
    hero.addEventListener('pointermove', e => {
      if (miss && e.pointerId === miss.id && Math.hypot(e.clientX - miss.x, e.clientY - miss.y) > 10) miss = null;   // a pan
    });
    hero.addEventListener('pointercancel', () => { miss = null; });   // the browser took over: scrolling or zooming
    hero.addEventListener('pointerup', e => {
      // a long press: its click comes after the lift, so the window restarts there
      if (e.pointerId === assistId) assistId = null;
      else if (staged && pressedAt > -Infinity && e.target.closest('.play__court')) pressedAt = performance.now();
      if (miss && e.pointerId === miss.id && streak && inPlay()) endStreak('Missed');
      miss = null;
    });

    // ---------- keyboard, voice control and screen readers ----------
    // On the court: Space or Enter punches on key down (as quick as a click), the arrows aim.
    let keyed = false;
    court.addEventListener('keydown', e => {
      if ([' ', 'Enter', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
        e.preventDefault();
        if (e.key === ' ') keyed = true;   // Space still sends a click on release: it's the same punch
        if (!e.repeat) keyPunch(e.key);
      }
    });
    court.addEventListener('keyup', e => { if (e.key === ' ') { e.preventDefault(); setTimeout(() => { keyed = false; }, 50); } });
    // a click no pointer press just made (voice control, switch access, a screen reader) punches too
    court.addEventListener('click', () => {
      if (keyed) { keyed = false; return; }
      // a click that a pointer press already handled (a punch, or a miss) is not a second punch.
      // Only a click with no press before it (voice control, switch access, a screen reader) punches.
      // each press sends at most one click, so it silences one click and no more
      if (performance.now() - pressedAt < 1000) { pressedAt = -Infinity; return; }
      keyPunch();
    });

    // hovering or focusing the logo wakes it: with a mouse, the logo fades back and the words show in its middle
    const wake = on => { if (!staged) play.classList.toggle('is-awake', on); };
    play.addEventListener('pointerenter', e => { if (e.pointerType !== 'touch') wake(true); });
    // only hover or keyboard focus keeps it awake: a click's focus doesn't, so it never sticks
    const keyFocus = () => start.matches(':focus-visible');
    play.addEventListener('pointerleave', () => { if (!keyFocus()) wake(false); });
    start.addEventListener('focus', () => { if (keyFocus()) wake(true); });
    start.addEventListener('blur', () => { if (!play.matches(':hover')) wake(false); });
    addEventListener('scroll', () => { if (!staged && !keyFocus() && !play.matches(':hover')) wake(false); }, { passive: true });

    // people who never point at the logo never see the invitation. So, where the words hide until
    // hover (a mouse, 768px and up), the logo wakes on its own for a moment, then rests. Once only,
    // while it's on screen, and not at all once someone has pointed at it, focused it, played,
    // pressed a key or scrolled (WCAG 2.2.2: nothing keeps changing by itself)
    const hoverHides = matchMedia('(hover: hover) and (pointer: fine) and (min-width: 768px) and (forced-colors: none)');
    let found = false;
    const foundIt = () => { found = true; };
    play.addEventListener('pointerenter', foundIt);
    start.addEventListener('focus', foundIt);
    start.addEventListener('click', foundIt);
    addEventListener('keydown', foundIt);
    const scrollStart = scrollY;   // a real scroll, not the browser restoring the page's place
    addEventListener('scroll', () => { if (Math.abs(scrollY - scrollStart) > 40) foundIt(); }, { passive: true });
    const hint = () => {
      if (found || staged || document.hidden || !hoverHides.matches || play.classList.contains('play--invite')) return;   // invite: the words already show
      const r = play.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return;
      wake(true);
      setTimeout(() => { if (!found && !staged && !keyFocus() && !play.matches(':hover')) wake(false); }, HINT_SHOW);
    };
    setTimeout(hint, HINT_AT);

    // the page's size changed (browser zoom, rotating a phone): re-center the court instead of ending
    addEventListener('resize', () => {
      if (!staged) { render(); return; }
      svg.style.transition = 'none'; center(); void svg.offsetWidth; svg.style.transition = '';
    });
    // pinch-zoomed in: let panning win on the court
    if (window.visualViewport) visualViewport.addEventListener('resize', () => hero.classList.toggle('is-zoomed', visualViewport.scale > 1.05));
    still.addEventListener('change', () => { if (isStill() && staged) { phase = 'ready'; x = HANG.x; y = HANG.y; vx = vy = 0; resetRope(); render(); } });

    play.classList.add('is-ready');
    hero.classList.add('has-play');
    resetRope();
    render();
  });
})();
