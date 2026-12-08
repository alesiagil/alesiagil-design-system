// Button pointer circle. Include once per page, after the buttons or with `defer`.
// It does two things:
// 1. Turns the circle on (adds .has-pointer-glow to <html>) only for a real mouse or trackpad.
//    Touch screens and pages without this script get the plain color shift instead.
// 2. Places the circle exactly under the pointer while it's over a button, or a nav link (nav.css),
//    which gets the same circle with no box around it. No smoothing: the circle is where your pointer is.
(() => {
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  const sync = () => document.documentElement.classList.toggle('has-pointer-glow', fine.matches);
  sync();
  fine.addEventListener('change', sync);

  const place = e => {
    const btn = e.target.closest && e.target.closest('.btn, .site-nav__link');
    if (!btn) return;
    const r = btn.getBoundingClientRect();
    btn.style.setProperty('--bx', (e.clientX - r.left) + 'px');
    btn.style.setProperty('--by', (e.clientY - r.top) + 'px');
  };
  // one listener for the whole page, so buttons added later work too
  document.addEventListener('pointerover', place);
  document.addEventListener('pointermove', place);
})();
