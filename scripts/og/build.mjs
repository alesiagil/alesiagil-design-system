// Renders the link-preview images (1200x630) from scripts/og/card.html with headless Chrome.
// Needs the repo served on 127.0.0.1:8766 (python3 -m http.server 8766 --bind 127.0.0.1).
// Run: node scripts/og/build.mjs   Writes assets/og/<name>.png; compress to .jpg afterwards.
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const cards = {
  home: { eyebrow: 'Lead product designer', title: 'Alesia Gil', lede: 'I design complex systems with clarity and intention.' },
  matchx: { eyebrow: 'Case study · Transplant analytics', title: 'MatchX', lede: 'Five siloed lab tools became one platform for organ transplant testing.' },
  repo: { eyebrow: 'Case study · Built in Claude Code', title: 'The repo behind my brand', lede: 'My portfolio rebuilt as a design system in Claude Code, with no Figma.' },
};
mkdirSync('assets/og', { recursive: true });
for (const [name, c] of Object.entries(cards)) {
  const url = 'http://127.0.0.1:8766/scripts/og/card.html?' + new URLSearchParams(c);
  execFileSync(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--virtual-time-budget=3000',
    '--window-size=1200,630', `--screenshot=${process.cwd()}/assets/og/${name}.png`, url], { stdio: 'ignore' });
  console.log('wrote assets/og/' + name + '.png');
}
