// Nav over the hero. Include once per page, with `defer`, on pages whose nav has
// .site-nav--over-hero and whose first section is a .hero--under-nav.
// It does two things:
// 1. Measures the nav's height into --nav-h, so the hero can run up behind it.
//    The nav wraps onto two rows on very narrow screens, so it re-measures on resize.
// 2. Brings the nav's bar back (.is-solid) as soon as the page is scrolled at all, so the hero's
//    text never slides under bare links. Back at the very top, the bar clears again.
// 3. On Home (.site-nav--logo-in-hero), marks .is-logo-out once the hero's big logo has scrolled
//    fully out from under the nav, so the small logo only appears when the big one is gone.
(() => {
  const nav = document.querySelector('.site-nav--over-hero');
  if (!nav) return;
  const root = document.documentElement;

  const measure = () => root.style.setProperty('--nav-h', nav.offsetHeight + 'px');
  measure();
  if ('ResizeObserver' in window) new ResizeObserver(measure).observe(nav);
  else addEventListener('resize', measure);

  const bigLogo = nav.classList.contains('site-nav--logo-in-hero') && document.querySelector('.hero__logo');
  const logoOut = () => !bigLogo || bigLogo.getBoundingClientRect().bottom <= nav.getBoundingClientRect().bottom;

  let ticking = false;
  const update = () => {
    nav.classList.toggle('is-solid', window.scrollY > 0);
    nav.classList.toggle('is-logo-out', logoOut());
    ticking = false;
  };
  update();
  const queue = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue);

  // last: only once everything above works does the bar go see-through at the top
  root.classList.add('has-nav-js');
})();
