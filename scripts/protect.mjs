// Password-protects pages by encrypting them. Plain Node, no packages.
//
// Why: this repo is public, so anything committed can be read by anyone. A password screen alone
// would hide nothing. Instead, the readable page lives in private/ (gitignored, it never leaves
// this Mac), and this script commits only a locked copy: the protected part of the page, images
// included, encrypted with your password. The browser unlocks it when the password is typed
// (components/protected/protected.js).
//
// How it's locked: PBKDF2-SHA256 (600,000 rounds) turns the password into a key; AES-256-GCM
// encrypts the content. The password is never stored anywhere. Use a long passphrase: anyone can
// download the locked file and try guesses offline, and the rounds only slow that down.
//
// Use:
//   node scripts/protect.mjs                    locks every private/**/index.html into the same path
//                                               without private/ (private/work/project/ -> work/project/)
//   node scripts/protect.mjs --in a.html --out b.html     one file (the component demo uses this)
// The password is asked for twice, hidden. For tests only: PROTECT_PASSWORD=... in the environment.
//
// Writing a page: mark the protected part with <!-- protected:start --> and <!-- protected:end -->.
// Everything outside the markers stays public, so keep it generic: the nav, the footer. The <title>
// is replaced with a generic one and the real title is locked inside. Local images (<img src>)
// inside the markers are embedded, so they're locked too.
// So the locked page still says where you are, the <head> can name what's already public (the
// Home card's label and title) and where "All work" goes back to. They stay readable:
//   <meta name="protected:back" content="../../#work">
//   <meta name="protected:eyebrow" content="Medical device · Embedded and mobile">
//   <meta name="protected:heading" content="Speed for experts, clarity for beginners">

import { webcrypto } from 'node:crypto';
import { readFileSync, writeFileSync, readdirSync, statSync, mkdirSync } from 'node:fs';
import { dirname, join, relative, extname, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';

const { subtle } = webcrypto;
const ITERATIONS = 600000;
const START = '<!-- protected:start -->', END = '<!-- protected:end -->';
const PUBLIC_TITLE = 'Protected case study: Alesia Gil';
const MIME = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.gif': 'image/gif' };
const b64 = bytes => Buffer.from(bytes).toString('base64');
const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

async function encrypt(password, text) {
  const salt = webcrypto.getRandomValues(new Uint8Array(16));
  const iv = webcrypto.getRandomValues(new Uint8Array(12));
  const material = await subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey']);
  const key = await subtle.deriveKey({ name: 'PBKDF2', salt, iterations: ITERATIONS, hash: 'SHA-256' }, material, { name: 'AES-GCM', length: 256 }, false, ['encrypt']);
  const data = await subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(text));
  return { v: 1, iterations: ITERATIONS, salt: b64(salt), iv: b64(iv), data: b64(new Uint8Array(data)) };
}

// the unlock form that takes the protected part's place (styled by components/protected/protected.css)
const lockMarkup = (vault, ctx = {}) => `<section class="protected" aria-labelledby="protected-title">
${ctx.back ? `  <p class="protected__back"><a class="link link--standalone" href="${esc(ctx.back)}"><span aria-hidden="true">←</span> All work</a></p>\n` : ''}${ctx.eyebrow ? `  <p class="protected__eyebrow">${esc(ctx.eyebrow)}</p>\n` : ''}  <h1 class="protected__title" id="protected-title">${ctx.heading ? esc(ctx.heading) : 'This case study is password protected'}</h1>
  <p class="protected__lede">${ctx.heading ? '<svg class="protected__lock" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false"><rect x="3" y="7" width="10" height="7" rx="1.5" fill="currentColor"/><path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>Password protected. It' : 'It'} covers client work under NDA. If you were given a password, enter it here.</p>
  <form class="protected__form" novalidate>
    <div class="protected__head">
      <label class="protected__label" for="protected-password">Password</label>
      <button class="protected__reveal" type="button" aria-pressed="false" aria-controls="protected-password" hidden>Show password</button>
    </div>
    <div class="protected__row">
      <input class="protected__input" id="protected-password" name="password" type="password" autocomplete="current-password" spellcheck="false" required aria-describedby="protected-msg" />
      <button class="btn protected__submit" type="submit">Unlock</button>
    </div>
    <p class="protected__msg" id="protected-msg" role="status"></p>
  </form>
  <noscript><p class="protected__msg">Unlocking needs JavaScript turned on.</p></noscript>
  <script type="application/json" class="protected__vault">${JSON.stringify(vault)}</script>
</section>`;

async function lock(src, out, password) {
  const html = readFileSync(src, 'utf8');
  const a = html.indexOf(START), b = html.indexOf(END);
  if (a < 0 || b < a || html.indexOf(START, a + 1) >= 0) throw new Error(`${src}: needs exactly one ${START} … ${END} pair`);
  const titleMatch = html.match(/<title>([\s\S]*?)<\/title>/);
  // embed local images (HTML <img src> and SVG <image href>), so they're locked with the text
  const inner = html.slice(a + START.length, b).replace(/(<img\b[^>]*?\bsrc="|<image\b[^>]*?\bhref=")([^"]+)(")/g, (m, pre, path, post) => {
    if (/^(data:|https?:)/.test(path)) return m;
    const file = resolve(dirname(src), path), type = MIME[extname(file).toLowerCase()];
    if (!type) throw new Error(`${src}: unknown image type ${path}`);
    return pre + `data:${type};base64,` + readFileSync(file).toString('base64') + post;
  });
  const vault = await encrypt(password, JSON.stringify({ title: titleMatch ? titleMatch[1].trim() : '', html: inner }));
  const meta = name => (html.slice(0, a).match(new RegExp(`<meta name="protected:${name}" content="([^"]*)"`)) || [])[1]
    ?.replace(/&middot;/g, '·').replace(/&amp;/g, '&');
  const ctx = { back: meta('back'), eyebrow: meta('eyebrow'), heading: meta('heading') };
  let page = html.slice(0, a) + lockMarkup(vault, ctx) + html.slice(b + END.length);
  // the tab title: the public heading when there is one, so it matches the page's h1
  const publicTitle = ctx.heading ? `${ctx.heading} (password protected): Alesia Gil` : PUBLIC_TITLE;
  if (titleMatch) page = page.replace(titleMatch[0], `<title>${esc(publicTitle)}</title>`);
  // a last check: nothing readable from the protected part may survive in the locked file
  const words = inner.replace(/<[^>]*>/g, ' ').match(/[A-Za-z][A-Za-z'’-]{5,}/g) || [];
  const visible = page.replace(JSON.stringify(vault), '');   // the scrambled data itself could hold a word by chance
  const leaks = [...new Set(words)].filter(w => visible.includes(w) && !lockMarkup({}, ctx).includes(w) && !html.slice(0, a).includes(w) && !html.slice(b).includes(w));
  if (leaks.length) throw new Error(`${src}: protected words still readable in the output: ${leaks.slice(0, 5).join(', ')}`);
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, page);
  console.log(`locked ${relative(process.cwd(), src)} -> ${relative(process.cwd(), out)} (${(page.length / 1024).toFixed(0)} KB)`);
}

function readHidden(prompt) {
  return new Promise((ok, fail) => {
    const { stdin, stdout } = process;
    if (!stdin.isTTY) return fail(new Error('Run this in a terminal, so the password can be typed hidden.'));
    stdout.write(prompt);
    stdin.setRawMode(true); stdin.resume(); stdin.setEncoding('utf8');
    let value = '';
    const onData = chunk => {
      for (const c of chunk) {
        if (c === '\r' || c === '\n') { stdin.setRawMode(false); stdin.pause(); stdin.off('data', onData); stdout.write('\n'); return ok(value); }
        if (c === '\u0003') { stdout.write('\n'); process.exit(130); }
        if (c === '\u007f' || c === '\b') value = value.slice(0, -1);
        else value += c;
      }
    };
    stdin.on('data', onData);
  });
}

async function getPassword() {
  if (process.env.PROTECT_PASSWORD) return process.env.PROTECT_PASSWORD;
  const first = await readHidden('Password: ');
  if (first.length < 12) throw new Error('Use at least 12 characters: a few words in a row works well.');
  if (await readHidden('Again: ') !== first) throw new Error("The two didn't match. Nothing was locked.");
  return first;
}

const findSources = dir => readdirSync(dir).flatMap(name => {
  const p = join(dir, name);
  return statSync(p).isDirectory() ? findSources(p) : name === 'index.html' ? [p] : [];
});

const args = process.argv.slice(2);
try {
  let jobs;
  if (args.includes('--in')) {
    jobs = [[args[args.indexOf('--in') + 1], args[args.indexOf('--out') + 1]]];
    if (!jobs[0][0] || !jobs[0][1]) throw new Error('Give both --in and --out.');
  } else {
    // the readable sources must never be committed: refuse if private/ isn't ignored by git
    try { execFileSync('git', ['check-ignore', '-q', 'private/index.html']); }
    catch { throw new Error('private/ is not in .gitignore. Fix that first, so the readable pages never get committed.'); }
    jobs = findSources('private').map(src => [src, relative('private', src)]);
    if (!jobs.length) throw new Error('Nothing to lock: no private/**/index.html found.');
  }
  const password = await getPassword();
  for (const [src, out] of jobs) await lock(src, out, password);
} catch (e) {
  console.error(e.message);
  process.exit(1);
}
