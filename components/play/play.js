// Play: the big logo on Home is a game, after Boxbollen, the boxing reflex ball on an elastic cord,
// seen from above. The A is the head. The pink ball is tied to the bottom of the A by a stretchy cord.
//
// "Tap to play" turns the hero into the court: the text steps aside, the logo moves to the middle,
// and the ball drops out of the A on its cord with a soft bounce. Punch it and it flies off, the cord
// stretches and snaps it back, and it ricochets off the edges of the court. Punch it again before it
// springs back into the A. Every punch in a row counts; let it hit the A, or let it come to a stop,
// and the streak is over. Done or Esc ends the game.
// Include once per page, with `defer`. Markup and states: components/play/index.html.
//
// Distances are in logo units (the SVG's viewBox), so it plays the same at every size.
(() => {
  const VIEW = { x: -4, y: -4, w: 212 };   // the logo's viewBox
  const REST = { x: 57.05, y: 88.54 };     // the ball's place in the A
  const ANCHOR = { x: 57.05, y: 100.7 };   // the cord is tied to the middle of the A's base
  const CORD = 60;                         // the cord's length before it starts to stretch
  const HANG = { x: ANCHOR.x, y: ANCHOR.y + CORD };
  const R = 27.55;                         // the ball
  const A_SHAPE = [[57.1, 2], [112.5, 100.7], [1.6, 100.7]];   // the head, for the miss
  const G_BOX = { l: 88, t: 2, r: 202, b: 100.7 };              // the G and the pill: the ball ricochets off them
  const SPRING = 42;                       // how hard a stretched cord pulls back
  const AIR = 0.7;                         // per second: how fast the ball slows down
  const BOUNCE = 0.8;                      // how much speed a ricochet keeps
  const PUNCH = 420;                       // a click, tap or key sends the ball off this fast (logo units a second)
  const SWIPE = 0.9;                       // a swipe passes on this share of the pointer's speed...
  const SWIPE_MIN = 260, SWIPE_MAX = 720;  // ...within these limits
  const MIN_PUNCH = 150;                   // slower than this into the ball is a brush, not a punch
  const COOLDOWN = 150;                    // ms between punches, so one swipe is one punch
  const STOPPED = 18;                      // a ball slower than this for half a second has stopped
  const FIST = 3;                          // the pointer counts as a small fist this wide
  const STEP_OUT = 700, STEP_BACK = 750;   // reduced motion: ms out, then ms near you before it hits the A
  const BEST_KEY = 'alesiagil-play-best';  // your best streak, kept in this browser only

  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const touchOnly = matchMedia('(hover: none)');
  const readBest = () => { try { return +localStorage.getItem(BEST_KEY) || 0; } catch { return 0; } };
  const saveBest = n => { try { localStorage.setItem(BEST_KEY, n); } catch { /* private mode: keep it for this visit */ } };
  const ms = name => { const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim(); return v.endsWith('ms') ? parseFloat(v) : parseFloat(v) * 1000 || 0; };
  const easeOut = t => 1 - (1 - t) ** 3;
  const drop = t => {                       // falls, then one soft bounce
    if (t < 0.6) return (t / 0.6) ** 2;
    const u = (t - 0.6) / 0.4;
    return 1 - 0.12 * Math.sin(Math.PI * u);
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
    const bar = play.querySelector('.play__bar');
    const score = play.querySelector('.play__score');
    const done = play.querySelector('.play__done');
    const live = play.querySelector('.play__live');
    const hero = play.closest('.hero') || play.parentElement;
    const forcedStill = play.dataset.playMotion === 'off';   // the demo's reduced-motion preview
    const isStill = () => forcedStill || still.matches;
    // the court button and the score bar belong to the whole hero, not to the logo
    hero.append(court, bar);

    // phase: rest (in the A), drop (falling out on its cord), ready (hanging), live (in play),
    // settle (back to hanging after it stops), home (going back into the A). Reduced motion uses out and back instead of live.
    let phase = 'rest', t0 = 0, from = { ...REST };
    let x = REST.x, y = REST.y, vx = 0, vy = 0, squash = 0, squashAt = 0;
    let raf = 0, last = 0, slowSince = 0;
    let streak = 0, best = readBest(), bestBefore = best, lastHit = -1e9, lastDown = -1e9;
    let staged = false, ptr = null, scrollAt = 0, stepDir = { x: 0, y: 1 }, nextAngle = 0.35;

    // ---------- the court, in logo units ----------
    const units = () => {
      const s = svg.getBoundingClientRect();
      return { s, k: s.width / VIEW.w };
    };
    const navOffset = () => (hero.classList.contains('hero--under-nav') ? parseFloat(getComputedStyle(hero).getPropertyValue('--nav-h')) || 0 : 0);
    const walls = () => {
      const { s, k } = units(), h = hero.getBoundingClientRect();
      return {
        l: (h.left - s.left) / k + VIEW.x, r: (h.right - s.left) / k + VIEW.x,
        t: (h.top + navOffset() - s.top) / k + VIEW.y, b: (h.bottom - s.top) / k + VIEW.y,
      };
    };
    const toLogo = e => { const { s, k } = units(); return { x: (e.clientX - s.left) / k + VIEW.x, y: (e.clientY - s.top) / k + VIEW.y }; };

    // ---------- drawing ----------
    const light = () => {
      if (!hero.classList.contains('hero')) return;
      const p = isStill() ? (staged ? HANG : REST) : { x, y };
      const { s, k } = units(), h = hero.getBoundingClientRect();
      hero.style.setProperty('--hero-light-x', ((s.left - h.left + (p.x - VIEW.x) * k) / h.width * 100).toFixed(2) + '%');
      hero.style.setProperty('--hero-light-y', ((s.top - h.top + (p.y - VIEW.y) * k) / h.height * 100).toFixed(2) + '%');
    };
    const render = () => {
      const c = `${REST.x} ${REST.y}`;
      let t = `translate(${(x - REST.x).toFixed(2)} ${(y - REST.y).toFixed(2)})`;
      if (squash > 0.003) {
        const a = (squashAt * 180 / Math.PI).toFixed(1);
        t += ` translate(${c}) rotate(${a}) scale(${(1 - squash).toFixed(3)} ${(1 + squash * 0.6).toFixed(3)}) rotate(${-a}) translate(${-REST.x} ${-REST.y})`;
      }
      balls.forEach(g => g.setAttribute('transform', t));
      // the cord thins as it stretches
      const len = Math.hypot(x - ANCHOR.x, y - ANCHOR.y);
      cord.setAttribute('x2', x.toFixed(2));
      cord.setAttribute('y2', y.toFixed(2));
      cord.style.strokeWidth = (3 * Math.min(1, Math.sqrt(CORD / Math.max(len, 1)))).toFixed(2);
      light();
    };

    // ---------- status ----------
    const say = text => { score.textContent = text; };
    // cleared first, so the same result twice is still read; a beat later, so a focus move doesn't cut it off
    const announce = text => { live.textContent = ''; setTimeout(() => { live.textContent = text; }, 250); };
    const endStreak = why => {
      if (!streak) return;
      const n = streak, record = n > bestBefore && bestBefore > 0;
      streak = 0;
      bestBefore = best;
      say(record ? `New best: ${n}` : `${why} · ${n} in a row`);
      announce(`${why}. ${n} ${n === 1 ? 'punch' : 'punches'}.${record ? ' New best.' : ''} Best ${best}.`);
    };
    const flash = () => {
      if (isStill()) return;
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
      // the cord only pulls when it's stretched past its length
      const dx = x - ANCHOR.x, dy = y - ANCHOR.y, d = Math.hypot(dx, dy);
      if (d > CORD) { const f = SPRING * (d - CORD) / d; vx -= dx * f * dt; vy -= dy * f * dt; }
      const air = Math.exp(-AIR * dt);
      vx *= air; vy *= air;
      x += vx * dt; y += vy * dt;
      // ricochet off the edges of the court
      const w = walls();
      if (x - R < w.l) { x = w.l + R; vx = Math.abs(vx) * BOUNCE; squash = 0.18; squashAt = 0; }
      if (x + R > w.r) { x = w.r - R; vx = -Math.abs(vx) * BOUNCE; squash = 0.18; squashAt = 0; }
      if (y - R < w.t) { y = w.t + R; vy = Math.abs(vy) * BOUNCE; squash = 0.18; squashAt = Math.PI / 2; }
      if (y + R > w.b) { y = w.b - R; vy = -Math.abs(vy) * BOUNCE; squash = 0.18; squashAt = Math.PI / 2; }
      // and off the G
      const gx = Math.max(G_BOX.l, Math.min(G_BOX.r, x)), gy = Math.max(G_BOX.t, Math.min(G_BOX.b, y));
      const gd = Math.hypot(x - gx, y - gy);
      if (gd < R && gd > 0) {
        const nx = (x - gx) / gd, ny = (y - gy) / gd, into = vx * nx + vy * ny;
        x = gx + nx * R; y = gy + ny * R;
        if (into < 0) { vx -= (1 + BOUNCE) * into * nx; vy -= (1 + BOUNCE) * into * ny; squash = 0.18; squashAt = Math.atan2(ny, nx); }
      }
      // into the A: the head. That's a miss.
      const a = nearestOnA(x, y);
      if (a.inside || a.d < R) {
        let nx = x - a.x, ny = y - a.y; const nd = Math.hypot(nx, ny) || 1;
        nx /= nd; ny /= nd;
        if (a.inside) { nx = -nx; ny = -ny; }
        x = a.x + nx * R; y = a.y + ny * R;
        const into = vx * nx + vy * ny;
        if (into < 0) { vx -= 1.6 * into * nx; vy -= 1.6 * into * ny; squash = 0.2; squashAt = Math.atan2(ny, nx); bop(); }
      }
      squash *= Math.exp(-dt * 12);
    };

    const tick = now => {
      const dt = last ? Math.min((now - last) / 1000, 0.05) : 1 / 60;
      last = now;
      const t = now - t0;
      if (phase === 'drop') {
        const p = isStill() ? 1 : Math.min(1, t / 650);
        x = HANG.x; y = REST.y + (HANG.y - REST.y) * drop(p);
        if (p >= 1) { phase = 'ready'; x = HANG.x; y = HANG.y; }
      } else if (phase === 'live') {
        for (let i = 0; i < 4; i++) step(dt / 4);   // small steps keep a fast ball from passing through things
        if (Math.hypot(vx, vy) < STOPPED) {
          if (!slowSince) slowSince = now;
          else if (now - slowSince > 500) {
            endStreak('Stopped');
            phase = 'settle'; t0 = now; from = { x, y }; vx = vy = 0;   // back to its hanging spot, ready for the next punch
          }
        } else slowSince = 0;
      } else if (phase === 'out' || phase === 'back') {           // reduced motion: steps, no flight
        const far = phase === 'out' ? CORD * 2.2 : CORD * 0.45;
        x = ANCHOR.x + stepDir.x * far; y = ANCHOR.y + stepDir.y * far;
        if (phase === 'out' && t > STEP_OUT) { phase = 'back'; t0 = now; }
        else if (phase === 'back' && t > STEP_BACK) { bop(); phase = 'ready'; x = HANG.x; y = HANG.y; }
      } else if (phase === 'home' || phase === 'settle') {
        const to = phase === 'home' ? REST : HANG, p = isStill() ? 1 : Math.min(1, t / 420);
        x = from.x + (to.x - from.x) * easeOut(p); y = from.y + (to.y - from.y) * easeOut(p);
        if (p >= 1) { phase = phase === 'home' ? 'rest' : 'ready'; x = to.x; y = to.y; }
      }
      render();
      const moving = ['drop', 'live', 'home', 'settle', 'out', 'back'].includes(phase) || squash > 0.003;
      raf = moving ? requestAnimationFrame(tick) : 0;
      if (!raf) last = 0;
    };
    const run = () => { if (!raf) { last = 0; raf = requestAnimationFrame(tick); } };

    // ---------- a punch ----------
    // (dx, dy): the way the punch sends the ball. speed: how hard.
    const punch = (dx, dy, speed, now) => {
      if (!staged || phase === 'drop' || phase === 'home' || now - lastHit < COOLDOWN) return false;
      const n = Math.hypot(dx, dy) || 1; dx /= n; dy /= n;
      if (isStill()) {
        if (phase === 'out') { say('Too early'); return false; }   // it's still far away: a whiff
        stepDir = { x: dx, y: dy }; phase = 'out'; t0 = now;
      } else {
        phase = 'live';
        vx = dx * speed; vy = dy * speed;
        squash = 0.22; squashAt = Math.atan2(dy, dx);
        flash();
      }
      lastHit = now; slowSince = 0;
      streak++;
      if (streak > best) { best = streak; saveBest(best); }
      say(streak > bestBefore && bestBefore > 0 ? `${streak} in a row · new best` : best > streak ? `${streak} in a row · best ${best}` : `${streak} in a row`);
      run();
      return true;
    };
    // the keyboard punches the ball away from the A, a little to alternating sides; the arrows aim
    const keyPunch = dir => {
      let dx, dy;
      if (dir) [dx, dy] = dir;
      else {
        const a = Math.atan2(y - ANCHOR.y, x - ANCHOR.x) + nextAngle;
        nextAngle = -nextAngle;
        dx = Math.cos(a); dy = Math.sin(a);
      }
      punch(dx, dy, PUNCH, performance.now());
    };

    // ---------- starting and stopping ----------
    // move the logo to the middle of the court: the logo and the hanging ball, centered together
    const center = () => {
      play.style.removeProperty('--play-x'); play.style.removeProperty('--play-y');
      const { s, k } = units(), h = hero.getBoundingClientRect(), top = h.top + navOffset();
      const midY = top + (h.bottom - top) / 2;
      const groupMid = (VIEW.y + HANG.y + R) / 2;   // halfway between the logo's top and the hanging ball's bottom
      play.style.setProperty('--play-x', (h.left + h.width / 2 - (s.left + s.width / 2)).toFixed(1) + 'px');
      play.style.setProperty('--play-y', (midY - (s.top + (groupMid - VIEW.y) * k)).toFixed(1) + 'px');
    };
    const begin = e => {
      if (staged) return;
      staged = true;
      // bring the whole court into view first, so nothing sits under a sticky nav
      const heroTop = hero.getBoundingClientRect().top;
      if (Math.abs(heroTop) > 1) scrollTo({ top: scrollY + heroTop, behavior: 'instant' });
      scrollAt = scrollY;
      center();
      hero.classList.add('is-court');
      document.documentElement.classList.add('is-playing');
      play.classList.add('is-awake');
      say(e && e.detail === 0 ? 'Space: punch · Esc: stop' : touchOnly.matches ? 'Tap the ball' : 'Punch the ball');   // started from the keyboard: show the keys
      court.focus({ preventScroll: true });
      // the ball drops out of the A once the logo has arrived
      setTimeout(() => { if (staged) { phase = 'drop'; t0 = performance.now(); run(); } }, isStill() ? 0 : ms('--motion-duration-slow'));
    };
    const end = () => {
      if (!staged) return;
      const hadFocus = hero.contains(document.activeElement) && document.activeElement !== start;
      staged = false;
      phase = 'home'; t0 = performance.now(); from = { x, y }; vx = vy = 0;
      hero.classList.remove('is-court');
      document.documentElement.classList.remove('is-playing');
      play.style.removeProperty('--play-x');
      play.style.removeProperty('--play-y');
      play.classList.remove('is-awake');
      if (hadFocus) start.focus({ preventScroll: true });
      endStreak('Done');   // read after focus has moved
      run();
    };
    start.addEventListener('click', begin);
    done.addEventListener('click', end);
    // Esc ends the game; over the logo at rest, it hides "Tap to play" again
    addEventListener('keydown', e => { if (e.key !== 'Escape') return; if (staged) end(); else play.classList.remove('is-awake'); });
    addEventListener('scroll', () => { if (staged && Math.abs(scrollY - scrollAt) > 48) end(); }, { passive: true });

    // ---------- pointer: mouse, pen and touch ----------
    // a swipe through the ball is a punch, as hard as the swipe
    hero.addEventListener('pointermove', e => {
      const p = toLogo(e), t = e.timeStamp;
      if (staged && ptr && t - ptr.t > 0 && t - ptr.t < 120) {
        const dt = Math.max((t - ptr.t) / 1000, 1 / 240);
        const mx = (p.x - ptr.x) / dt, my = (p.y - ptr.y) / dt, sp = Math.hypot(mx, my);
        const sx = p.x - ptr.x, sy = p.y - ptr.y, l2 = sx * sx + sy * sy;
        const u = l2 ? Math.max(0, Math.min(1, ((x - ptr.x) * sx + (y - ptr.y) * sy) / l2)) : 1;
        const nx = x - (ptr.x + sx * u), ny = y - (ptr.y + sy * u), d = Math.hypot(nx, ny);
        if (d > 0 && d <= R + FIST && (mx * nx + my * ny) / d > MIN_PUNCH) {
          punch(mx, my, Math.max(SWIPE_MIN, Math.min(SWIPE_MAX, sp * SWIPE)), t);
        }
      }
      ptr = { x: p.x, y: p.y, t };
    });
    // a click or tap on the ball punches it away from where you touched it
    hero.addEventListener('pointerdown', e => {
      lastDown = e.timeStamp;
      const p = toLogo(e), d = Math.hypot(x - p.x, y - p.y);
      ptr = { x: p.x, y: p.y, t: e.timeStamp };
      if (!staged || d > R + FIST * 2) return;
      const centered = d < R * 0.2;   // dead center: send it straight away from the A
      punch(centered ? x - ANCHOR.x : x - p.x, centered ? y - ANCHOR.y : y - p.y, PUNCH, e.timeStamp);
    });

    // ---------- keyboard, voice control and screen readers ----------
    // On the court: Space or Enter punches on key down (as quick as a click), the arrows aim.
    let keyed = false;
    court.addEventListener('keydown', e => {
      const arrows = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
      if (e.key === ' ' || e.key === 'Enter' || arrows[e.key]) {
        e.preventDefault();
        if (e.key === ' ') keyed = true;   // Space still sends a click on release: it's the same punch
        if (!e.repeat) keyPunch(arrows[e.key]);
      }
    });
    court.addEventListener('keyup', e => { if (e.key === ' ') { e.preventDefault(); setTimeout(() => { keyed = false; }, 50); } });
    // a click no pointer press just made (voice control, switch access, a screen reader) punches too
    court.addEventListener('click', () => {
      if (keyed) { keyed = false; return; }
      if (performance.now() - lastDown < 400) return;
      keyPunch();
    });

    // hovering or focusing the logo wakes it: the pill turns cream, and "Tap to play" appears
    const wake = on => { if (!staged) play.classList.toggle('is-awake', on); };
    play.addEventListener('pointerenter', () => wake(true));
    play.addEventListener('pointerleave', () => wake(false));
    start.addEventListener('focus', () => wake(true));
    start.addEventListener('blur', () => wake(false));

    // the page's size changed (browser zoom, rotating a phone): re-center the court instead of ending
    addEventListener('resize', () => {
      if (!staged) { render(); return; }
      // measured without the move, so it's from the logo's own place (the transition is skipped)
      const svgStyle = svg.style; svgStyle.transition = 'none'; center(); void svg.offsetWidth; svgStyle.transition = '';
    });
    // pinch-zoomed in: let panning win on the court
    if (window.visualViewport) visualViewport.addEventListener('resize', () => hero.classList.toggle('is-zoomed', visualViewport.scale > 1.05));
    still.addEventListener('change', () => { if (isStill() && staged) { phase = 'ready'; x = HANG.x; y = HANG.y; vx = vy = 0; render(); } });

    play.classList.add('is-ready');
    hero.classList.add('has-play');
    render();
  });
})();
