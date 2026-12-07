// Work card: makes the whole card open its case study, while its text stays selectable.
// Include once per page, with `defer`. Without it, the title link still works on its own.
//
// The "redundant click" pattern (Heydon Pickering, Inclusive Components, "Cards"):
// the title stays the only real link, so keyboard and screen-reader users get one stop with a
// clear name. A click elsewhere on the card is passed on to that link, unless:
//   - the click was on another link or button (it does its own thing),
//   - you were selecting text (so copying works),
//   - it wasn't a plain left click.
// Cmd/Ctrl-click and middle-click open a new tab, as they would on a normal link.
(() => {
  document.documentElement.classList.add('has-card-click');

  const linkFor = e => {
    const card = e.target.closest && e.target.closest('.work-card');
    if (!card || e.target.closest('a, button')) return null;
    return card.querySelector('.work-card__link');
  };

  document.addEventListener('click', e => {
    const link = linkFor(e);
    if (!link || e.button !== 0 || String(window.getSelection())) return;
    if (e.metaKey || e.ctrlKey) window.open(link.href, '_blank', 'noopener');
    else link.click();
  });

  // middle-click
  document.addEventListener('auxclick', e => {
    const link = linkFor(e);
    if (link && e.button === 1) window.open(link.href, '_blank', 'noopener');
  });
})();
