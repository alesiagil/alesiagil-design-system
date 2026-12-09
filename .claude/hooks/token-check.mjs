#!/usr/bin/env node
// token-check: flags hard-coded design values and failing color contrast.
//
// Runs two ways:
//   1. As a Claude Code PostToolUse hook: reads the edited file path from stdin (JSON).
//      If it finds problems it prints them and exits with code 2, which sends the
//      message back to Claude so it fixes them right away.
//   2. By hand: node .claude/hooks/token-check.mjs <file> [file...]   (exit 1 on problems)
//
// No packages. The contrast math is the WCAG 2.x formula, written out below.

import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const ROOT = process.env.CLAUDE_PROJECT_DIR || process.cwd();
const TOKENS_CSS = path.join(ROOT, 'dist/tokens.css');

// Files that may define raw values (they ARE the source of values).
const TOKEN_SOURCE_DIRS = ['dist/', 'tokens/', 'directions/'];
// Files we never check.
const SKIP_DIRS = ['audit/', 'node_modules/', '.git/'];

// ---------- WCAG contrast ----------
function hexToRgb(hex) {
  let h = hex.replace('#', '');
  if (h.length === 3 || h.length === 4) h = [...h].map(c => c + c).join('');
  return { r: parseInt(h.slice(0, 2), 16), g: parseInt(h.slice(2, 4), 16), b: parseInt(h.slice(4, 6), 16),
           a: h.length === 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1 };
}
function parseColor(v) {
  v = v.trim().toLowerCase();
  if (v === 'white') return { r: 255, g: 255, b: 255, a: 1 };
  if (v === 'black') return { r: 0, g: 0, b: 0, a: 1 };
  if (/^#[0-9a-f]{3,8}$/.test(v)) return hexToRgb(v);
  const m = v.match(/^rgba?\(([^)]+)\)$/);
  if (m) { const p = m[1].split(/[\s,/]+/).filter(Boolean).map(Number); return { r: p[0], g: p[1], b: p[2], a: p[3] ?? 1 }; }
  return null;
}
function luminance({ r, g, b }) {
  const ch = c => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * ch(r) + 0.7152 * ch(g) + 0.0722 * ch(b);
}
function contrast(fg, bg) {
  // Blend a semi-transparent foreground onto the background first.
  const f = fg.a < 1 ? { r: fg.r * fg.a + bg.r * (1 - fg.a), g: fg.g * fg.a + bg.g * (1 - fg.a), b: fg.b * fg.a + bg.b * (1 - fg.a) } : fg;
  const [hi, lo] = [luminance(f), luminance(bg)].sort((a, b) => b - a);
  return (hi + 0.05) / (lo + 0.05);
}

// ---------- token lookup ----------
// dist/tokens.css has one shared `:root` block and one block per color mode
// (dark, light). Returns one complete token map per mode, so contrast is
// checked in every mode instead of only the last one defined.
function loadTokenModes() {
  if (!fs.existsSync(TOKENS_CSS)) return [{ mode: 'default', map: {} }];
  const css = fs.readFileSync(TOKENS_CSS, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const read = body => Object.fromEntries([...body.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)].map(m => [m[1], m[2].trim()]));
  let shared = {}; const modes = [];
  for (const b of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const sel = b[1].trim();
    if (sel === ':root') shared = { ...shared, ...read(b[2]) };
    else modes.push({ mode: (sel.match(/\.theme-([\w-]+)/) || [, sel])[1], body: read(b[2]) });
  }
  return modes.length ? modes.map(m => ({ mode: m.mode, map: { ...shared, ...m.body } })) : [{ mode: 'default', map: shared }];
}
function resolve(value, tokens, depth = 0) {
  if (depth > 10 || value == null) return null;
  const m = value.trim().match(/^var\(\s*(--[\w-]+)\s*(?:,\s*(.+))?\)$/);
  if (!m) return value.trim();
  return tokens[m[1]] != null ? resolve(tokens[m[1]], tokens, depth + 1) : (m[2] ? resolve(m[2], tokens, depth + 1) : null);
}
const toPx = v => { if (!v) return null; const m = v.match(/^(-?[\d.]+)(px|rem)$/); return m ? (m[2] === 'rem' ? +m[1] * 16 : +m[1]) : null; };

// ---------- CSS extraction ----------
// Returns [{ css, startLine }] from a .css file or from <style> blocks and style="" in .html.
function extractCss(text, ext) {
  if (ext === '.css') return [{ css: text, startLine: 1, inline: false }];
  const out = [];
  const lineAt = i => text.slice(0, i).split('\n').length;
  for (const m of text.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)) out.push({ css: m[1], startLine: lineAt(m.index + m[0].indexOf('>') + 1), inline: false });
  for (const m of text.matchAll(/\sstyle="([^"]*)"/gi)) out.push({ css: `inline{${m[1]}}`, startLine: lineAt(m.index), inline: true });
  return out;
}

// ---------- rules ----------
const ALLOWED_LENGTHS = new Set(['0', '0px', '1px', '-1px']);
const NAMED_COLORS = /\b(white|black|red|green|blue|yellow|pink|purple|orange|gray|grey|navy|magenta|cyan|hotpink|deeppink)\b/i;

function checkDeclaration(prop, rawValue, isTokenSource) {
  const problems = [];
  const value = rawValue.replace(/url\([^)]*\)/g, '');
  const isCustomProp = prop.startsWith('--');
  if (isCustomProp && isTokenSource) return problems; // defining tokens is allowed here
  // Strip var(...) so token references never count as hard-coded.
  let v = value; let prev;
  do { prev = v; v = v.replace(/var\([^()]*\)/g, ''); } while (v !== prev);

  const colors = v.match(/#[0-9a-fA-F]{3,8}\b|rgba?\([^)]*\)|hsla?\([^)]*\)/g) || [];
  if (!/^(font-family|grid-template-areas|content)$/.test(prop) && NAMED_COLORS.test(v)) colors.push(v.match(NAMED_COLORS)[0]);
  for (const c of colors) problems.push(['hard-coded color', `${prop}: ${c}`, 'use a color token, e.g. var(--color-text)']);

  for (const m of v.matchAll(/(-?\d*\.?\d+)(px|rem|em)\b/g)) {
    if (ALLOWED_LENGTHS.has(m[0])) continue;
    const [kind, eg] = /font-size/.test(prop) ? ['font-size', '--font-size-300'] : /radius/.test(prop) ? ['radius', '--radius-md']
      : /letter-spacing/.test(prop) ? ['letter-spacing', '--letter-spacing-wide'] : ['spacing/size', '--space-4'];
    problems.push(['hard-coded size', `${prop}: ${m[0]}`, `use a ${kind} token, e.g. var(${eg})`]);
  }
  if (/transition|animation/.test(prop)) {
    for (const m of v.matchAll(/\b\d*\.?\d+m?s\b/g)) problems.push(['hard-coded duration', `${prop}: ${m[0]}`, 'use var(--motion-duration-…)']);
    if (/cubic-bezier\(/.test(v)) problems.push(['hard-coded easing', `${prop}: cubic-bezier(…)`, 'use var(--motion-easing-…)']);
  }
  if (prop === 'font-weight' && /^\d{3}$/.test(v.trim())) problems.push(['hard-coded weight', `${prop}: ${v.trim()}`, 'use var(--font-weight-…)']);
  if (prop === 'line-height' && /^\d*\.\d+$|^[2-9]$/.test(v.trim())) problems.push(['hard-coded line-height', `${prop}: ${v.trim()}`, 'use var(--line-height-…)']);
  if (prop === 'font-family' && v.trim() && !/^(inherit|initial|unset)$/.test(v.trim())) problems.push(['hard-coded font', `${prop}: ${v.trim().slice(0, 40)}`, 'use var(--font-family-…)']);
  if (prop === 'box-shadow' && v.trim() && v.trim() !== 'none' && colors.length === 0 && /\d/.test(v)) problems.push(['hard-coded shadow', `${prop}: ${v.trim().slice(0, 40)}`, 'use var(--shadow-…)']);
  return problems;
}

function checkContrastInRule(decls, modes) {
  for (const { mode, map } of modes) {
    const c = checkContrastInMode(decls, map);
    if (c) return { ...c, mode };
  }
  return null;
}
function checkContrastInMode(decls, tokens) {
  const get = p => { const d = decls.find(d => d.prop === p); return d && d.value; };
  const fgRaw = get('color');
  const bgRaw = get('background-color') || get('background');
  if (!fgRaw || !bgRaw) return null;
  const fg = parseColor(resolve(fgRaw, tokens) || '');
  const bg = parseColor(resolve(bgRaw, tokens) || '');
  if (!fg || !bg || bg.a < 1) return null; // can't know what's behind a transparent background
  const px = toPx(resolve(get('font-size') || '', tokens) || '');
  const weight = +(resolve(get('font-weight') || '', tokens) || 400);
  const large = px != null && (px >= 24 || (px >= 18.66 && weight >= 700));
  const need = large ? 3 : 4.5;
  const ratio = contrast(fg, bg);
  return ratio < need ? { ratio, need, fgRaw, bgRaw } : null;
}

// ---------- confidentiality ----------
// Terms live in a gitignored local file so the names themselves never enter the public repo.
const CONFIDENTIAL_LIST = path.join(ROOT, '.claude/confidential.local.txt');
function checkConfidential(file, rel) {
  if (!fs.existsSync(CONFIDENTIAL_LIST) || path.resolve(file) === CONFIDENTIAL_LIST || /\.local\./.test(rel)) return [];
  const terms = fs.readFileSync(CONFIDENTIAL_LIST, 'utf8').split('\n').map(t => t.trim().toLowerCase()).filter(t => t && !t.startsWith('#'));
  let text; try { text = fs.readFileSync(file, 'utf8'); } catch { return []; }
  const out = [];
  text.split('\n').forEach((line, i) => {
    // a locked page's encrypted text is one long run of random letters, which can spell a
    // short term by chance; blank out runs of 200+ base64 characters before checking
    const l = line.replace(/[A-Za-z0-9+/=]{200,}/g, ' ').toLowerCase();
    if (terms.some(t => l.includes(t))) out.push([rel, i + 1, 'CONFIDENTIAL', 'this line contains a term from .claude/confidential.local.txt', 'remove it: this repo is public']);
  });
  return out;
}

function checkFile(file) {
  const rel = path.relative(ROOT, path.resolve(file)).split(path.sep).join('/');
  const ext = path.extname(file).toLowerCase();
  if (SKIP_DIRS.some(d => rel.startsWith(d))) return [];
  return [...checkConfidential(file, rel), ...checkDesign(file, rel, ext)];
}

function checkDesign(file, rel, ext) {
  const findings = [];
  const modes = loadTokenModes();

  // Token source edits: the build script owns the contrast pairs. It checks every
  // pair in $contrastPairs in every mode, and that dist/tokens.css is up to date.
  if (rel === 'tokens/tokens.json' || rel === 'dist/tokens.css') {
    const build = path.join(ROOT, 'scripts/build-tokens.mjs');
    if (!fs.existsSync(build)) return [];
    const r = spawnSync(process.execPath, [build, '--check'], { cwd: ROOT, encoding: 'utf8' });
    if (r.status === 0) return [];
    const out = (r.stdout + r.stderr).trim().split('\n').filter(l => /FAIL|out of date|Error|Unknown/.test(l));
    return (out.length ? out : ['build-tokens --check failed']).map(l => [rel, 1, 'tokens', l.trim(), 'fix tokens.json, then run node scripts/build-tokens.mjs']);
  }
  if (ext !== '.css' && ext !== '.html') return [];

  const isTokenSource = TOKEN_SOURCE_DIRS.some(d => rel.startsWith(d));
  const text = fs.readFileSync(file, 'utf8');
  for (const { css, startLine } of extractCss(text, ext)) {
    const clean = css.replace(/\/\*[\s\S]*?\*\//g, m => m.replace(/[^\n]/g, ' ')); // drop comments, keep line numbers
    // Explicit contrast annotations: /* contrast: --color-a on --color-b */
    for (const m of css.matchAll(/contrast:\s*(--[\w-]+)\s+on\s+(--[\w-]+)(?:\s+min\s+([\d.]+))?/g)) {
      const line = startLine + css.slice(0, m.index).split('\n').length - 1;
      for (const { mode, map } of modes) {
        const fg = parseColor(resolve(`var(${m[1]})`, map) || ''), bg = parseColor(resolve(`var(${m[2]})`, map) || '');
        if (fg && bg) { const r = contrast(fg, bg), need = +(m[3] || 4.5); if (r < need) { findings.push([rel, line, 'failing contrast', `${m[1]} on ${m[2]} = ${r.toFixed(2)}:1 in ${mode} mode (needs ${need}:1)`, 'pick a different token pair']); break; } }
      }
    }
    for (const rule of clean.matchAll(/([^{}]*)\{([^{}]*)\}/g)) {
      const selector = rule[1].trim();
      if (selector.startsWith('@')) continue;
      const bodyStart = rule.index + rule[0].indexOf('{') + 1;
      const decls = [];
      let offset = bodyStart;
      for (const part of rule[2].split(';')) {
        const m = part.match(/^\s*([-\w]+)\s*:\s*([\s\S]+?)\s*$/);
        if (m) {
          const line = startLine + clean.slice(0, offset + part.search(/\S/)).split('\n').length - 1;
          decls.push({ prop: m[1].toLowerCase(), value: m[2], line });
          for (const [kind, what, fix] of checkDeclaration(m[1].toLowerCase(), m[2], isTokenSource)) findings.push([rel, line, kind, what, fix]);
        }
        offset += part.length + 1;
      }
      const c = checkContrastInRule(decls, modes);
      if (c) findings.push([rel, decls[0]?.line ?? startLine, 'failing contrast', `${selector.slice(0, 40)}: ${c.fgRaw} on ${c.bgRaw} = ${c.ratio.toFixed(2)}:1 in ${c.mode} mode (needs ${c.need}:1)`, 'pick a passing token pair']);
    }
  }
  // A /* token-ok: reason */ comment silences design findings on its own line.
  const okLines = new Set(text.split('\n').flatMap((l, i) => /token-ok/.test(l) ? [i + 1] : []));
  return findings.filter(f => !(f[2] !== 'failing contrast' && okLines.has(f[1])));
}

function report(findings) {
  const lines = findings.slice(0, 40).map(([f, l, kind, what, fix]) => `  ${f}:${l}  [${kind}] ${what}  → ${fix}`);
  if (findings.length > 40) lines.push(`  …and ${findings.length - 40} more`);
  return `token-check found ${findings.length} problem${findings.length === 1 ? '' : 's'}:\n${lines.join('\n')}\n` +
    (findings.some(f => f[2] === 'CONFIDENTIAL') ? 'CONFIDENTIAL lines must be removed before anything is committed.\n' : '') +
    `Fix them with tokens from dist/tokens.css, or add /* token-ok: reason */ on the line if the value is intentional.`;
}

// ---------- entry ----------
const args = process.argv.slice(2);
if (args.length) {
  const all = args.flatMap(f => fs.existsSync(f) ? checkFile(f) : []);
  if (all.length) { console.log(report(all)); process.exit(1); }
  console.log(`token-check: ${args.length} file(s) clean.`);
} else {
  let input = '';
  try { input = fs.readFileSync(0, 'utf8'); } catch { process.exit(0); }
  let file;
  try { const j = JSON.parse(input); file = j.tool_input?.file_path || j.tool_input?.path; } catch { process.exit(0); }
  if (!file || !fs.existsSync(file)) process.exit(0);
  const findings = checkFile(file);
  if (findings.length) { console.error(report(findings)); process.exit(2); }
}
