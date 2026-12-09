# CLAUDE.md: rules for this repo

This repo is a design system and visual revamp of alesiagil.com, designed and built entirely in Claude Code (no Figma). Alesia (Lead UX/UI) directs and reviews; Claude builds. Treat everything here as portfolio work a hiring manager will read.

## Hard boundaries

- **The source site `~/alesiagil` is read-only.** Never edit, commit to, push or delete anything there. Suggested fixes for it go in AUDIT.md under "Cleanup recommendations".
- **Confidential client work is off-limits.** The protected folders and client names are listed in `.claude/confidential.local.txt`. That file is gitignored, so it never leaves Alesia's machine. Never read, copy or mention anything on that list, and never write the names themselves into this public repo, including in commit messages and PR text. The hook checks every edit against the list.
- Copy images from the source site only when a page in this repo references them, and only from public case studies (MatchX).
- **Client work under NDA is password-protected for real.** Its readable pages and images live only in `private/` (gitignored) and reach the repo only encrypted, through `node scripts/protect.mjs`. Never commit anything from `private/`, and never put a protected project's details (client, screens, text) in the public parts: Home thumbnails show a description only, with no project or client name. Commit messages and PR text stay generic too.

## How we work

1. **Never commit to `main`.** Every piece of work gets its own branch (`audit`, `claude-setup`, `tokens`, `component-nav`…) and a pull request using `.github/pull_request_template.md`.
2. **Every PR gets reviewed** with the `design-review` skill, and the review is posted as a PR comment. Component and page PRs also get the `a11y-reviewer` subagent.
3. **Alesia approves and merges.** Claude never merges.
4. **Explain every change in plain language**: what changed, and why, in words a non-developer can follow.
5. **Ask before** installing packages, creating or deleting anything outside this repo, or doing anything that can't be undone.
6. **Stop at the end of each phase** for review in the browser.
7. **Keep `CASE_STUDY.md` current.** After each phase, log what was asked, what was proposed, what changed and why, what broke, and how it was fixed.

## Design rules

- **Tokens are the only source of values.** Colors, font sizes, weights, line heights, spacing, radii, shadows, durations and easings come from `tokens/tokens.json`, are compiled to `dist/tokens.css` by `node scripts/build-tokens.mjs`, and are used as `var(--…)`. Never edit `dist/tokens.css` by hand.
- **No hard-coded values** in component or page CSS. Allowed literals: `0`, `1px` hairline borders, `100%`, `auto`, `none`, `inherit`, `currentColor`, unitless `1`, and values inside `@media` conditions. Anything else needs a token, or a `/* token-ok: reason */` comment on the same line.
- **No transparency for text color.** Muted text gets its own solid token that passes contrast; never fade a color with `rgba()` to make it "secondary".
- **Links in running text keep their underline.** Link pink is under 3:1 against body text, so color alone can't mark a link (WCAG 1.4.1).
- **Modes go on containers, not controls.** `.theme-light` / `.theme-dark` go on an element that paints its own background, so every focus ring lands on its own mode. Never set `outline-offset` to 0.
- **Bands share one rhythm.** Never put two coloured bands side by side: each brings its own padding, so the colour change reads as an empty stripe. A case study's story is one colour, with a hairline between sections; the only colour change is into the dark ending. Every band pads its top and bottom with `--layout-band` (`--layout-band-lg` from 1024), and its content adds no margin at the edges. A pull quote isn't a band: it closes the section it sits in.
- **Mobile first.** Base styles target 375px; add `min-width` breakpoints using the breakpoint tokens.
- **One component, one file.** `components/<name>/<name>.css` + `components/<name>/index.html` (a demo page showing every state).

## Token naming

Pattern: `--{category}-{role}-{variant}`. Name by role, never by appearance (`--color-accent`, not `--color-pink`).

| Category | Examples |
|---|---|
| Color | `--color-bg`, `--color-surface`, `--color-text`, `--color-text-muted`, `--color-border`, `--color-border-subtle`, `--color-link`, `--color-accent`, `--color-on-accent`, `--color-emphasis`, `--color-highlight-bg / -text`, `--color-focus`, `--color-disabled-bg / -text`. Two modes: dark on `:root` / `.theme-dark`, light on `.theme-light` |
| Type | `--font-family-display`, `--font-family-body`, `--font-size-100 … 900`, `--font-weight-light / regular / medium` (light only at 20px+ on light surfaces; nothing is bold), `--line-height-tight / snug / normal`, `--letter-spacing-display / normal / label` |
| Spacing | `--space-1 … --space-12` on a 4px grid (`--space-1` = 4px) |
| Radius | `--radius-sm`, `--radius-md`, `--radius-full` |
| Effect | `--effect-grain-opacity` (the hero's film grain) |
| Shadow | `--shadow-sm`, `--shadow-md` (overlays only: C4 is flat) |
| Focus | `--focus-ring-width`, `--focus-ring-offset` (the offset is required) |
| Motion | `--motion-duration-fast / base / slow`, `--motion-easing-standard / emphasized` |
| Layout | `--layout-max-width`, `--layout-measure`, `--layout-gutter / -lg`, `--layout-band / -lg`, `--size-target`, `--breakpoint-md / lg` (768 / 1024; repeat the number inside `@media`) |

## Component states checklist

Every interactive component ships with, and its demo page shows:

- [ ] **Default**
- [ ] **Hover**, only as an enhancement (never the only way to see information)
- [ ] **Focus-visible**: a designed ring using `--color-focus`, at least 2px, with 3:1 contrast against its background
- [ ] **Active / pressed**
- [ ] **Disabled**: looks disabled, uses `disabled` or `aria-disabled`, and isn't reachable as an action
- [ ] **Empty / loading / error**, where content can be missing (cards without images, forms)
- [ ] **Responsive** at 375, 768 and 1440px
- [ ] **Reduced motion**: all transitions and animations are off or minimal under `prefers-reduced-motion: reduce`

## Accessibility checklist (WCAG 2.2 AA)

- [ ] **Text contrast**: 4.5:1 for normal text, 3:1 for large text (24px+, or 18.66px+ bold) (1.4.3)
- [ ] **Non-text contrast**: 3:1 for borders of inputs, icons and focus rings (1.4.11)
- [ ] **Focus visible and not covered** by sticky or fixed elements, including at 400% zoom (320×256). Sticky bars only stick where they fit in one short row (2.4.7, 2.4.11)
- [ ] **Target size**: interactive targets at least 24×24px (2.5.8)
- [ ] **Keyboard**: everything works with Tab / Shift+Tab / Enter / Space / Esc; no traps; logical order (2.1.1, 2.4.3)
- [ ] **Semantics**: real `<button>` for actions, `<a href>` for navigation; one `<h1>`; no skipped heading levels; `<main>`, `<nav>`, `<footer>` landmarks; a skip link (1.3.1, 2.4.1)
- [ ] **Names**: every link and button has an accessible name; icon-only controls use `aria-label` (4.1.2)
- [ ] **Images**: meaningful `alt`; decorative images use `alt=""` or `aria-hidden="true"` (1.1.1)
- [ ] **Dialogs**: closed dialogs are `hidden` / `inert`; open dialogs trap focus, close on Esc, and return focus (4.1.2, 2.4.3)
- [ ] **Motion**: respects `prefers-reduced-motion`; no autoplay longer than 5s without pause (2.2.2, 2.3.3)
- [ ] **Reflow**: no horizontal scroll at 320px wide (1.4.10)
- [ ] **Language**: `<html lang="en">` (3.1.1)

## Tools in this repo

- **Hook** `.claude/hooks/token-check.mjs`: runs automatically after every file edit. It flags hard-coded values and failing contrast pairs and reports them back to Claude to fix. You can also run it by hand: `node .claude/hooks/token-check.mjs <files…>`.
- **Skill** `design-review`: a full review of a page, component or PR against the tokens, states and accessibility checklists, with findings by severity.
- **Subagent** `a11y-reviewer`: a focused accessibility review of a pull request.
- **Skill** `after-merge`: the routine after Alesia merges a PR. Syncs main, updates any open PR built on the merged one, removes the merged local branch, and checks CASE_STUDY.md.
