# Design Audit: alesiagil.com

**Scope:** the three live pages: Home (`index.html`), Work (`work/index.html`), and the MatchX case study (`matchx/index.html`).
**Method:** read every style rule in the code, then opened each page in a browser at desktop (1440px) and phone (375px) width to measure what actually renders: real text colors after transparency, contrast ratios, tap-target sizes, and keyboard focus.
**Date:** 6 December 2026. The source site was only read, never changed.

---

## The 5 biggest problems (plain language)

1. **There is no single source of truth.** Each page carries its own copy of the styles (about 760 to 1,370 lines each). The copies have drifted: the content width is 1100px on Home, 960px on Work and 1200px on MatchX, and the nav, pop-up and footer styles differ on all three pages.
2. **The palette is 95 colors, not a palette.** About 10 base colors are stretched into 95 unique values, mostly by fading the same lavender (`#dde0ff`) to 16 different transparency levels. Three variable names hold the exact same color. This is the "not cohesive" feedback in numbers.
3. **The type has no scale.** There are 32 different font sizes (11px to 82px) and 6 weights. Many are one-offs (17, 23, 33, 37, 43, 49, 52, 58, 74, 82px). Headlines lean on Inter Black (900) and decorative Playfair italic, which reads as more "2019 portfolio" than "modern product designer".
4. **The brand pink fails contrast in both directions.** White text on the pink button is 3.64:1 and pink links on white are 3.64:1; both need 4.5:1. In total, 13 kinds of text fail WCAG AA, mostly faded "secondary" text that is too faint to read.
5. **Keyboard and screen-reader basics are missing.** Links and buttons have no designed focus style (only the browser's default blue ring). Closed pop-ups are only made invisible, so screen readers and the Tab key can still reach their hidden forms. There is no "skip to content" link, no `<main>` region, and the logo link has no name.

**Also: a live bug.** The MatchX hero background image is broken on alesiagil.com (it returns 404). The page looks in `matchx/Images/…` but the file is in `Images/…`. One-line fix in your site repo (add `../` in two places: `matchx/index.html` lines 10 and 207). I have not touched your site repo.

---

## 1. Color

### 1.1 The named colors (CSS variables)

Contrast is shown against the two main backgrounds. **Bold** = passes 4.5:1 for normal text.

| Variable | Value | On dark `#05071b` | On white | Notes |
|---|---|---|---|---|
| `--dark-bg` | `#05071b` | – | **19.95** | Main dark background |
| `--dark-bg-hero` | `#30071d` | 1.12 | **17.89** | Also used as `--text` on MatchX (one color, two jobs) |
| `--dark-navy` | `#1b2275` | 1.46 | **13.71** | |
| `--mid-navy` | `#101548` | 1.16 | **17.17** | Only on Work and MatchX |
| `--indigo-border` | `#1e2bc4` | 2.09 | **9.55** | Only on Work and MatchX |
| `--pink` | `#ff1493` | **5.48** | 3.64 ✗ | Fine as text on dark; **fails as a button fill with white text and as a link on white** |
| `--pink-muted` | `rgba(255,20,147,.15)` | – | – | |
| `--pink-pale` | `#ffc0e2` | **13.20** | 1.51 | Duplicated on MatchX as `--text-pink-pale` |
| `--yellow` | `#ffff00` | **18.58** | 1.07 | Pure "highlighter" yellow; unusable on light backgrounds |
| `--text-light` | `#dde0ff` | **15.37** | 1.30 | Same value is also called `--text-dim` and `--text-muted-dark` on Work |
| `--text-muted` | `#5a607a` | 3.22 | **6.20** | MatchX only |
| `--bg` / `--bg-alt` / `--bg-card` / `--bg-tint` | `#fff` / `#f9f7ff` / `#f5f7ff` / `#edeef8` | – | – | MatchX only: four near-identical light backgrounds |
| `--border` | `#e4e2f0` | – | – | MatchX only |

### 1.2 Everything else (hard-coded)

- **95 unique color values** across 3 pages (counting the 4 stops in the MatchX hero gradient: `rgba(78,13,46,.55)`, `rgba(48,8,60,.45)`, `rgba(10,14,68,.5)`, `rgba(10,14,68,.3)`). 25 uses of `#dde0ff`, 13 of yellow, 13 of `white`, and then a long tail.
- **16 transparency levels of the same lavender:** `rgba(221,224,255, …)` at .04, .06, .08, .10, .18, .22, .25, .28, .35, .45, .50, .55, .60, .70, .75 and 1. These are the "muted text" and "subtle border" colors. They were never decided once, so they were re-decided each time.
- **7 transparency levels of the dark background** (`rgba(5,7,27, .1 / .7 / .72 / .82 / .85 / .88)`) and **9 of white**, used for overlays.
- **The same color spelled two ways:** `rgba(221,224,255,0.25)` and `rgba(221, 224, 255, 0.25)` are counted as different values by any tool. `#FFC0E2` and `#ffc0e2` too.
- **Off-palette one-offs:** `#0d1030`, `#12153a`, `#1a0a18`, `#160010`, `#0b1120` (five more "almost black navies"), `#22c55e` (a green status dot), and `rgba(80,90,130, …)` (a grey-blue from outside the palette).
- **Hard-coded instead of the variable:** `#ff1493` is typed out directly in places that should use `var(--pink)` (e.g. the input focus rule on Home and MatchX).

### 1.3 Contrast failures (measured in the browser)

Measured on the rendered page, with transparency blended in. Normal text needs 4.5:1; large text (24px+, or 18.66px+ bold) needs 3:1.

| Ratio | Needs | Text | Where |
|---|---|---|---|
| 1.89 | 4.5 | Footer copyright `© 2026 Alesia Gil…` | Home, Work |
| 2.17 | 4.5 | "Or send a message" divider label | Contact pop-up (all pages) |
| 2.37 | 4.5 | Step labels in the software walkthrough ("Worklist") | MatchX |
| 2.65 | 4.5 | "Interactive prototype — click to explore" note | MatchX |
| 2.65 | 4.5 | Footer copyright | MatchX |
| 2.72 | 4.5 | "Have a password?" link | Request Access pop-up |
| 3.47 | 4.5 | "MatchX — Software Walkthrough" label | MatchX |
| **3.64** | 4.5 | **White text on the pink "Send / Send Request" button** | All pop-ups |
| **3.64** | 4.5 | **Pink link on white** ("MatchX FDA 510(k) Clearance…") | MatchX |
| 3.70 | 4.5 | Card eyebrow "Transplant Analytics" | Work |
| low | 4.5 | Form placeholder text ("Your name", "you@company.com") | All pop-ups (see `contact-modal.png`) |
| 1.16 / 1.32 | 3 | Giant background year numerals ("2022-24", "2018") | Home: fine **if** marked decorative (`aria-hidden`); they currently are not |

---

## 2. Typography

**Fonts:** Inter (300, 400, 500, 700, 900) + Playfair Display *italic*. The pages load different font files: Home and Work load Playfair italic 400 + 700; MatchX loads only 400, so any bold Playfair on MatchX is faked by the browser. Inter 600 is used 9 times but never loaded, so the browser substitutes it.

| Property | Unique values | Detail |
|---|---|---|
| Font size | **32 fixed sizes + 3 fluid formulas** | 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 22, 23, 24, 25, 26, 29, 33, 34, 36, 37, 41, 43, 48, 49, 52, 54, 56, 58, 72, 74, 80, 82px. 14 sizes are used only once. |
| Weight | 6 | 300 (15×), 400 (24×), 500 (13×), 600 (9×), 700 (55×), 900 (25×) |
| Line height | 17 | 0.95, 1, 1.0, 1.05, 1.1, 1.15, 1.2, 1.25, 1.3, 1.4, 1.45, 1.5, 1.6, 1.65, 1.7, 1.75, 1.8 |
| Letter spacing | 15 | from −0.04em to 0.14em. Uppercase labels alone use 0.04, 0.06, 0.08, 0.10, 0.12 and 0.14em |
| Body size | 2 competing rules | `body` uses `clamp(14px, …, 16px)` while `--fs-body` is `clamp(13px, …, 15px)`. Two "body sizes" exist at once. |
| `!important` | 4 | Nav button font size and weight forced with `!important`: a sign of styles fighting each other |

**Heading structure:** MatchX jumps from H1 straight to H3 ("Overview", "The Challenge"), and most section titles are H3 while two are H2. Screen-reader users navigate by headings, so the outline doesn't match what's on screen.

---

## 3. Spacing and layout

**Spacing values used (px) and how often:**
2×2 · 1×3 · 9×4 · 2×5 · 6×6 · 1×7 · 12×8 · 4×10 · 1×11 · 5×12 · 1×13 · 9×14 · 16×16 · 4×18 · 13×20 · **24×24** · 9×28 · 11×32 · 7×40 · **16×48** · 1×52 · 7×56 · 1×62 · 6×64 · 1×72 · 9×80 · 1×82 · 2×88 · 1×96 · 1×100 · 1×120 · 1×135 · 2×160 · 1×180

- **34 distinct spacing values.** Most land on a 4px grid, so a scale is already hiding in here (4, 8, 12, 16, 20, 24, 32, 40, 48, 56, 64, 80). The values that fall off any grid: 3, 5, 7, 11, 13, 18, 52, 62, 82, 135.
- **Page padding** (`--pad`): 135px on Home and Work, 120px on MatchX, plus a separate `--pad-sm: 48px` on MatchX only.
- **Content width** (`--max-w`): 1100 / 960 / 1200px. Then 13 more hand-picked text widths: 340, 380, 520, 560, 600, 620, 640, 680, 700, 720, 840, 860, 1440px.
- **Breakpoints:** 960 and 600px are shared. MatchX adds 700, 860, 1100 and a landscape-phone rule. There is no tablet-specific behavior.

---

## 4. Radius, shadow, motion

| | Unique values | Detail |
|---|---|---|
| **Radius** | 11 | 0, 2, 8, 10, 12, 16, 20, 24, 40px, 50% (circles), plus two one-sided variants. 10px and 12px are both used for "cards" (11× and 10×). |
| **Shadow** | 4 | Almost none. Two are really underlines (`inset 0 -1px 0`). Depth comes from color, not elevation, which is fine but undocumented. |
| **Motion** | 61 unique transitions | Durations: 0.08, 0.15, 0.18, 0.2, 0.25, 0.3, 0.35, 0.42, 0.6, 0.7, 0.75, 0.8, 0.9, 1.1s. **Six different "springy" curves** (`cubic-bezier(0.34, 1.1 / 1.2 / 1.3 / 1.4 / 1.56, 0.64, 1)`), each tuned by eye. |
| **Reduced motion** | Home only | `prefers-reduced-motion` is respected on Home but not on Work or MatchX, which have the most animation (scroll reveals, sliding panels). |

---

## 5. Repeated components

States checked: default · hover · focus · active · disabled · empty/error. ✓ = designed, ~ = browser default only, ✗ = missing.

| Component | Where | Default | Hover | Focus | Disabled | Empty / error | Issues |
|---|---|---|---|---|---|---|---|
| **Site nav** (logo, Work, Get in Touch, mobile menu) | All 3 | ✓ | ✓ | ~ | – | – | Copied 3×, and the copies have drifted (Home has extra logo rules the others don't). Switches from a pink to a yellow frame on scroll, so two accent colors compete in one component. Logo link has no accessible name. "Get in Touch" is a dead link (`href="#"`) on desktop and a button on mobile. |
| **Buttons / CTAs** (nav CTA, "Send →", "View Case Study →", "← Work") | All 3 | ✓ | ✓ | ~ | ✗ | – | Pink fill fails contrast. Submit buttons get disabled in code while sending, but there's no disabled style, so users can't tell. "← Work" back link is 21px tall on phones. |
| **Case study hero** (eyebrow, H1, pink bar, intro) | Home, Work, MatchX | ✓ | – | – | – | ✗ | Three different hero layouts. MatchX hero image is broken (404). H1 at 82px uses one-off sizes. |
| **Work card** (image, eyebrow, title, subtitle, description, CTA) | Work, MatchX ("more work") | ✓ | ✓ | ~ | – | ✗ | 3 separate links to the same page per card (3 Tab stops). Eyebrow 3.70:1. No "image failed to load" state. Locked-card variant has an 18px-tall "Request Access" link and dimmed text. |
| **Outcome block** (label, H3, body, bullet list, external link) | MatchX | ✓ | – | ~ | – | – | Pink link fails on white. Bullets are pink dots, fine as decoration. |
| **Image panels** (feature image, split image, before/after, software walkthrough device frame, GIFs) | MatchX | ✓ | – | ~ | – | ✗ | 5 different image wrappers with different radii (0, 12, 16, 20px). All 26 images have alt text, though some are just labels ("Worklist"). GIFs autoplay with no pause, which reduced-motion users can't stop. |
| **Section dot nav** (side progress dots) | MatchX | ✓ | ✓ | ~ | – | – | Labels only appear on mouse hover (no focus rule), so keyboard users Tab through 7 unlabeled dots. |
| **Pop-up / form** (Get in Touch, Request Access, password) | All 3 | ✓ | ✓ | inputs: border only | ✗ | ✗ | Closed pop-ups stay in the accessibility tree and Tab order. Inputs remove the focus outline and show only a pink border. No inline error messages. Placeholder text too faint. |
| **Footer** | All 3 | ✓ | ✓ | ~ | – | – | Copyright 1.89:1. Footer links 21px tall on phones. |

**Screenshots** are in [`audit/screenshots/`](audit/screenshots/): `nav-desktop`, `nav-mobile`, `focus-tab-work-link`, `focus-tab-cta`, `home-hero-desktop/mobile`, `matchx-hero-desktop/mobile`, `work-card-desktop/mobile`, `outcomes-desktop/mobile`, `image-panel-feature/split/showcase`, `contact-modal`, `footer-desktop`.

---

## 6. Accessibility summary (WCAG 2.2 AA)

| Check | Result |
|---|---|
| 1.4.3 Text contrast | ✗ 13 text styles fail (section 1.3) |
| 1.4.11 Non-text contrast | ✗ Form input borders measure 1.27:1 (need 3:1); dot-nav circle outlines are a faded grey on white |
| 2.4.7 Focus visible | ~ Browser default ring only, no designed focus style (see `focus-tab-cta.png`) |
| 2.4.1 Skip link | ✗ None |
| 1.3.1 Landmarks and headings | ✗ No `<main>`; MatchX headings skip from H1 to H3 |
| 4.1.2 Names | ✗ Logo link has no name; the copy-email button's name is only the email text |
| 2.5.8 Target size (24px) | ✗ Footer links (21px), back link (21px), locked-card link (18px) |
| 2.3.3 / 2.2.2 Motion | ✗ No reduced-motion support on Work and MatchX; autoplaying GIFs can't be paused |
| Dialogs | ✗ Hidden pop-ups are reachable by Tab and screen readers |
| Reflow at 375px | ✓ No sideways scrolling on any page |
| Image alt text | ✓ All present |
| `lang` attribute | ✓ `en` |

---

## 7. Cleanup recommendations for the source site (for you to do)

I didn't change anything in `~/alesiagil`. Suggested cleanups:

1. **Fix the MatchX hero image path** (live bug, see the top of this audit).
2. **Delete `home.html`.** No page links to it, and it's an older copy of `index.html` with different spacing and type. Leaving it means it can be found by search engines and confuses any future audit.
3. **Check whether `20200828/` is still needed.** It isn't referenced by any live page.

---

## What this means for the design system

The audit points straight at the token work in Phase 4:

- **Color:** collapse 95 values into about 12 named roles (background, surface, text, text-muted, border, accent, focus…). Replace the 16 lavender transparency levels with 2 or 3 solid "muted" steps that pass contrast. Find a pink that passes 4.5:1 for buttons and links.
- **Type:** one scale of about 8 steps instead of 32 sizes, 3 weights instead of 6, and one body size.
- **Spacing:** formalize the 4px grid that's already there (4 → 160).
- **Radius:** 3 values (small, medium, full). **Motion:** 3 durations and 2 curves, always wrapped in reduced-motion.
- **Components:** every interactive piece gets a designed focus ring and a disabled state, and pop-ups get truly hidden when closed.
