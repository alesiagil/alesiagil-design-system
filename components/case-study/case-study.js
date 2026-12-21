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
      if (scrolls) { fig.tabIndex = 0; fig.setAttribute('role', 'region'); fig.setAttribute('aria-label', 'Diagram, scrolls sideways'); }
      else { fig.removeAttribute('tabindex'); fig.removeAttribute('role'); fig.removeAttribute('aria-label'); }
    };
    new ResizeObserver(check).observe(fig);
  });

  // ---------- live screens: a product screen rebuilt in code that runs by itself, with a visible Play / Pause ----------
  // Markup: .cs-live[data-loop="60"][data-phases="a:9,b:5"] > .cs-live__screen + button.cs-video__toggle[data-name][hidden]
  // On the screen it sets --t (seconds into the loop), --p (0 to 1 across the loop), --wob (a slow 0 to 1 swing),
  // --jit (a slower, uneven -1 to 1 drift), --drift (0 to 1, steady), --spin (0 to 1, fast) and data-phase (the phases
  // take turns). Numbers: [data-live-from][data-live-to] count across the loop, with optional data-live-pad (digits),
  // data-live-decimals, data-live-clock (the value is minutes, shown as hhmm), data-live-digit (show one character),
  // data-live-wobble (drift by up to this much, following --jit) and data-live-tick (each new value drops in).
  // Views: buttons with [data-live-view] inside the box set data-view on the screen (for example two tabs drawn on it).
  // States (the box's own controls, drawn over the screen; CSS shows what each state looks like):
  //   [data-live-set="key=value"] sets data-key on the screen ("key=" clears it); add data-live-toggle to clear it on a
  //   second press. data-live-focus="selector" moves focus there on opening; when a key clears, focus goes back to the
  //   control that opened it. Keys listed in the box's data-live-esc close with Esc.
  //   [data-live-cycle="key"][data-live-count][data-live-step] pages through 0 … count-1 (a carousel).
  //   data-live-flags="key:a-b|c-d" on the box sets data-key while --t is inside one of those spans, and closes
  //   anything opened with that key as its value when the span ends.
  // Values: [data-live-field="name"] shows a setting; [data-live-draft="name"] its draft while editing;
  //   [data-live-nudge="name"][data-live-by][data-live-min][data-live-max] changes the draft; [data-live-commit="name"]
  //   saves it; data-live-reset="a,b" on an opening control starts those drafts from the saved values. Each saved value
  //   is also --live-name on the screen, and data-live-base="name" makes a counting number start from it.
  // Hold: [data-live-hold="value"] stops the clock and sets data-hold (for a paused state); data-live-hold="" resumes,
  //   and data-live-restart also starts the loop over.
// Cues: data-live-cues="46:hold=alarm 80:tp=2" on the box. When the running clock reaches a cue it sets that key
//   (hold= stops the clock). A hold set by a cue plays itself through: a visible [data-live-auto="s"] control acts
//   after that many seconds unless someone has pressed something. [data-live-after="s"] always acts (a machine step).
// Start: data-live-start="key=value" on the box sets data-key the first time it plays (not under reduced motion).
// Wide only: [data-live-wide] holds controls drawn at the screen's scale. Below --breakpoint-md they'd be under 24px,
//   so there they're inert and the screen is a picture; the chapters and Play / Pause still work.
// Pressing anything in the screen pauses the clock, so nothing a person is using changes under them.
// Chapters: [data-live-seek="t"] jumps the clock to t, closes what's open and plays; add data-live-hold to land in
//   a held state instead. data-live-span="a-b" (or a matching data-live-hold) marks the current one with aria-current.
  // It plays while mostly in view, like the clips; under reduced motion it stays still until you press Play.
  document.querySelectorAll('.cs-live').forEach(box => {
    const screen = box.querySelector('.cs-live__screen');
    const button = box.querySelector('.cs-video__toggle');
    if (!screen || !button) return;
    const loop = Number(box.dataset.loop) || 60;
    const phases = (box.dataset.phases || '').split(',').filter(Boolean).map(x => { const [name, s] = x.split(':'); return { name, s: Number(s) }; });
    const cycle = phases.reduce((a, x) => a + x.s, 0);
    const nums = [...box.querySelectorAll('[data-live-from]')]; // on the screen or beside it (a second device following along)
    const name = button.dataset.name || 'the screen';
    let t = 0, last = 0, raf = 0, playing = true, held = false, story = false, inView = false, timer = 0, start = box.dataset.liveStart || '';
    const fields = {}, drafts = {}, openers = {};
    const flags = (box.dataset.liveFlags || '').split(/\s+/).filter(Boolean).map(x => {
      const [key, spans] = x.split(':');
      return { key, spans: spans.split('|').map(s => s.split('-').map(Number)) };
    });
    const cues = (box.dataset.liveCues || '').split(/\s+/).filter(Boolean).map(x => {
      const [at, kv] = x.split(':');
      const [key, value] = kv.split('=');
      return { at: Number(at), key, value };
    });
    const chapters = [...box.querySelectorAll('[data-live-seek]')];
    const css = getComputedStyle(document.documentElement);
    const tickMs = parseFloat(css.getPropertyValue('--motion-duration-base')) || 0;
    const tickEase = css.getPropertyValue('--motion-easing-standard').trim() || 'ease-out';
    const wide = matchMedia(`(min-width: ${parseFloat(css.getPropertyValue('--breakpoint-md')) || 768}px)`);
    const fit = () => box.querySelectorAll('[data-live-wide]').forEach(el => { el.inert = !wide.matches; });
    wide.addEventListener('change', fit);
    addEventListener('resize', fit, { passive: true }); // some browsers miss the change when zoom or emulation resizes the page
    fit();
    let lastIn = null; // the control last focused in the box: if what held it is hidden, focus moves to Play / Pause
    box.addEventListener('focusin', e => { lastIn = e.target; });
    const draw = () => {
      const p = (t % loop) / loop;
      const jit = 0.6 * Math.sin(t * 0.9) + 0.4 * Math.sin(t * 0.37 + 1);
      const put = (k, v) => { screen.style.setProperty(k, v); box.style.setProperty(k, v); }; // the box too, for anything drawn beside the screen
      put('--t', (t % loop).toFixed(3));
      put('--p', p.toFixed(4));
      put('--jit', jit.toFixed(4));
      put('--wob', ((Math.sin(t * 1.1) + 1) / 2).toFixed(4));
      put('--drift', ((t / 5) % 1).toFixed(4));
      put('--spin', ((t / 1.2) % 1).toFixed(4));
      if (cycle) {
        let c = t % cycle;
        for (const x of phases) { if (c < x.s) { screen.dataset.phase = x.name; break; } c -= x.s; }
      }
      flags.forEach(f => {
        const on = f.spans.some(([a, b]) => t % loop >= a && t % loop < b);
        if (on === (f.key in screen.dataset)) return;
        if (on) screen.dataset[f.key] = '';
        else { delete screen.dataset[f.key]; Object.keys(screen.dataset).forEach(k => { if (screen.dataset[k] === f.key) clear(k); }); }
      });
      nums.forEach(el => {
        const d = el.dataset;
        const from = d.liveBase ? fields[d.liveBase] : Number(d.liveFrom), to = d.liveBase ? from : Number(d.liveTo);
        const v = from + (to - from) * p + (Number(d.liveWobble) || 0) * jit;
        const two = n => String(n).padStart(2, '0');
        const s = d.liveClock !== undefined ? two(Math.floor(v / 60)) + two(Math.floor(v % 60))
          : d.liveDecimals ? v.toFixed(Number(d.liveDecimals))
          : String(Math.round(v)).padStart(Number(d.livePad) || 0, '0');
        const out = d.liveDigit === undefined ? s : s[Number(d.liveDigit)];
        if (el.textContent === out) return;
        el.textContent = out;
        // data-live-tick: the new value drops in, like a digit tile turning over
        if (playing && d.liveTick !== undefined && el.animate) el.animate([{ opacity: 0, translate: '0 -0.3em' }, { opacity: 1, translate: '0 0' }], { duration: tickMs, easing: tickEase });
      });
      const now = t % loop, h = screen.dataset.hold;
      chapters.forEach(c => {
        const span = (c.dataset.liveSpan || '').split('-').map(Number);
        const on = c.dataset.liveHold ? h === c.dataset.liveHold
          : h !== 'paused' && span.length === 2 && now >= span[0] && now < span[1];
        if (on) c.setAttribute('aria-current', 'true'); else c.removeAttribute('aria-current');
      });
      if (lastIn && !box.contains(document.activeElement) && (document.activeElement === document.body || !document.activeElement) && !visible(lastIn)) { lastIn = null; button.focus(); }
      schedule();
    };
    const frame = now => {
      const before = t % loop;
      t += Math.max(0, Math.min(0.1, (now - last) / 1000)); last = now; // never backwards, or a cue could fire twice
      const after = t % loop;
      const hits = cues.filter(c => (before <= after ? before < c.at && c.at <= after : before < c.at || c.at <= after));
      hits.forEach(c => { if (c.key !== 'hold') { screen.dataset[c.key] = c.value; sync(c.key); } });
      const stop = hits.find(c => c.key === 'hold');
      if (stop) { story = true; hold(stop.value); return; }
      draw(); raf = requestAnimationFrame(frame);
    };
    const set = on => {
      if (on === playing) return;
      playing = on;
      box.classList.toggle('is-playing', on);
      button.textContent = on ? 'Pause' : 'Play';
      button.setAttribute('aria-label', `${on ? 'Pause' : 'Play'} ${name}`);
      if (on) { last = performance.now(); raf = requestAnimationFrame(frame); } else cancelAnimationFrame(raf);
    };
    button.hidden = false;
    button.addEventListener('click', () => { story = false; held = playing; if (!playing) delete screen.dataset.hold; set(!playing); draw(); });
    new IntersectionObserver(([e]) => {
      inView = e.intersectionRatio >= 0.5;
      if (!inView) set(false);
      else if (!held && !still.matches) {
        // data-live-start="key=value": the first time it plays, it opens on that state (a setup step, say)
        if (start) { const [k, v] = start.split('='); start = ''; story = true; screen.dataset[k] = v; sync(k); }
        set(true);
      }
    }, { threshold: [0, 0.5] }).observe(box);
    still.addEventListener('change', () => { if (still.matches) { held = true; set(false); } });
    box.querySelectorAll('[data-live-view]').forEach((b, i, all) => {
      const show = () => {
        screen.dataset.view = b.dataset.liveView;
        all.forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      };
      b.addEventListener('click', show);
      if (i === 0) show();
    });

    // ---------- states, carousels, editable values and hold ----------
    const visible = el => el && el.getClientRects().length > 0;
    const sync = key => box.querySelectorAll(`[data-live-set^="${key}="]`).forEach(b => {
      const on = screen.dataset[key] === b.dataset.liveSet.slice(key.length + 1) && screen.dataset[key] !== undefined;
      if (b.hasAttribute('aria-expanded')) b.setAttribute('aria-expanded', String(on));
      if (b.hasAttribute('aria-pressed')) b.setAttribute('aria-pressed', String(on));
    });
    const showValue = (sel, name, v) => box.querySelectorAll(`[${sel}="${name}"]`).forEach(el => { el.textContent = String(v); });
    const saveField = (name, v) => { fields[name] = v; showValue('data-live-field', name, v); screen.style.setProperty(`--live-${name}`, v); };
    const showDraft = name => {
      showValue('data-live-draft', name, drafts[name]);
      box.querySelectorAll(`[data-live-nudge="${name}"]`).forEach(b => {
        const by = Number(b.dataset.liveBy), lim = Number(by < 0 ? b.dataset.liveMin : b.dataset.liveMax);
        b.disabled = !Number.isNaN(lim) && (by < 0 ? drafts[name] + by < lim : drafts[name] + by > lim);
      });
    };
    function clear(key) {
      const had = screen.dataset[key] !== undefined, inside = box.contains(document.activeElement);
      delete screen.dataset[key];
      sync(key);
      // focus goes back to whatever opened it, if focus was in the box and what held it just closed
      if (had && inside && openers[key] && !visible(document.activeElement)) (visible(openers[key]) ? openers[key] : box.querySelector('.cs-video__toggle'))?.focus();
    }
    function hold(value) {
      if (value) { screen.dataset.hold = value; held = true; set(false); }
      else { story = false; if (screen.dataset.hold !== undefined) { delete screen.dataset.hold; held = false; set(true); } }
      draw();
    }
    // a held state that plays itself through: the next visible step acts after its delay
    function schedule() {
      const next = [...box.querySelectorAll('[data-live-after], [data-live-auto]')].find(el => visible(el) && !el.disabled && getComputedStyle(el).pointerEvents !== 'none' && (el.dataset.liveAfter || story));
      if (!next) { clearTimeout(timer && timer.id); timer = 0; return; }
      if (timer && timer.el === next) return;
      clearTimeout(timer && timer.id);
      const ms = 1000 * Number(next.dataset.liveAfter || next.dataset.liveAuto);
      const id = setTimeout(() => {
        timer = 0;
        if (!visible(next) || (!next.dataset.liveAfter && (!story || !inView))) return schedule();
        act(next);
      }, ms);
      timer = { el: next, id };
    }
    box.querySelectorAll('[data-live-field]').forEach(el => { if (!(el.dataset.liveField in fields)) saveField(el.dataset.liveField, Number(el.textContent)); });
    box.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b || !box.contains(b) || b === button) return;
      if (e.isTrusted) {
        story = false;
        // a person is using the screen: the clock stops, so the run can't change it under them (a chapter plays on)
        if (b.dataset.liveSeek === undefined && playing) { held = true; set(false); }
      }
      act(b, e.isTrusted);
    });
    function act(b, user = false) {
      const d = b.dataset;
      if (d.liveSeek !== undefined) {
        t = Number(d.liveSeek);
        (box.dataset.liveEsc || '').split(/\s+/).filter(Boolean).forEach(k => { delete screen.dataset[k]; sync(k); });
        delete screen.dataset.hold;
        held = false; story = true; set(true);
      }
      if (d.liveCommit) saveField(d.liveCommit, drafts[d.liveCommit]);
      if (d.liveNudge) { drafts[d.liveNudge] += Number(d.liveBy); showDraft(d.liveNudge); }
      if (d.liveCycle) {
        const n = Number(d.liveCount), cur = Number(screen.dataset[d.liveCycle]) || 0;
        screen.dataset[d.liveCycle] = String((cur + Number(d.liveStep) + n) % n);
      }
      // hold first, so focus lands on a control that is still there afterwards
      if (d.liveRestart !== undefined) t = 0;
      if (d.liveHold !== undefined) hold(d.liveHold);
      if (d.liveSet) {
        const [key, value] = d.liveSet.split('=');
        if (!value || (d.liveToggle !== undefined && screen.dataset[key] === value)) clear(key);
        else {
          (d.liveReset || '').split(',').filter(Boolean).forEach(n => { drafts[n] = fields[n]; showDraft(n); });
          if (screen.dataset[key] === undefined) openers[key] = b;
          screen.dataset[key] = value;
          sync(key);
          // focus moves into what opened only when a person pressed, or focus is already in the screen
          if (d.liveFocus && (user || box.contains(document.activeElement))) requestAnimationFrame(() => box.querySelector(d.liveFocus)?.focus());
        }
      }
      // a step hands focus on to the next step, if focus is already in the screen (it never pulls focus in from the page)
      if (d.liveNext && box.contains(document.activeElement)) requestAnimationFrame(() => box.querySelector(d.liveNext)?.focus());
      draw();
    }
    box.addEventListener('keydown', e => {
      if (e.key !== 'Escape') return;
      const open = (box.dataset.liveEsc || '').split(/\s+/).filter(k => k && screen.dataset[k] !== undefined);
      if (open.length) { e.preventDefault(); open.forEach(clear); }
    });
    set(false);
    draw();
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

  // ---------- "What I owned": starts closed; the button opens and closes the list ----------
  document.querySelectorAll('.cs-owned').forEach(box => {
    const btn = box.querySelector('.cs-owned__toggle');
    const list = document.getElementById(btn?.getAttribute('aria-controls'));
    if (!list) return;
    const set = open => { btn.setAttribute('aria-expanded', String(open)); list.hidden = !open; };
    set(false);
    btn.addEventListener('click', () => set(btn.getAttribute('aria-expanded') !== 'true'));
  });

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
  // reached with the keyboard while it's faded out (over the dark head): bring the story up to it,
  // so the list shows on the light page it belongs to and Tab never skips it
  rail.addEventListener('focusin', () => {
    if (rail.classList.contains('is-shown')) return;
    const b = body.getBoundingClientRect(), r = rail.getBoundingClientRect();
    if (b.top > r.top) scrollBy({ top: b.top - r.top, behavior: 'instant' });            // from above: the dark head
    else if (b.bottom < r.bottom) scrollBy({ top: b.bottom - r.bottom, behavior: 'instant' });   // from below, with Shift+Tab
  });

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
  rail.after(bar);   // early in the Tab order, though it shows at the bottom; focus slides it in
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
