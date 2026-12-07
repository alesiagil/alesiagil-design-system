// Nav over the hero. Include once per page, with `defer`, on pages whose nav has
// .site-nav--over-hero and whose first section is a .hero--under-nav.
// It does two things:
// 1. Measures the nav's height into --nav-h, so the hero can run up behind it.
//    The nav wraps onto two rows on very narrow screens, so it re-measures on resize.
// 2. Brings the nav's bar back (.is-solid) as soon as the page is scrolled at all, so the hero's
//    text never slides under bare links. Back at the very top, the bar clears again.
(() => {
  const nav = document.querySelector('.site-nav--over-hero');
  if (!nav) return;
  const root = document.documentElement;

  const measure = () => root.style.setProperty('--nav-h', nav.offsetHeight + 'px');
  measure();
  if ('ResizeObserver' in window) new ResizeObserver(measure).observe(nav);
  else addEventListener('resize', measure);

  let ticking = false;
  const update = () => { nav.classList.toggle('is-solid', window.scrollY > 0); ticking = false; };
  update();
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });

  // last: only once everything above works does the bar go see-through at the top
  root.classList.add('has-nav-js');
})();
