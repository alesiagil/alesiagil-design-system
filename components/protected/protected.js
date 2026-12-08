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
  const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));

  async function open(password) {
    const material = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey']);
    const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: bytes(vault.salt), iterations: vault.iterations, hash: 'SHA-256' }, material, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
    const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes(vault.iv) }, key, bytes(vault.data));   // throws on a wrong password
    return JSON.parse(new TextDecoder().decode(plain));
  }

  function show({ title, html }) {
    const t = document.createElement('template');
    t.innerHTML = html;
    if (title) document.title = title;
    box.replaceWith(t.content);
    // start screen readers and keyboards at the case study's heading
    const h1 = document.querySelector('main h1, h1');
    if (h1) { h1.setAttribute('tabindex', '-1'); h1.setAttribute('data-protected-focus', ''); h1.focus(); }
    document.dispatchEvent(new CustomEvent('protected:open'));   // for anything on the page that needs the content
  }

  const busy = on => {
    box.classList.toggle('is-busy', on);
    button.setAttribute('aria-disabled', on ? 'true' : 'false');
    button.textContent = on ? 'Unlocking…' : 'Unlock';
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
      try { sessionStorage.setItem(KEY, password); } catch {}
      show(content);
    } catch {
      busy(false);
      input.setAttribute('aria-invalid', 'true');
      msg.dataset.tone = 'error';
      msg.textContent = "That password didn't work. Check it and try again.";
      input.select();
    }
  });
  input.addEventListener('input', () => { input.removeAttribute('aria-invalid'); if (msg.dataset.tone === 'error') { msg.textContent = ''; msg.dataset.tone = ''; } });

  // unlocked earlier in this tab: try that password quietly; if it's for another page, show the form
  let saved = null;
  try { saved = sessionStorage.getItem(KEY); } catch {}
  if (saved) open(saved).then(show, () => {});
})();
