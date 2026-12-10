// Unlocks a page that scripts/protect.mjs locked. The page holds the case study encrypted
// (AES-256-GCM, key from the password by PBKDF2-SHA256); the browser's own Web Crypto unlocks it.
// Nothing is sent anywhere: the password is checked by whether the data decrypts.
//
// After unlocking, the password stays in this tab (sessionStorage) until the tab closes, so moving
// between two protected case studies doesn't ask twice. It's never written to disk or a cookie.
(() => {
  const box = document.querySelector('.protected');
  if (!box || !window.crypto || !crypto.subtle) return;
  const vault = JSON.parse(box.querySelector('.protected__vault').textContent);
  const form = box.querySelector('.protected__form');
  const input = box.querySelector('.protected__input');
  const button = box.querySelector('.protected__submit');
  const msg = box.querySelector('.protected__msg');
  const KEY = 'protected-password';
  const remember = document.documentElement.dataset.protectedRemember !== 'off';
  // show or hide the password: a long passphrase typed blind is easy to get wrong
  const reveal = box.querySelector('.protected__reveal');
  if (reveal) {
    reveal.hidden = false;
    reveal.addEventListener('click', () => {
      const on = input.type === 'password';
      input.type = on ? 'text' : 'password';
      reveal.setAttribute('aria-pressed', String(on));
      input.focus();
    });
  }
  const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));

  async function open(password) {
    const material = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey']);
    const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: bytes(vault.salt), iterations: vault.iterations, hash: 'SHA-256' }, material, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
    const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes(vault.iv) }, key, bytes(vault.data));   // throws on a wrong password
    return JSON.parse(new TextDecoder().decode(plain));
  }

  // focus: true when someone submitted the form; a quiet unlock (saved password) leaves focus alone
  function show({ title, html }, focus) {
    const t = document.createElement('template');
    t.innerHTML = html;
    if (title) document.title = title;
    box.replaceWith(t.content);
    // start screen readers and keyboards at the case study's heading
    const h1 = document.querySelector('main h1, h1');
    if (h1 && focus) { h1.setAttribute('tabindex', '-1'); h1.setAttribute('data-protected-focus', ''); h1.focus();
      // once focus moves on within the page, the heading goes back to being plain text (no click
      // target, no tab stop). Not on blur: switching apps or a password manager's prompt blurs it too,
      // and pulling its tabindex then can drop Tab back to the top of the page.
      const settle = e => {
        if (e.target === h1) return;
        h1.removeAttribute('tabindex'); h1.removeAttribute('data-protected-focus');
        document.removeEventListener('focusin', settle);
      };
      document.addEventListener('focusin', settle); }
    document.dispatchEvent(new CustomEvent('protected:open'));   // for anything on the page that needs the content
  }

  const busy = on => {
    box.classList.toggle('is-busy', on);
    button.setAttribute('aria-disabled', on ? 'true' : 'false');
  };

  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (box.classList.contains('is-busy')) return;
    const password = input.value;
    if (!password) {
      input.setAttribute('aria-invalid', 'true');
      msg.dataset.tone = 'error';
      msg.textContent = 'Enter the password first.';
      input.focus();
      return;
    }
    busy(true);
    msg.dataset.tone = '';
    msg.textContent = 'Unlocking…';
    try {
      const content = await open(password);
      if (remember) try { sessionStorage.setItem(KEY, password); } catch {}
      show(content, true);
    } catch {
      busy(false);
      input.setAttribute('aria-invalid', 'true');
      msg.dataset.tone = 'error';
      msg.textContent = "That password didn't work. Check it and try again.";
      input.focus();
      input.select();
    }
  });
  input.addEventListener('input', () => { input.removeAttribute('aria-invalid'); if (msg.dataset.tone === 'error') { msg.textContent = ''; msg.dataset.tone = ''; } });

  // unlocked earlier in this tab: try that password quietly; if it's for another page, show the form
  // (the component demo opts out with data-protected-remember="off", so it always shows the form)
  let saved = null;
  try { if (remember) saved = sessionStorage.getItem(KEY); } catch {}
  if (saved) open(saved).then(c => show(c, false), () => {});
})();
