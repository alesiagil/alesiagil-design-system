// Case study: the walkthrough tabs and the feature videos. Styles: case-study.css.
(() => {
  const still = matchMedia('(prefers-reduced-motion: reduce)');

  // ---------- walkthrough: tabs over one screenshot ----------
  // Markup: .cs-walk > .cs-walk__tabs (buttons .cs-walk__tab, one per panel) + .cs-walk__panel figures.
  // Without the script every screen shows in a row; with it, one at a time. Keys: arrows, Home, End.
  document.querySelectorAll('.cs-walk').forEach((walk, w) => {
    const list = walk.querySelector('.cs-walk__tabs');
    const tabs = [...list.querySelectorAll('.cs-walk__tab')];
    const panels = [...walk.querySelectorAll('.cs-walk__panel')];
    if (!tabs.length || tabs.length !== panels.length) return;
    list.setAttribute('role', 'tablist');
    tabs.forEach((tab, i) => {
      const id = `cs-walk-${w}-${i}`;
      tab.id = `${id}-tab`;
      tab.setAttribute('role', 'tab');
      tab.setAttribute('aria-controls', `${id}-panel`);
      panels[i].id = `${id}-panel`;
      panels[i].setAttribute('role', 'tabpanel');
      panels[i].setAttribute('aria-labelledby', tab.id);
      panels[i].tabIndex = 0;
    });
    const select = (i, focus) => {
      tabs.forEach((tab, j) => {
        const on = i === j;
        tab.setAttribute('aria-selected', String(on));
        tab.tabIndex = on ? 0 : -1;
        panels[j].hidden = !on;
      });
      if (focus) { tabs[i].focus(); tabs[i].scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
    };
    tabs.forEach((tab, i) => {
      tab.addEventListener('click', () => select(i, false));
      tab.addEventListener('keydown', e => {
        const n = tabs.length;
        const to = { ArrowRight: (i + 1) % n, ArrowLeft: (i - 1 + n) % n, Home: 0, End: n - 1 }[e.key];
        if (to === undefined) return;
        e.preventDefault();
        select(to, true);
      });
    });
    select(0, false);
  });

  // ---------- videos: muted loops with a visible Play / Pause ----------
  // Markup: .cs-video > video[muted loop playsinline preload="none" poster] + button.cs-video__toggle.
  // They play while on screen and pause off screen. Under reduced motion nothing plays until you
  // press Play. Once you press Pause, that clip stays paused.
  const videos = [...document.querySelectorAll('.cs-video')].map(box => {
    const video = box.querySelector('video');
    const button = box.querySelector('.cs-video__toggle');
    const name = button.dataset.name || 'the clip';
    const state = { box, video, button, held: false, seen: false };
    const label = () => {
      const playing = !video.paused;
      box.classList.toggle('is-playing', playing);
      button.textContent = playing ? 'Pause' : 'Play';
      button.setAttribute('aria-label', `${playing ? 'Pause' : 'Play'} ${name}`);
    };
    video.addEventListener('play', label);
    video.addEventListener('pause', label);
    button.hidden = false;
    button.addEventListener('click', () => {
      if (video.paused) { state.held = false; video.play().catch(() => {}); }
      else { state.held = true; video.pause(); }
    });
    label();
    return state;
  });
  if (!videos.length) return;
  const watch = new IntersectionObserver(entries => entries.forEach(e => {
    const v = videos.find(x => x.box === e.target);
    v.seen = e.isIntersecting;
    if (!v.seen) v.video.pause();
    else if (!v.held && !still.matches) v.video.play().catch(() => {});
  }), { threshold: 0.5 });
  videos.forEach(v => watch.observe(v.box));
  // turning reduced motion on stops everything; nothing starts again until you press Play
  still.addEventListener('change', () => { if (still.matches) videos.forEach(v => v.video.pause()); });
})();
