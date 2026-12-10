// Nav over the hero. Include once per page, with `defer`, on pages whose nav has
// .site-nav--over-hero and whose first section is a .hero--under-nav.
// It does four things (the fourth works on every page with the nav, over a hero or not):
// 1. Measures the nav's height into --nav-h, so the hero can run up behind it.
//    The nav wraps onto two rows on very narrow screens, so it re-measures on resize.
// 2. Brings the nav's bar back (.is-solid) as soon as the page is scrolled at all, so the hero's
//    text never slides under bare links. Back at the very top, the bar clears again.
// 3. On Home (.site-nav--logo-in-hero), marks .is-logo-out once the hero's big logo has scrolled
//    fully out from under the nav, so the small logo only appears when the big one is gone.
// 4. "Get in touch" opens a contact card instead of jumping to the footer. Without this script
//    the link still works and lands on the footer's contact details, so nothing depends on it.
//    The link becomes a real <button> (it opens something, it doesn't go anywhere), and the card
//    is a modal <dialog>: Esc closes it, focus stays inside, and focus returns to the button.
(() => {
  const EMAIL = 'alesia@alesiagil.com';
  const LINKEDIN = 'https://linkedin.com/in/alesiagil';
  const links = [...document.querySelectorAll('.site-nav a.btn[href$="#contact"]')];
  if (!links.length || !window.HTMLDialogElement) return;

  const card = document.createElement('dialog');
  card.className = 'site-contact theme-dark';
  card.setAttribute('aria-labelledby', 'site-contact-h');
  card.setAttribute('aria-describedby', 'site-contact-lede');
  card.innerHTML = `
    <div class="site-contact__head">
      <h2 class="site-contact__title" id="site-contact-h">Get in touch</h2>
      <button class="site-contact__close" type="button" aria-label="Close">
        <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false"><path d="M3.5 3.5l9 9m0-9l-9 9" stroke="currentColor" stroke-width="1.5" fill="none"/></svg>
      </button>
    </div>
    <p class="site-contact__lede" id="site-contact-lede">Open to lead and senior product design roles. Email reaches me fastest.</p>
    <div class="site-contact__email">
      <span class="site-contact__address">${EMAIL}</span>
      <button class="btn btn--compact btn--secondary site-contact__copy" type="button">Copy</button>
    </div>
    <p class="site-contact__status" role="status"></p>
    <div class="site-contact__actions">
      <a class="btn" href="mailto:${EMAIL}">Write an email</a>
      <a class="btn btn--secondary" href="${LINKEDIN}" target="_blank" rel="noopener">LinkedIn</a>
    </div>`;
  document.body.append(card);

  const status = card.querySelector('.site-contact__status');
  const copy = card.querySelector('.site-contact__copy');
  let opener = null;

  // the demo page's reduced-motion preview sets .motion-off on the nav; the card follows it
  const open = (trigger) => {
    opener = trigger; status.textContent = ''; copy.textContent = 'Copy';
    card.classList.toggle('motion-off', !!trigger.closest('.motion-off'));
    card.showModal();
  };
  card.addEventListener('close', () => { if (opener && opener.isConnected) opener.focus(); });
  card.querySelector('.site-contact__close').addEventListener('click', () => card.close());
  // a click on the dimmed page around the card closes it too. Checked against the card's box,
  // so a click in its own padding (or a text selection that ends there) never closes it
  card.addEventListener('click', (e) => {
    if (e.target !== card || e.detail === 0) return;
    const r = card.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) card.close();
  });

  // clear, then write on the next frame, so a second Copy is announced again
  const say = (text) => { status.textContent = ''; requestAnimationFrame(() => { status.textContent = text; }); };
  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(EMAIL);
      copy.textContent = 'Copied';
      say('Email address copied.');
    } catch {
      say('Copy didn’t work here. Select the address above instead.');
    }
  });

  // "Write an email" opens the visitor's email app. With none set up (common with webmail), a
  // mailto link does nothing at all. An app opening takes focus from the page; if nothing has
  // within a second, the card copies the address and says so, instead of leaving a dead button.
  let mailCheck = 0;   // one check at a time: a second click restarts it instead of speaking twice
  card.querySelector('.site-contact__actions a[href^="mailto:"]').addEventListener('click', () => {
    clearTimeout(mailCheck);
    let left = false;
    const away = () => { left = true; };
    addEventListener('blur', away, { once: true });
    document.addEventListener('visibilitychange', away, { once: true });
    mailCheck = setTimeout(async () => {
      removeEventListener('blur', away);
      document.removeEventListener('visibilitychange', away);
      if (left || !card.open) return;
      try {
        await navigator.clipboard.writeText(EMAIL);
        copy.textContent = 'Copied';
        say('If no email app opened, the address is copied. Paste it into a new email.');
      } catch {
        say('If no email app opened, copy the address above.');
      }
    }, 1000);
  });

  for (const a of links) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = a.className;
    b.textContent = a.textContent;
    b.setAttribute('aria-haspopup', 'dialog');
    b.addEventListener('click', () => open(b));
    a.replaceWith(b);
  }
})();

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
