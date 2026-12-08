// Case study: the walkthrough tabs, the feature player, the feature videos and the section menu.
// Styles: case-study.css.
(() => {
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  // runs on load, and again when a protected page is unlocked (its content arrives then)
  const init = () => {
  // set up once: on load, or on unlock if the content wasn't there yet
  if (document.documentElement.dataset.csReady || !document.querySelector('.cs-body')) return;
  document.documentElement.dataset.csReady = 'true';

  // ---------- wide diagrams: on narrow screens they scroll sideways, so the keyboard can reach them ----------
  document.querySelectorAll('.cs-step--wide .cs-figure').forEach(fig => {
    const hint = document.createElement('p');
    hint.className = 'cs-scroll-hint';
    hint.textContent = 'Scroll sideways to see all of it.';
    hint.hidden = true;
    fig.after(hint);
    const name = (fig.querySelector('img')?.alt || 'Diagram').replace(/\.$/, '');
    const check = () => {
      const scrolls = fig.scrollWidth > fig.clientWidth + 1;
      hint.hidden = !scrolls;
      if (scrolls) { fig.tabIndex = 0; fig.setAttribute('role', 'region'); fig.setAttribute('aria-label', `${name} (scrolls sideways)`); }
      else { fig.removeAttribute('tabindex'); fig.removeAttribute('role'); fig.removeAttribute('aria-label'); }
    };
    new ResizeObserver(check).observe(fig);
  });

  // ---------- tabs: the walkthrough (pills over a screenshot) and the feature player (a list beside a clip) ----------
  // Markup: a list holding buttons, then one panel per button. Without the script every panel shows.
  // Keys: arrows (either direction), Home, End.
  const tabs = (root, n, listSel, tabSel, panelSel) => {
    const list = root.querySelector(listSel);
    if (!list) return;
    const buttons = [...list.querySelectorAll(tabSel)];
    const panels = [...root.querySelectorAll(panelSel)];
    if (!buttons.length || buttons.length !== panels.length) return;
    list.setAttribute('role', 'tablist');
    buttons.forEach((tab, i) => {
      const id = `cs-tabs-${n}-${i}`;
      tab.id = `${id}-tab`;
      tab.setAttribute('role', 'tab');
      tab.setAttribute('aria-controls', `${id}-panel`);
      panels[i].id = `${id}-panel`;
      panels[i].setAttribute('role', 'tabpanel');
      panels[i].setAttribute('aria-labelledby', tab.id);
      panels[i].tabIndex = 0;
    });
    const select = (i, focus) => {
      buttons.forEach((tab, j) => {
        const on = i === j;
        tab.setAttribute('aria-selected', String(on));
        tab.tabIndex = on ? 0 : -1;
        panels[j].hidden = !on;
      });
      if (focus) { buttons[i].focus(); buttons[i].scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
    };
    buttons.forEach((tab, i) => {
      tab.addEventListener('click', () => select(i, false));
      tab.addEventListener('keydown', e => {
        const c = buttons.length;
        const to = { ArrowRight: (i + 1) % c, ArrowDown: (i + 1) % c, ArrowLeft: (i - 1 + c) % c, ArrowUp: (i - 1 + c) % c, Home: 0, End: c - 1 }[e.key];
        if (to === undefined) return;
        e.preventDefault();
        select(to, true);
      });
    });
    select(0, false);
    root.classList.add('is-tabs');
  };
  let n = 0;
  document.querySelectorAll('.cs-walk').forEach(w => tabs(w, n++, '.cs-walk__tabs', '.cs-walk__tab', '.cs-walk__panel'));
  document.querySelectorAll('.cs-player').forEach(p => tabs(p, n++, '.cs-player__list', '.cs-player__tab', '.cs-player__panel'));

  // ---------- videos: muted loops with a visible Play / Pause ----------
  // Markup: .cs-video > video[muted loop playsinline preload="none" poster] + button.cs-video__toggle.
  // The clip most in view plays; the rest wait. In the feature player that's the selected one.
  // Under reduced motion nothing plays until you press Play. Once you press Pause, that clip stays paused.
  // a feature player where you pressed Pause stays still: picking another feature won't start it
  const stopped = new Set();
  const videos = [...document.querySelectorAll('.cs-video')].map(box => {
    const video = box.querySelector('video');
    const button = box.querySelector('.cs-video__toggle');
    const name = button.dataset.name || 'the clip';
    const state = { box, video, button, held: false, ratio: 0, player: box.closest('.cs-player') };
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
      if (video.paused) {
        state.held = false;
        if (state.player) stopped.delete(state.player);
        videos.forEach(o => { if (o !== state && !o.video.paused) o.video.pause(); });
        video.play().catch(() => {});
      } else { state.held = true; if (state.player) stopped.add(state.player); video.pause(); }
    });
    label();
    return state;
  });
  if (videos.length) {
    const pick = () => {
      videos.forEach(v => { if (v.ratio === 0 && !v.video.paused) v.video.pause(); });
      if (still.matches) return;
      const best = videos.filter(v => v.ratio >= 0.5 && !v.held && !stopped.has(v.player)).sort((a, b) => b.ratio - a.ratio)[0];
      videos.forEach(v => { if (v !== best && !v.video.paused) v.video.pause(); });
      if (best && best.video.paused) best.video.play().catch(() => {});
    };
    const watch = new IntersectionObserver(entries => {
      entries.forEach(e => { videos.find(x => x.box === e.target).ratio = e.isIntersecting ? e.intersectionRatio : 0; });
      pick();
    }, { threshold: [0, 0.25, 0.5, 0.75, 1] });
    videos.forEach(v => watch.observe(v.box));
    // turning reduced motion on stops everything; nothing starts again until you press Play
    still.addEventListener('change', () => { if (still.matches) videos.forEach(v => v.video.pause()); });
  }

  // ---------- the section menu ----------
  // Built from every .cs-section[data-toc] (its short label) that has an h2 with an id.
  const body = document.querySelector('.cs-body');
  const sections = [...document.querySelectorAll('.cs-section[data-toc]')]
    .map(s => ({ s, h: s.querySelector('h2[id]'), name: s.dataset.toc }))
    .filter(x => x.h);
  if (!body || sections.length < 2) return;

  const makeList = () => {
    const ul = document.createElement('ul');
    ul.className = 'cs-toc__list';
    sections.forEach(x => {
      const li = document.createElement('li');
      const a = document.createElement('a');
      a.className = 'cs-toc__link';
      a.href = `#${x.h.id}`;
      const t = document.createElement('span');
      t.className = 'cs-toc__text';
      t.textContent = x.name;
      a.append(t);
      li.append(a);
      ul.append(li);
    });
    return ul;
  };

  // go to a section and start reading (and tabbing) at its heading
  const go = (e, a) => {
    const h = document.getElementById(a.hash.slice(1));
    if (!h) return;
    e.preventDefault();
    h.setAttribute('tabindex', '-1');
    h.focus({ preventScroll: true });
    h.scrollIntoView({ behavior: still.matches ? 'auto' : 'smooth', block: 'start' });
    history.replaceState(null, '', a.hash);
  };

  // wide screens: the rail
  const rail = document.createElement('nav');
  rail.className = 'cs-rail';
  rail.setAttribute('aria-labelledby', 'cs-rail-title');
  rail.innerHTML = '<p class="cs-toc__title" id="cs-rail-title">Sections</p>';
  rail.append(makeList());
  body.prepend(rail);
  body.classList.add('has-rail');
  rail.addEventListener('click', e => { const a = e.target.closest('a'); if (a) go(e, a); });

  // phones, tablets, short screens: the bar and the sheet
  const bar = document.createElement('button');
  bar.type = 'button';
  bar.className = 'cs-bar theme-dark';
  bar.setAttribute('aria-haspopup', 'dialog');
  bar.setAttribute('aria-expanded', 'false');
  bar.innerHTML = '<span class="cs-bar__label">Sections</span><span class="cs-bar__current"></span><span class="cs-bar__chev" aria-hidden="true"></span>';
  const sheet = document.createElement('dialog');
  sheet.className = 'cs-sheet theme-dark';
  sheet.setAttribute('aria-labelledby', 'cs-sheet-title');
  sheet.innerHTML = '<div class="cs-sheet__handle" aria-hidden="true"></div><div class="cs-sheet__head"><h2 class="cs-toc__title" id="cs-sheet-title">Sections</h2><button class="cs-sheet__close" type="button">Close</button></div><nav aria-labelledby="cs-sheet-title"></nav>';
  sheet.querySelector('nav').append(makeList());
  rail.after(bar);   // early in the Tab order, though it shows at the bottom
  body.after(sheet);

  bar.addEventListener('click', () => {
    sheet.showModal();
    bar.setAttribute('aria-expanded', 'true');
    sheet.querySelector('[aria-current]')?.focus();   // start where you are
  });
  sheet.addEventListener('close', () => { bar.setAttribute('aria-expanded', 'false'); sheet.style.translate = ''; });
  sheet.querySelector('.cs-sheet__close').addEventListener('click', () => sheet.close());
  sheet.addEventListener('click', e => {
    if (e.target === sheet) {   // a tap on the dimmed page closes it; a tap on the sheet's own edge doesn't
      const r = sheet.getBoundingClientRect();
      if (e.clientY < r.top || e.clientY > r.bottom || e.clientX < r.left || e.clientX > r.right) sheet.close();
      return;
    }
    const a = e.target.closest('a');
    if (!a) return;
    sheet.close();
    go(e, a);
  });
  // swipe the sheet down to close it
  let y0 = null;
  sheet.addEventListener('touchstart', e => { y0 = sheet.scrollTop > 0 ? null : e.touches[0].clientY; }, { passive: true });
  sheet.addEventListener('touchmove', e => {
    if (y0 === null) return;
    sheet.style.translate = `0 ${Math.max(0, e.touches[0].clientY - y0)}px`;
  }, { passive: true });
  sheet.addEventListener('touchend', e => {
    if (y0 === null) return;
    const dy = e.changedTouches[0].clientY - y0;
    y0 = null;
    if (dy > 80) sheet.close(); else sheet.style.translate = '';
  });

  // the bar: shown while the story is on screen
  new IntersectionObserver(([e]) => bar.classList.toggle('is-shown', e.isIntersecting), { rootMargin: '0px 0px -60% 0px' }).observe(body);
  // the rail: shown only while all of it sits inside the light story, never over the dark head or the band after it
  let ticking = false;
  const fit = () => {
    ticking = false;
    const b = body.getBoundingClientRect();
    const r = rail.getBoundingClientRect();
    rail.classList.toggle('is-shown', r.height > 0 && b.top <= r.top && b.bottom >= r.bottom);
  };
  const queue = () => { if (!ticking) { ticking = true; requestAnimationFrame(fit); } };
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue);
  fit();

  // the current section: the one crossing the upper part of the screen
  const current = bar.querySelector('.cs-bar__current');
  const mark = x => {
    document.querySelectorAll('.cs-toc__link').forEach(a => {
      if (a.hash === `#${x.h.id}`) a.setAttribute('aria-current', 'location');
      else a.removeAttribute('aria-current');
    });
    current.textContent = x.name;
  };
  const spy = new IntersectionObserver(entries => {
    entries.forEach(e => { if (e.isIntersecting) mark(sections.find(x => x.s === e.target)); });
  }, { rootMargin: '-30% 0px -65% 0px' });
  sections.forEach(x => spy.observe(x.s));
  mark(sections[0]);
  };
  init();
  document.addEventListener('protected:open', init);
})();
