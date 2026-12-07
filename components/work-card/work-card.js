// Work card: makes the whole card open its case study, while its text stays selectable.
// Include once per page, with `defer`. Without it, the title link still works on its own, and the
// card doesn't pretend otherwise: the whole-card hover only shows once this script has run.
//
// The "redundant click" pattern (Heydon Pickering, Inclusive Components, "Cards"):
// the title stays the only real link, so keyboard and screen-reader users get one stop with a
// clear name. A click elsewhere on the card is passed on to that link, except:
//   - on anything interactive of its own (links, buttons, form fields…),
//   - while you're selecting text: dragging, or double- and triple-clicking a word or line.
//     A single click on text waits a moment (DOUBLE_CLICK_WAIT) to see if a second click follows.
//     Clicks on the image or empty space open at once.
//   - with Shift or Alt held: those mean "new window" and "download" on a real link, so they're
//     left to the title.
// Cmd/Ctrl-click and middle-click open a new tab, as they would on a normal link.
(() => {
  const DOUBLE_CLICK_WAIT = 250; // ms: roughly the shortest double-click interval systems allow
  const INTERACTIVE = 'a, button, input, select, textarea, label, summary, [role="button"], [tabindex]';
  const TEXT = 'p, h1, h2, h3, h4, li, .work-card__summary, .work-card__proof, .work-card__eyebrow';
  let pending = null;

  document.documentElement.classList.add('has-card-click');

  const linkFor = e => {
    const card = e.target.closest && e.target.closest('.work-card');
    if (!card) return null;
    // skip the card's own controls; a page wrapper with tabindex (like <main>) doesn't count
    const own = e.target.closest(INTERACTIVE);
    if (own && card.contains(own)) return null;
    return card.querySelector('.work-card__link');
  };
  const selecting = () => String(window.getSelection()).length > 0;
  const newTab = link => window.open(link.href, '_blank', 'noopener');

  document.addEventListener('click', e => {
    const link = linkFor(e);
    if (!link || e.button !== 0 || e.shiftKey || e.altKey) return;

    // a second or third click: it's a selection, cancel the first click's open
    if (e.detail > 1) { clearTimeout(pending); pending = null; return; }
    if (selecting()) return;

    const open = () => { pending = null; if (selecting()) return; (e.metaKey || e.ctrlKey) ? newTab(link) : link.click(); };
    if (e.target.closest(TEXT)) { clearTimeout(pending); pending = setTimeout(open, DOUBLE_CLICK_WAIT); }
    else open();
  });

  // middle-click: open a new tab, and stop Windows/Linux auto-scroll from starting too
  document.addEventListener('mousedown', e => { if (e.button === 1 && linkFor(e)) e.preventDefault(); });
  document.addEventListener('auxclick', e => {
    const link = linkFor(e);
    if (link && e.button === 1) newTab(link);
  });
})();
