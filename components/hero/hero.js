// Hero light: the plum glow eases toward the pointer while it's over the hero.
// Include once per page, with `defer`. Without it, the light sits still, top right.
// It only moves for a real mouse or trackpad, and never under reduced motion: then it stays put.
(() => {
  const EASE = 0.06;          // share of the remaining distance covered each frame: a slow, soft follow
  const HOME = { x: 75, y: 40 }; // where the light rests, in % of the hero
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  const still = matchMedia('(prefers-reduced-motion: reduce)');

  document.querySelectorAll('.hero').forEach(hero => {
    let target = { ...HOME }, pos = { ...HOME }, raf = 0;
    const paint = () => {
      hero.style.setProperty('--hero-light-x', pos.x.toFixed(2) + '%');
      hero.style.setProperty('--hero-light-y', pos.y.toFixed(2) + '%');
    };
    const tick = () => {
      pos.x += (target.x - pos.x) * EASE;
      pos.y += (target.y - pos.y) * EASE;
      paint();
      raf = Math.abs(target.x - pos.x) + Math.abs(target.y - pos.y) > 0.05 ? requestAnimationFrame(tick) : 0;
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
