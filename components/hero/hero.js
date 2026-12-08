// Hero light: the plum glow eases toward the pointer while it's over the hero.
// Not on Home: there the light belongs to the Play ball (components/play/play.js moves it).
// Include once per page, with `defer`. Without it, the light sits still, top right.
// It only moves for a real mouse or trackpad, and never under reduced motion: then it stays put.
(() => {
  const EASE = 0.06;          // share of the remaining distance covered per 60th of a second: a slow, soft follow
  const HOME = { x: 75, y: 40 }; // where the light rests, in % of the hero
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  const still = matchMedia('(prefers-reduced-motion: reduce)');

  // a photo that fails to load: drop its fade so the description isn't faded out
  document.querySelectorAll('.hero__photo img').forEach(img => {
    const miss = () => img.closest('.hero__photo').classList.add('is-missing');
    if (img.complete && img.naturalWidth === 0) miss(); else img.addEventListener('error', miss);
  });

  document.querySelectorAll('.hero').forEach(hero => {
    if (hero.querySelector('[data-play]')) return;
    let target = { ...HOME }, pos = { ...HOME }, raf = 0, last = 0;
    const paint = () => {
      hero.style.setProperty('--hero-light-x', pos.x.toFixed(2) + '%');
      hero.style.setProperty('--hero-light-y', pos.y.toFixed(2) + '%');
    };
    // time-based, so the light moves at the same calm pace on 60Hz and 120Hz screens
    const tick = now => {
      const frames = last ? Math.min((now - last) / (1000 / 60), 4) : 1;
      last = now;
      const k = 1 - Math.pow(1 - EASE, frames);
      pos.x += (target.x - pos.x) * k;
      pos.y += (target.y - pos.y) * k;
      paint();
      raf = Math.abs(target.x - pos.x) + Math.abs(target.y - pos.y) > 0.05 ? requestAnimationFrame(tick) : (last = 0);
    };
    const aim = (x, y) => {
      target = { x, y };
      if (still.matches) { pos = { x, y }; paint(); return; }
      if (!raf) raf = requestAnimationFrame(tick);
    };

    hero.addEventListener('pointermove', e => {
      if (!fine.matches || still.matches) return;
      const r = hero.getBoundingClientRect();
      aim((e.clientX - r.left) / r.width * 100, (e.clientY - r.top) / r.height * 100);
    });
    hero.addEventListener('pointerleave', () => aim(HOME.x, HOME.y));
    // if reduced motion switches on mid-visit, put the light back home at once
    still.addEventListener('change', () => { if (still.matches) { cancelAnimationFrame(raf); raf = 0; pos = { ...HOME }; target = { ...HOME }; paint(); } });
  });
})();
