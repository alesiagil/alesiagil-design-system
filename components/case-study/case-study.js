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
  // The clip most in view plays; the rest wait. Under reduced motion nothing plays until you
  // press Play. Once you press Pause, that clip stays paused.
  const videos = [...document.querySelectorAll('.cs-video')].map(box => {
    const video = box.querySelector('video');
    const button = box.querySelector('.cs-video__toggle');
    const name = button.dataset.name || 'the clip';
    const state = { box, video, button, held: false };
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
  // Only one clip moves at a time: the one most in view. Four loops side by side are hard to read past.
  const pick = () => {
    if (still.matches) return;
    const best = videos.filter(v => v.ratio >= 0.5 && !v.held).sort((a, b) => b.ratio - a.ratio)[0];
    videos.forEach(v => { if (v !== best && !v.video.paused) v.video.pause(); });
    if (best && best.video.paused) best.video.play().catch(() => {});
  };
  const watch = new IntersectionObserver(entries => {
    entries.forEach(e => { videos.find(x => x.box === e.target).ratio = e.isIntersecting ? e.intersectionRatio : 0; });
    pick();
  }, { threshold: [0, 0.25, 0.5, 0.75, 1] });
  videos.forEach(v => { v.ratio = 0; watch.observe(v.box); });
  // pressing Play on a clip makes it the one that moves
  videos.forEach(v => v.button.addEventListener('click', () => {
    if (!v.held) videos.forEach(o => { if (o !== v && !o.video.paused) o.video.pause(); });
  }));
  // turning reduced motion on stops everything; nothing starts again until you press Play
  still.addEventListener('change', () => { if (still.matches) videos.forEach(v => v.video.pause()); });
})();
