# Case Study Log: A design system built entirely in Claude Code

A running log written for hiring managers. One entry per phase: what Alesia asked for, what Claude proposed, what she changed and why, what broke, and how we fixed it.

---

## Phase 1: Audit

**What I asked for.** An inventory of every color, font, size, spacing value and repeated component on my portfolio site, with inconsistencies flagged. The site was off-limits for editing, and confidential client work was excluded entirely.

**What Claude proposed.** Before starting, Claude asked four questions: which pages to cover, whether to read code only or also measure in a browser, whether case-study images could be reused, and what tooling to use for automated checks. It recommended measuring in the browser as well as reading the code, because contrast depends on how transparent colors blend on screen. You can't read that from the code alone.

**What I changed and why.**
- *Scope:* I narrowed it to the three live pages. An old, unlinked copy of my home page would only add noise. I also asked whether old files should be deleted. Claude kept to the read-only rule and put that in a "cleanup for you to do" list instead of touching my site.
- *Tooling:* I asked why Claude recommended a plain script over installing libraries. The answer: both catch the same problems, but the plain script is about 100 readable lines with nothing to install. That's easier to trust and to show in an interview. I agreed.

**What broke, and how we fixed it.**
1. *Screenshots had the nav stamped on top of them.* The site's nav stays pinned to the top while you scroll, so it landed on top of every crop taken further down the page. The fix was to make the virtual browser window as tall as the whole page so nothing has to scroll.
2. *That fix made some sections come out blank.* Those sections fade in when you scroll to them, and with nothing scrolling they never appeared. Final approach: scroll each block to the middle of a normal-size window, wait for the fade, then crop.
3. *The first contrast numbers were wrong.* The scan caught animations halfway through, so the same label measured three different grays. Re-scanning after the animations finished gave stable numbers.
4. *Claude got a finding wrong.* It first reported that the nav was pink on one page and yellow on another. Checking the code showed it's the same nav changing color when you scroll. Claude corrected that before I saw the draft, and dropped one other claim it hadn't actually tested.

**What we found that I didn't expect.** The MatchX hero image is broken on the live site (a missing `../` in the file path). I also learned that my brand pink fails contrast both as a button fill and as a link color.

**Result.** [`AUDIT.md`](AUDIT.md): 95 colors, 32 font sizes, 34 spacing values, 61 transitions, 13 contrast failures, and 9 components scored on every state.

---

## Phase 2: Repo setup and the Claude Code environment

**What I asked for.** A public GitHub repo, plus the tools that make the system enforce itself: a rules file (`CLAUDE.md`), an automatic check after every edit (hook), a reusable review procedure (skill), an accessibility specialist (subagent), and a PR template. Every change goes through a pull request that I approve and merge.

**What Claude proposed.**
- **`CLAUDE.md`** turns my design rules into instructions every session follows: role-based token names (`--color-accent`, not `--color-pink`), no hard-coded values, no faded text, the states checklist and the WCAG 2.2 AA checklist.
- **The hook** is a ~250-line script with nothing to install. After every edit it flags hard-coded colors, sizes, weights and timings, and any text/background pair below 4.5:1. The message goes straight back to Claude, so problems get fixed in the same step instead of being found later in review.
- **The design-review skill** rates findings Blocker / Major / Minor, in plain language, and posts the review on the PR.
- **The a11y-reviewer subagent** is deliberately read-only, so the reviewer can't quietly "fix" what it's reviewing.

**Proof it works.** In a live test, Claude wrote a button with my current pink. The hook fired on its own and reported the same 3.64:1 contrast failure the audit had found on my real site.

**What broke, and how we fixed it.**
1. *The review caught Claude's own mistake.* The first version of the rules named the confidential clients, written as "never use X". In a public repo, that would have published exactly what it was meant to protect. The design-review confidentiality gate flagged it as a Blocker on the very first PR. Fix: the names now live in a local file that git ignores, the public rules refer to that file, and the hook now checks every edit against the list. It reports the file and line but never repeats the name.
2. *Cleaning up history needed my call.* Removing the names from the current files left them in the first commit. Claude tried to rewrite that commit, and Claude Code's safety layer blocked the step as destructive. Instead of working around it, Claude added a normal fix commit and asked me how to handle the history. **My call:** squash-merge the PR, so the main branch never contains the old commit. The names only stay in a closed PR's history, under a "do not use" rule, which is an acceptable trade-off against deleting and recreating the repo two days before the interview.
3. *A spot-check corrected the audit.* The review re-verifies three audit claims independently. One came back different: the color count was 95, not 91. The first scan read one line at a time and missed four gradient colors written across several lines. The audit now says 95.
4. *Small setup snags.* Git had no identity on this Mac, so Claude set my name with GitHub's private "noreply" email rather than my real address, keeping it out of public history. The screenshots were 20 MB, so they were scaled down to 11 MB.

---

## Phase 3: Visual directions

**What I asked for.** Two or three complete visual directions (type pairing, palette, spacing scale), each with Claude's rationale, shown side by side in the browser. Claude was not to pick one for me.

**What Claude proposed (round 1).** Three directions built on the same real MatchX content (hero, outcome block, work card), each answering the design feedback ("type isn't modern", "palette isn't cohesive") in a different way:
- **A, Clinical Precision:** light, Geist, one raspberry accent.
- **B, Night Editorial:** my current dark identity, grown up. It used a serif headline face, pink lifted to a softer tone, and yellow dropped.
- **C, Warm Systems:** plum and paper, with a teal accent.

Every color pair passed WCAG AA, with the ratios printed on the page.

**What I changed and why.**
- *A is too plain* for my taste and style.
- *B is closest*, and that matters: the company I'm interviewing with has already seen my portfolio, so a drastic change days before would be odd. But I didn't love that the yellow was gone and the pink made duller. It felt like an over-correction.
- *C's teal competes* with my case studies, most of which use a different blue.
- *A constraint Claude hadn't accounted for:* my case studies are on light backgrounds on purpose, because long-form reading is easier there. That stays, even with a dark brand.

**The insight that unlocked round 2.** The pink was never the problem; the text on it was. My original `#ff1493` passes as text on navy (5.3:1), and navy text on a pink button passes too (5.3:1). Only white text on pink failed (3.64:1). Pink and yellow felt like they were competing because both did everything. Round 2 gives each one job:
- **Pink means "you can click this".**
- **Yellow means "look at this":** numbers, emphasis and the focus ring.

On light reading pages, links deepen to `#c2006b` so they pass on white, and yellow becomes a highlighter behind dark text.

**Round 2** ([`directions/round-2.html`](directions/round-2.html)): every variant has a dark brand palette and a light reading palette, and the page adds a "case study body" row on a light surface.
- **B1:** B with the original pink and yellow restored, in a serif.
- **B2:** the same colors in Geist, the sleekest, most "modern" read. B1 vs B2 is a type-only decision.
- **C2:** Warm Systems with pink and honey instead of teal.

**What broke, and how we fixed it.**
1. *A focus ring hidden at 400% zoom (round 1).* The direction switcher was pinned to the top. At 400% zoom it wrapped into a tall block that covered whatever you had just tabbed to. The design-review skill missed this; the a11y-reviewer subagent caught it. This is why the setup has two reviewers: a generalist and a specialist. The fix: the bar only pins where it fits in one short row. The design-review skill now repeats the keyboard walk at 400% zoom.
2. *Sideways scrolling at 320px, on both pages.* Round 2's checks ran at 320px wide, the width the skill gained after round 1. They found that a long word in the type-scale rows ("Histocompatibility") pushed the page 25px wider than the screen. Round 1 had the same bug, and nobody had caught it before. Both pages are fixed.
3. *The color rule broke on its own page.* Design-review noticed that decorative spacing bars and quote rules were pink, which contradicts "pink means clickable". They now use neutral colors.

**Round 2 feedback.**
- The choice is between B2 and C2.
- Body text still reads too big, and too much is bold. I want smaller, thinner body styles for a more elevated look.
- I love C2, but I'm unsure it reads as modern.
- C2's plum background competes with the screenshots instead of showing them in their best light.

**Claude's take.** Modernity comes mostly from type and restraint, not from palette. What made C2 feel older were the heavy weights, the large body text and the soft rounded cards with shadows, and all of those can be fixed. The plum was 76% saturated, which tinted every screenshot placed on it.

**Round 3** ([`directions/round-3.html`](directions/round-3.html)): all three columns share a quieter type system.
- **Type:** body 16px (was 17–18), 20px intros, labels and buttons at 500 (were 600), headlines at 500–600 (were 600–700).
- **C3:** C2 with a warm charcoal `#1c1719` (18% saturation), a near-neutral reading surface, 8px corners and no shadows.
- **C3 + Geist:** a hybrid with C3's colors and B2's type, so type and color can be judged separately.

The a11y-reviewer flagged that thin 300-weight intros on dark backgrounds look fainter than their contrast ratio suggests. So the light weight is now used only on light reading surfaces.

**Round 3 feedback.** I liked B2, especially the yellow highlighter, and C3 + Geist, and couldn't decide. I asked which was more modern and less cliché, knowing I don't fit the "sleek modern portfolio" mold.

**Claude's take.** B2 was closer to the cliché: a dark ground, a grotesk with tight tracking and a neon accent is the current formula, even if the navy and pink are mine. The warm charcoal is less common. What's actually distinctive is the yellow highlighter: it reads like marking up a lab report, which fits clinical, data-heavy work. Claude recommended combining them and noted that not fitting the mold is an advantage, because hiring managers remember the portfolio that looks like a person.

**Round 4** ([`directions/round-4.html`](directions/round-4.html)) put B2 against **C4**: C3 + Geist with B2's electric yellow for emphasis, focus and the highlighter. One detail came out of the contrast check: my original pink `#ff1493` measures 4.4:1 as link text on charcoal cards, just under the 4.5 minimum. So C4's action pink is `#ff3d9a`, one notch lighter, and the deeper `#c2006b` is still used for links on light pages.

**My choice: C4.**
- **Brand surfaces:** warm charcoal.
- **Type:** Geist.
- **Pink:** only on things you can click.
- **Yellow:** for emphasis, focus and the highlighter.
- **Reading:** case studies stay light.

It keeps the pink-and-yellow DNA the interviewers have already seen, on a ground that looks less like everyone else's, and it fixes what the audit found: contrast failures, type sprawl, and colors doing too many jobs.

**How many rounds it took.** Four rounds in one day, each one a full side-by-side page with every color pair checked, reviewed by both reviewers and committed to the same PR. Every round answered specific feedback, and none started from scratch. That pace is the argument for designing in code: changing "body text 16px, labels 500" means editing one token in three columns, not redrawing frames.

## Phase 4a: Tokens

**What I asked for.** Turn C4 into the real system, and look at interactions and motion next, because I think they're key to a modern, AI-driven portfolio.

**What Claude proposed.** Tokens first, then a motion study, then components. Motion values are tokens too, so a motion study with nothing underneath it would just be hard-coded numbers.

**What changed.**
- **One source file:** [`tokens/tokens.json`](tokens/tokens.json). Raw colors live in a `palette` that is never output to CSS. Components only see role names like `--color-link` or `--color-emphasis`, so a palette change never touches a component.
- **Two modes:** every color role has a dark value (brand surfaces) and a light value (reading surfaces). A light case-study section can sit inside a dark page by adding `.theme-light`.
- **A build script:** [`scripts/build-tokens.mjs`](scripts/build-tokens.mjs), plain Node with no packages. It writes `dist/tokens.css` and checks 36 contrast pairs (18 pairs in each mode). If any pair fails, it refuses to write the file.
- **Phase 3 lessons, now rules in the tokens:**
  - The focus ring offset is a required token, because yellow on pink is only 3.06:1.
  - The light weight is documented as 20px and up, light surfaces only.
  - `#ff3d9a` is recorded with the reason `#ff1493` was rejected.
- **A reference page:** [`tokens/index.html`](tokens/index.html). It reads the live CSS and recomputes every contrast ratio in the browser, so it can't drift from the source.

**What broke, and how we fixed it.**
1. *The hook only checked one mode.* It read `dist/tokens.css` into a single list, so the light values overwrote the dark ones and every contrast check ran in light mode only. A planted test proved it: dark text on a dark divider measured 1.41:1 in dark mode, and the old hook couldn't see it. It now checks each mode separately, and hands the token file itself over to the build script, so the contrast rules live in one place.
2. *Replaying the Phase 3 mistake.* As a test, putting `#ff1493` back made the hook fail with the same 4.39:1 that ruled it out in Phase 3. Now the system remembers that decision, not just the people who made it.


## Phase 4a+: Brand and logo study

**What I asked for.**
1. Is a gradient in the hero overkill? My landing page isn't bad, but I'm not sure it's current or top-notch.
2. Add a logo and branding study, and include the logo in the motion study.
3. I also shared an About page I admire. It's tighter and more compact than the timeline on my landing page, which never convinced me, and it has personal touches like "here's where I fell in love with this".

**Claude's take on the gradient.** The gradient on its own isn't the problem; the combination is. The plum-to-navy wash, the tinted photo and the heavy type all compete with each other, and the multi-hue wash reads as about 2019–2022. Claude recommended four changes, and I said yes to all of them:
- one soft "ambient light" in warm charcoal instead of two colors
- fine grain
- my photo in natural color
- the glow slowly following the cursor, in the motion study

**What changed.** [`directions/brand.html`](directions/brand.html), a study page with:
- **Three logo directions:**
  - **A, Evolve.** My current A+G mark redrawn with two colors instead of six tones.
  - **B, Wordmark.** My name with the yellow highlighter behind "Gil", so the logo and the case studies share one gesture.
  - **C, Lockup.** The mark in one color beside my name.

  Each is shown on dark and light, and at 32px and 16px favicon sizes.
- **The brand around the logo:** color proportions, type, the highlighter, and voice (shorter sentences plus one human line per section).
- **My landing hero, rebuilt** with the four changes. Toggles compare the logos, and ambient light against flat.
- **Where the logo has to work:** a browser tab and a link-preview card.

**What broke, and how we fixed it.**
1. *The hook caught a contrast failure before it shipped.* The "ag" favicon tile used the emphasis token. In light mode that token is charcoal, so the tile would have been charcoal on charcoal (1:1). The tile now uses the highlighter yellow in both modes.
2. *The logos rendered at the wrong size.* Each copy of the logo lacked its own size information, so the browser fell back to a default 2:1 box. Option C's lockup stretched apart, and option A's favicons were wrong. Each copy now carries the logo's proportions.
3. *The preview nav didn't fit at 320px.* "Get in touch" was cut off. The nav now wraps.

### Round 2 of the brand study, plus an information architecture study

**My feedback.**
- I still like my own logo and see room for motion in it.
- Option B works in the header, but it isn't special.
- The "ag" yellow box works best as the favicon. Could the A alone (triangle and circle) do that job for my own mark?
- I could see the grain but not the ambient light.
- I shared a color portrait to use.
- I asked for an information architecture study. My landing page doubles as my About page, which is unusual, and I'm not sure it's right.

**What Claude owned.** Claude's notes on Option B said it read as "not tech startup", which implied my mark did. That was a weak argument against a mark with history, so the notes were rewritten. The case for B was practical: one version works at every size, and it shares the highlighter gesture. My A-only idea removes B's main advantage, A's 16px problem.

**What changed.**
- **The A alone,** a short form for favicons and small sizes, in three treatments: on a yellow tile, on a dark tile, and with no tile.
- **The ambient light** is now plum, taken from the pink neon behind me in the portrait, so it reads as light from the photo. The first glow was a charcoal one step lighter than the background, too close to see on most screens.
- **My portrait** is in the hero, cropped to 4:5.
- **A new page,** [`directions/ia.html`](directions/ia.html), maps the current site and compares three structures:
  1. keep it
  2. work first, with an About page
  3. one long page

  It ends with Claude's recommendation, and a note that the structure doesn't need to change before Wednesday.

**What broke, and how we fixed it.**
1. *The A tiles rendered empty.* A centered grid gave the logo no width to fill. The tiles are now simple blocks.
2. *The portrait ignored its crop.* The image's height attribute overrode the 4:5 ratio, so the full tall photo showed and pushed the text below the fold. The CSS now sets the height to auto.

### Round 3: the mark itself

**My feedback.**
- The redrawn mark wasn't right. The outline around the G's half-circle was thicker than the one around the A's circle, and it sat outside the shape, cutting the half-circle off from the G's slot.
- What is the half-circle for anyway? Join it to the slot as one pink pill.
- Replace the black outlines with plain gaps.
- Is white the right ink?
- Should the favicon be yellow if the logo is pink?
- Is the stronger light back to the dated look?

**What changed, and why the outline happened.** The "gaps" were strokes painted in the background color. They only look like gaps on that exact color, so on the glow they showed as dark rings, and their widths varied. They're now real cut-outs (SVG masks), all 4 units wide, so the background shows through.

The G is now a rounded square with one pink pill. The page also adds:
- an ink comparison: cream, muted, all pink, and the mark on the glow
- a pink favicon tile next to the yellow one
- a soft glow, at half the plum, as the hero's default. The plum version and Flat stay as toggles.

### Round 4: inks side by side, and the real IA problem

**My feedback.**
- I asked to see the three inks: cream, muted and all pink.
- I like the cursor-following light. Its spread may need to be tighter to notice, but that can wait for the motion study.
- My real concern with work on the home page: I have one open case study. The password-protected ones aren't ready to show, and the "play" area I planned has nothing in it yet. The landing page was meant to make up for that, and it isn't working.

**What changed.**
- **Brand study:**
  - an ink table showing each ink large on dark, on the glow, on a light page, at nav size and at favicon sizes
  - an ink toggle in the hero preview
- **IA study:** a new Option 4, "Fewer, stronger". Home features two case studies wide instead of a grid:
  - MatchX
  - this design system, built in code with AI
  - no Work page
  - no Play page until it holds two or three things
  - the story on About

  Claude's recommendation moved from Option 2 to Option 4. The issue was never where the About content lives; it was a page compensating for thin work. Depth reads as curation, and locked cards read as gaps.

**Decided (2026-12-07): Option A, my own mark, in cream and pink.** The A alone is the short form for favicons and small sizes. The favicon is the pink tile: it matches the logo, and the yellow tile nearly disappears on light tab bars (1.02:1).

**Decided: what Play and the second case study are.**
- **Play** starts as a small toy made from the logo, with a score but no rules: "precise, but playful, and satisfying". My idea:
  - **The circle** becomes a ball on a string that you punch as many times in a row as you can.
  - **The pill** might slide out of the G and stretch into a snake.
- **The second case study** is this repo: how I went from a vibe-coded site to a structured one, with rules, skills and checkpoints. It's also where I put into words, for the first time, how I work with Claude Code as a designer.

**Decided (2026-12-07): Option A, my own mark, in cream and pink.** The A alone is the short form for favicons and small sizes. The favicon color, pink or yellow tile, is still open.

## Phase 4b: Motion study

**What I asked for.** Motion that feels precise, playful and satisfying. The logo in motion. The hero light following the cursor, with a tighter spread so it's noticeable.

**What changed.** [`directions/motion.html`](directions/motion.html):
- **Four motion rules:**
  - fast in, soft landing
  - one thing at a time
  - play is earned
  - focus never animates
- **Timing and curves:** the existing tokens raced side by side, plus a proposed "playful" overshoot curve.
- **The logo in motion:**
  - Assemble, on the first visit.
  - Pop, on every load.
  - Swing: the circle on a string, a teaser for the Play toy.
  - Peek: the pill slides out of the G on hover or focus.

  Because the gaps are real cut-outs, the empty holes show while the pink parts move into place.
- **The highlighter drawn in:** sweep, word by word, or no motion.
- **Small interactions:** button, disabled button, link and work card.
- **A work card growing into its case study,** using the browser's view transitions, with focus moved to the new heading.
- **The plum light following the pointer,** with a delay. It has tight and wide spreads, and stays still on touch screens.

**How reduced motion works.** One switch, `--m`, multiplies every duration and delay. It's 1 normally and 0 when someone's device asks for reduced motion, so every change still happens, instantly. A checkbox on the page lets me preview that view.

### Round 2: my feedback on the first motion pass

**What I said.**
- The highlighter wasn't playing at all.
- Both pink shapes should move, but differently. The pill should come in stretched out, stick to the G like glue, and bounce into shape from the right. I wanted to see each of the three circle motions with that pill, to judge which pair works best.
- I didn't like the A and G being cut out before the pink arrived. They should start whole and solid, and the pink should cut into them as it comes in.
- The logo plays on every load. Should hover do something too?
- Button hover: use the circle-and-highlighter idea. A light pink or cream circle sits under the pointer, exactly where the pointer is.
- Borders that brighten on hover should turn pink, not cream.
- The light follows the pointer, tight. Is that for the whole site?
- I like the playful curve, maybe slower.

**What broke, and the fix.**
- **The highlighter.** Replay took the mark away *with* its transition and then added it straight back. The mark started to un-draw and reversed before it ever drew, so nothing seemed to happen. Word by word also left the browser's default yellow `<mark>` behind every word, so it showed up fully drawn. Now the reset happens with transitions off, the default `<mark>` style is cleared, and the sweep takes 600ms so it reads as a pen stroke. I checked by measuring the mark's fill over time: 0% → 49% → 79% → 100%.

**What changed.**
- **Each logo builds its own masks.** The holes inside those masks share their classes with the pink parts, so one animation moves the pink part and its hole together. The ink starts whole, and the pink cuts into it as it arrives.
- **The pill (in all three versions):** it comes in from the right stretched to 1.5× and thinned, its left end lands on the G and stays, and it snaps back past its shape and settles.
- **Three circles to compare:**
  - **Drop:** falls through the A.
  - **Pop:** grows from its own spot.
  - **Swing:** let go from the side, on a string tied to the A's tip.
- **Hover is a small echo, not a full replay.** A replay would make the logo vanish on every hover. Instead, the circle bobs and the pill stretches and snaps back.
- **The button circle:** a soft circle placed exactly under the pointer, in light pink or cream to compare. It only appears with a real pointer; touch and keyboard get the plain color change.
- **Hover borders are pink** on cards, chips and buttons, because pink already means "you can click this".
- **The light:** decided as following the pointer, tight, in the hero only. Behind reading text it would compete with the words, and on the light case-study pages it would look like a stain.
- **Playful at 600ms** added to the race, next to the 400ms version.

**Still open:** which circle; light pink or cream; playful at 400 or 600ms; highlighter style.

### Round 3: decisions

**Decided.**
- **Logo:** Swing + stretch, on every page load, with the small echo on hover. The swinging circle carries on into Play as the punching toy.
- **Highlighter:** Sweep.
- **Playful curve:** 400ms. I had asked for slower, but after racing the two I kept 400ms.

**Changed.**
- **The button circle has a crisp edge.** I preferred a solid edge to a soft glow, so the radius is now 24px.
- **Circle color: three to compare.**
  - The first light pink was too faint: only 1.27:1 against the button.
  - Cream would read as a hole on light pages.
  - So I added a lighter pink at 1.84:1 against the button. Text on it is 9.9:1.
  - Yellow is there to compare, but flagged: it breaks the rule that pink means click and yellow means emphasis, and it's the focus-ring color.

**Still open:** the circle color.

### Round 4: button color, and an idea for links

**Decided.** The button's pointer circle is the lighter pink (`#ffa8cc`) with a crisp edge. I loved the yellow ("very retro"), but it would have broken the color rule and been confused with the focus ring.

**My idea.** What if links got a pink highlighter mark on hover, instead of just turning a lighter pink? Added to the study next to the current link. The mark draws in over 200ms. The text turns dark on the pink (5.4:1), and the underline stays. It's shown on a dark page and on a light case-study page.

**Still open:** link hover, current or pink highlighter.

### Round 5: the focus ring

**What I said.** I saw the yellow focus ring for the first time. It felt thick. Should it be thinner? Should it be pink, so one color works on dark and light? I love the yellow, though.

**What changed.** `--focus-ring-width` went from 3px to 2px in `tokens.json`. That's the minimum our accessibility checklist allows, so it can't go thinner. Every page that uses the token picked it up automatically: that's what tokens are for.

**Why it stays yellow, not pink.**
- The ring already changes per mode. It's yellow on dark (16.5:1) and near-black on light (16.1:1), so it already works on both.
- Pink on the light paper is exactly 3.00:1, right on the line.
- More importantly, pink already means "this is a link". A pink ring would make "you are here" look like "click here".

### Round 6: links, and the tokens move in

**Decided.** Links in running text get the pink highlighter on hover.

**What changed.** The values I chose moved from the study page into `tokens.json`:
- **Motion:** `--motion-easing-playful`, `--motion-duration-draw`, `--motion-duration-logo`, `--motion-duration-swing`, `--motion-stagger`, `--motion-scale-press`.
- **Color:** `--color-accent-soft`, a new pink 200, and `--color-glow`, which is dark mode only.
- **Size:** `--size-pointer-glow`.

The study page now uses the real tokens, so it shows the system as it will ship. A new contrast pair checks dark text on the soft pink: 9.9:1.

**What broke.** After the rebuild, the button circle disappeared in the browser. The local server had served an old, cached `tokens.css` that didn't have the new size token yet, so the circle's style didn't work. A hard reload fixed it. It's worth knowing: a missing token fails silently in CSS.

### Reviews

- **design-review:** ready to merge, with 4 Minor notes for the component phase.
- **a11y-reviewer:** passes AA, with 2 Major issues:
  1. **The work card never actually hid** when the case study opened. Its own `display: grid` overrode the `hidden` attribute, so keyboard users could still reach a leftover button, and the "card grows into the page" transition was probably being cancelled. It's a classic CSS trap. My earlier browser check had only confirmed where focus went, not that the card disappeared.
  2. **The timing race hid its visible labels from screen readers.**

  Both are fixed, along with three of the Minors: the link's text and its pink now change in step, an unused rule is gone, and the reduced-motion switch shows "on" when the device already asks for less motion. The other two Minors are notes for the real nav and card components.

## Phase 5a: Components, the nav

**What I asked for.** Start the components with the nav and logo.

**What changed.** [`components/nav/`](components/nav/):
- **Contents:** the logo as the link home, plus Work, About and a "Get in touch" pill. That's the nav from the IA decision.
- **The logo:** it plays the decided motion on every page load (the circle swings in, the pill stretches and snaps into the G). Hover or keyboard focus plays the small echo.
- **On phones:** the A alone stands in for the full mark, so all three items fit at 375px without a menu button. At 320px they wrap onto two rows.
- **Always dark:** the nav sets its own dark mode, even above a light page, so its yellow focus ring always lands on charcoal.
- **Sticking to the top:** only from 768px wide and 600px tall. At 400% zoom it scrolls away, so it can never cover what you've tabbed to.
- **The current page** keeps a cream underline and `aria-current="page"`, so it's never marked by color alone.
- **The demo page** lists every state, has a replay button and a reduced-motion preview, and shows the nav at 375 and 768 inside an example page.

**A problem solved on the way.** The logo needed two animations on the same parts: the load, and the hover echo. Putting both on one element meant every hover would restart the load. So each pink part sits inside two wrappers, one for each animation, and so do the holes in the masks.

**Checked in the browser:**
- Tab order: skip link → logo → Work → About → Get in touch.
- The 2px yellow ring with its offset.
- The echo plays on focus without restarting the load.
- No horizontal scroll at 320, 375, 768 and 1440.
- Not sticky at 320 × 256 (400% zoom), sticky at 768 and up.
- No animations under reduced motion.

**Reviews.**
- **design-review:** ready to merge, with 4 Minor notes.
- **a11y-reviewer:** passes AA, with 0 Major and 5 Minor issues.

**What I fixed:**
- The skip link now carries the nav's dark mode, so its ring can't vanish on a future light page.
- The demo page's checkbox and table now get the designed focus ring.
- Both demo pages have a footer.
- Hovering a nav link only changes its color, so it can't be mistaken for the current-page underline.
- In Windows High Contrast mode, the logo follows the user's theme colors.

The frames' extra Tab stops are explained in their caption. Real screen-reader announcements are still to be tested by hand.

## Phase 5b: Components, button and link

**What I asked for.** On the nav, "Get in touch" was a pill with no pointer circle, and "Back to the top" had no pink highlighter. I asked why, and asked Claude to build it the way it's supposed to be built, and to explain.

**Why it happened.** The pointer circle and the link highlighter were only decided in the motion study, which is a sketchpad. No shared component had them yet. When Claude built the nav, it gave "Get in touch" its own one-off pill instead of waiting for a button component. That was the mistake: a design system works because each thing is defined once and reused. A copy drifts, and this one had already drifted, in shape and in hover.

**The fix, in order:**
1. **Button** ([`components/button/`](components/button/)):
   - **Primary:** pink fill, dark text, 4px corners. A crisp lighter-pink circle sits exactly under the pointer.
   - **Secondary:** an outline with a pink border on hover.
   - **Compact:** for the nav, still 44px tall.
   - **Disabled:** grey, with no reaction.
   - **The circle is switched on by a small script,** only for a real mouse or trackpad. Without it, on touch or by keyboard, hover is a plain color shift. That way the effect is an extra, not something the button depends on.
2. **Link** ([`components/link/`](components/link/)): every link in running text is underlined, and gets the pink highlighter mark on hover, in both modes. A wrapped link gets the mark on every line.
3. **Then the nav** uses them instead of its own copy, in a separate update.

**Reviews.**
- **design-review:** ready to merge.
- **a11y-reviewer:** passes AA, with 1 Major issue. A button-styled link placed inside running text would have taken the link style, because the link rule was more specific: pink text on a pink button, about 1:1. Nothing used that combination yet, but the nav was about to.

**Fixes:**
- **The Major issue:** the link style now skips anything with `.btn`. The button demo has a "button inside text" example, so the case stays tested.
- **The link's text color** changes a beat after the mark starts, so it's never dark text on the dark page.
- **Disabled buttons** show as greyed out in High Contrast mode.
- **One rule for "can't use this":**
  - `disabled` when it's unavailable.
  - `aria-disabled` when it's busy, so keyboard focus isn't lost.
  - A link that goes nowhere becomes plain text.
- **Demo page structure:** cleaner headings and landmarks, and a small component nav that marks the current page.

The circle still follows the pointer under reduced motion. The reviewer judged that acceptable, because it moves only with your own hand.

**The nav, updated.** "Get in touch" is now `<a class="btn btn--compact">`, the shared primary button, and the nav's own pill styles are deleted. Text on example pages sits in `.prose`, so links like "Back to the top" get the pink highlighter. It still fits in one row at 375px and wraps at 320px. Merge order: button and link (#10) first, then the nav (#9).

## Phase 5c: Components, the work card

**What I asked for.** Start the work card next.

**What Claude built** ([`components/work-card/`](components/work-card/)): a wide feature card, following the decisions from earlier studies, so there was nothing new to choose:
- **Wide, not a grid tile.** IA Option 4 puts two features on Home, MatchX and this repo. They stack on phones and tablets, and sit image beside text from 1024px. The second one can flip sides (`work-card--reverse`), so the pair doesn't read as a repeat.
- **One link per card.** The live card had three links to the same page, so three Tab stops (from the audit). Now the title is the only link, stretched over the whole card: one click target, one Tab stop, one ring around the whole card.
- **Hover from the motion study.** The border turns pink, the image eases in by 3% over 400ms (a new token, `--motion-scale-lift`), and "Read the case study" gets the same pink highlighter as text links.
- **Missing content.** The image is decorative, so while it loads or if it fails, a calm glow panel shows and nothing is lost. A project that can't be opened yet is a "Coming soon" card with no link at all, not a locked card.

**Checked in the browser.** Hover, keyboard focus in both modes, and the failed-image state. No sideways scroll at 375 or 768.

**What broke.** On a touch screen, tapping a card left it stuck in its hover look. Hover effects now apply only on devices that really hover.

**Kept honest.** The MatchX proof line uses only facts from the live case study: FDA cleared, with a summative usability study behind the submission.

**Reviews.**
- **design-review:** ready to merge, with 3 Minor notes.
- **a11y-reviewer:** passes AA, with 3 Minor notes.

**Fixes:**
- **Voice control.** The card shows "Read the case study", but the link was named only "MatchX", so saying "click Read the case study" did nothing. The link now carries those words as hidden text: "MatchX, read the case study".
- **Keyboard users get the pink mark too.** Before, the "this opens" cue on "Read the case study" showed only on mouse hover.
- **Left as a trade-off:** the stretched link covers the card's text, so it can't be selected and copied. Lifting the text above the link would fix that, but clicks on the text would no longer open the case study. That's my call to make, not a rule.

## Process: the after-merge skill

**What happened.** Twice, I merged a pull request and GitHub refused with "merge conflicts", even though nothing really clashed. Both times a PR had been built on top of another one, and the first had just been squash-merged. Squashing turns a branch's commits into one new commit, so git no longer recognized the old ones. The fix was the same one-step update every time. Once, my terminal and Claude's ran the same "sync main" at the same moment and tripped over each other.

**What I asked.** Was this an opportunity for a skill?

**What Claude built** ([`.claude/skills/after-merge/`](.claude/skills/after-merge/SKILL.md)): the routine after every merge, written down once:
1. Confirm the PR is merged.
2. Stop if there's unsaved work.
3. Sync main.
4. Update every open PR against the new main, so a false conflict never reaches me.
5. Remove the merged local branch, only when nothing unpushed would be lost.
6. Check that CASE_STUDY.md has the phase's entry.

It never merges, never force pushes and never discards work.

**First run.** On the work card merge (#11): main matched GitHub, there were no open PRs to update, the local branch was removed, and the case study entry was in place.

**Why it matters.** The first three guardrails check the *work*. This one checks the *process*. It's the kind of rule a team writes down after the second time something trips them up.

## Phase 5c, follow-up: work card text you can select

**What I asked for.** The whole card was one link, so I couldn't select and copy its text, and I found that annoying. I asked for the more conventional approach.

**What Claude proposed.** The "redundant click" pattern from Heydon Pickering's *Inclusive Components* (the "Cards" chapter):
- **The title stays the only real link,** so keyboard and screen-reader users still get one stop with a clear name.
- **A small script** passes a click anywhere else on the card to that link, unless you were selecting text. Cmd-click and middle-click open a new tab, as on a normal link.
- **Without the script,** the title link still works.

**What changed.**
- The invisible layer that covered the card is gone, so the text is normal text again.
- [`work-card.js`](components/work-card/work-card.js) adds the card click.
- Keyboard focus still rings the whole card. Browsers too old for that ring the title instead.

**Checked in the browser.**
- A click on the image opened the case study.
- Dragging across the summary selected the text and opened nothing.
- Tab still lands once per card, with the ring around all of it.

**Reviews.**
- **design-review:** ready to merge.
- **a11y-reviewer:** passes AA, with 2 Major problems that my own browser test had missed, because I only tested dragging.

**Fixes:**
1. **Double-clicking a word opened the case study** instead of selecting it. The first click of a double-click looks like a normal click. Now a single click on text waits a quarter of a second to see whether a second click follows. Clicks on the image or empty space still open at once.
2. **Without the script, the card still looked clickable everywhere,** but only the title worked. The whole-card hover and press looks now show only once the script is running. Without it, the title underlines on hover, like a plain link.
3. **Smaller fixes:**
   - Shift- and Alt-clicks are left to the title, like a real link.
   - Clicks on any of the card's own controls are skipped.
   - Middle-click no longer also starts auto-scroll on Windows.
   - The title underlines on keyboard focus, so the cue stays next to the link when the card is taller than the screen.
   - The demo intro is corrected.

**What broke while fixing it.** Widening "skip the card's own controls" first matched the page's `<main>` (it has a `tabindex`, for the skip link), so no click opened anything. The check now only looks inside the card. Re-tested:
- double-click selects
- a single click on text opens
- a click on the image opens

## Phase 5d: Components, the hero

**What I asked for.** Build the hero next, with the portrait I'd already shared.

**What Claude built** ([`components/hero/`](components/hero/)): the decisions from the brand and motion studies, made into one component:
- **Always on the dark brand surface,** like the nav.
- **One plum light,** taken from the pink neon in my portrait. It drifts after the pointer, slowly, with the tight spread I picked, and settles back top right. It's in the hero only.
- **Fine film grain,** so the dark isn't flat.
- **My portrait** in natural color, cropped to 4:5.
- **Two new tokens:** `--size-glow-spread` (32%) and `--effect-grain-opacity` (0.07), plus a new "Effect" row in CLAUDE.md's naming table.
- **On touch, without the script, and under reduced motion,** the light stays still.
- **If the photo fails,** a soft plum panel holds its space, and the description stays readable on it.

**Checked in the browser.**
- The light followed the pointer.
- Text over the light still passes: 11.9:1, and 6.8:1 for the muted line.
- No sideways scroll at 375 or 768.
- Text first and portrait below on phones; side by side from 768px.

**What broke.** The first look was grey all over. The browser had kept an old copy of the tokens file, which didn't have the new grain token yet, so the grain drew at full strength. A fresh reload fixed it. It's the same cache trap as the button circle in Phase 5b.

**Reviews.**
- **design-review:** ready to merge, with 3 Minor notes.
- **a11y-reviewer:** passes AA, with 3 Minor notes. Contrast holds even at the light's brightest point with the grain on top: the lowest is 5.5:1, for the muted line.

**Fixes:**
- **A safety net for the grain:** if the tokens file is ever missing or stale, there's no grain, instead of a grey hero.
- **The photo frame holds the 4:5 shape itself,** so if the photo fails, the panel keeps its size in every browser, not just Chrome.
- **A labeling note** for Home and About: point the hero's label at the `h1`, or leave it unlabeled.
- **The demo's second hero** reads "Alesia Gil (photo missing)", so the two headings can be told apart.
- **The light moves at the same calm pace** on 60Hz and 120Hz screens. Before, it settled twice as fast on fast screens.

### The portrait: dated or current?

**My question.** Before merging, I asked whether the photo in the hero felt dated or current.

**Claude's read.** The photo was fine. The treatment was dated: a rounded-corner card in its own column, the "personal site template" look. Claude suggested letting the photo bleed off the edge, a small "signature" photo, or no photo at all.

**What I pushed back on.**
- The bleed was exactly what my current site does. When I asked to see it anyway, in natural color, the first two crops cut off my face, until the photo was fitted to the hero's height.
- The tight light didn't work on phones: either go bigger or skip it.
- I leaned toward no photo, and asked myself whether that was a lack of confidence after a hard week.
- A big logo in place of the photo would have taken over the Play idea, which I want to keep as its own thing. A big, playable logo above my name would also pull focus from the work, which is the point of a lead designer's portfolio.

**What I decided.**
- **The bleed, in natural color,** and a shorter hero.
- **The nav blends into the hero:** no bar at the top, logo above my name, and "See the work" / "More about me" right under the text. The bar comes back as soon as you scroll.
- **The logo stays small,** like the nav's, so the photo and the animated logo don't compete.

**How Claude built it.**
- The bleed became the hero's real layout. The comparison was removed.
- **New:** `site-nav--over-hero` and `nav.js`. The script measures the nav, so the hero runs up behind it, and brings the bar back on scroll.
- **The photo starts below the nav** and fades in from the top and the left, so its bright lights never sit behind the nav links.
- **A Home preview** ([`components/hero/example.html`](components/hero/example.html)) puts the nav, hero and work cards together.

**What broke.**
1. **The see-through nav's first rule would have stopped it sticking** on desktop. It set a position that overrode the sticky rule. It's now scoped to small screens, where the bar doesn't stick anyway.
2. **The photo had hard edges** under the nav and on the left. Fades were added on both.
3. **At tablet width, the text ran into the photo's faded edge,** so the text column is narrower there.

**Reviews of the new hero.**
- **a11y-reviewer:** 1 Blocker, 1 Major and 6 Minor.
  - **The Blocker:** the plum light follows the pointer, so it can sit right behind "More about me". Pink on full plum is 4.2:1, under the 4.5:1 minimum. The contrast checker couldn't see it, because it only compares flat colors, not a light that moves. *Fix:* the links in the hero are cream with an underline (11.9:1), and keep the pink mark on hover.
  - **The Major:** the photo's width was tied to the hero's height, so enlarged text would make the hero taller and slide the photo under the copy. *Fix:* the photo takes a fixed share of the width (40%, or 32% on wide screens, which also brings back head-and-shoulders instead of a close-up). Checked with the text column ending at 384px and the photo starting at 461px, even in a much taller hero.
  - **The Minors, all fixed:**
    - The bar's fade now switches off under reduced motion.
    - The space kept clear under the sticky nav uses its measured height.
    - The see-through bar only switches on after the whole script has worked.
    - `main` keeps its focus ring visible after "Skip to content".
    - A failed photo drops its fade, so its description stays readable.
    - The demo note moved inside the footer.

### The logo takes the Home hero; the photo moves to About

**What Alesia asked:** after seeing the bleed on the Home preview, she made four calls:
- Save the portrait bleed for the About page.
- Put the big logo above her name on Home, "not right side, so there's plenty of room to play."
- Should the hero keep its own shortcut links, or leave them to the nav?
- Clean up three inconsistencies:
  - The pink highlighter was showing up on text buttons.
  - The outline button had a different hover from everything else.
  - "Back to the top" was underlined and had no arrow.

**What I proposed, and she agreed to:**
- **Two versions of one hero.** Home gets the big logo. About (`hero--portrait`) keeps the photo bleed. Everything else is shared: the light, the grain and the layout under the nav.
- **No shortcut links in the hero.** The see-through nav already does what she pictured, with the links on the hero at the top and in the bar once you scroll. A second set would mean two copies of every link. Dropping them also removed the pink-on-plum contrast problem from the last review.
- **One small logo or one big one, never both.** On Home, the nav logo steps aside while the big one is on screen and comes back with the bar. It keeps its space, so the links don't jump.
- **Two hover behaviors, not three.** Buttons get the circle under the pointer. Text links get the highlighter mark.
  - The outline button now has its own circle color: deep pink on dark (11:1 with cream text) and pale pink on light (14:1).
  - "Back to the top" is now a standalone link: no underline, an arrow, and the same padded, rounded mark as "Read the case study →". Links inside sentences keep their underline, which WCAG 1.4.1 needs.

**What changed:**
- New tokens:
  - `--color-accent-subtle`, the outline button's circle color, which adds two contrast checks
  - `--size-logo-hero`, the big logo's width, from 10 to 20rem
- `hero.css`:
  - the `hero__logo`, which plays the nav's logo motion in full; pointer over it gives the echo
  - `hero--portrait`
- `nav.css`: `site-nav--logo-in-hero`.
- `link.css`: `link--standalone`.
- `button.css`: one circle rule for every button.

**What broke:** the hero demo page didn't load `nav.css`, which holds the logo motion, so the logo would have sat still. The page now loads `nav.css` before `hero.css`. A shared logo component is worth pulling out when the Play prototype starts.

### Second thoughts: the spotlight, the logo, and one hover for every text link

**What Alesia said:**
- She wasn't sure about having the moving spotlight and the big logo together.
- She asked whether the big logo is childish.
- "It's gotta be the play": the load motion alone doesn't justify the logo's size and placement.
- The small nav logo should only appear once the big one has scrolled away completely.
- Work and About are text links, but they didn't get the highlighter.

**What changed now:**
- **The small nav logo** appears only after the big logo has fully scrolled out from under the nav. `nav.js` checks this and adds `.is-logo-out`.
- **Nav links get the pink mark** on hover, drawn behind the word, with the text turning dark on it. The mark is drawn on a `::before` that is only as tall as the words, so the link itself stays 44px tall.

| Control | Hover | Meaning |
|---|---|---|
| Buttons (primary, outline, Get in touch) | Circle under the pointer | An action |
| Every text link: in sentences, on its own line, in the nav | Pink highlighter mark | Somewhere to go |
| Work card | Pink border, image eases in, the mark on its call to action | The whole card is one link |
| Logo (nav, and the big one on Home) | Echo | The brand; Play builds on it |

**Still open:** whether the big logo stays, and if it does, the Play toy in its place. See the next entry once decided.

### Nav links: the pointer circle, not the highlighter

**What Alesia asked** (while reviewing the game): Work and About shouldn't get the highlighter. They should show the spotlight circle, even though they have no border or box.

**What changed:** the nav links now get the buttons' pointer circle (the deep pink of the outline buttons' circle, 48px), following the pointer, with no box around it. The word stays cream on it, a pair the token build already checks (4.5:1 or better). It shows only with a real mouse or trackpad, the same as the buttons. On touch, without the script, or in High Contrast, hover underlines the word instead. The reasoning: the nav is for getting around, like the buttons, not for reading, like the links in running text, so it takes the buttons' hover. Text links keep the highlighter mark.

**The a11y review of this change found no blockers.** Two Minor fixes:
- The circle isn't clipped, so on a narrow nav it could cover part of the next link's focus ring. The link you point at now sits below its neighbours, so their words and rings always stay on top.
- Hovering the current page's link no longer hides its "you are here" underline.

## Phase 5e: Play, the logo becomes a game

**What Alesia asked:**
- Yes to a restrained Play with a still light, with one change: it has to be a real game with the mouse and on touch, where you actually hit the ball, not a click that triggers an animation.
- It needs signifiers. When you hover, it should show you can play, ideally without a "Play" button: you just start.
- When play starts, everything else should dull or move out of the way.
- The pill should turn white, so nobody thinks it's playable too and gets disappointed.
- Is the logo too flat? Does it need lifting?
- The interview is on the 16th, not the 9th, so build the whole thing. A still, huge logo doesn't work for her: it stays only if it's interactive.

**What I proposed and built** (`components/play/`):
- **A real pendulum, not an animation.** The ball hangs from the A's tip. Gravity, a little air drag and your hit decide where it goes. Its natural rhythm is the existing `--motion-duration-swing` token, so the game and the old load animation share one beat. A hit is worked out from how fast, and in which direction, your pointer moves through the ball. Brushing past doesn't count, and the harder you hit, the higher it swings. It never goes over the top, so it stays inside the hero.
- **The rules:** every hit before the ball settles counts. One quiet mono line under the logo shows "3 in a row · best 8", and your best is kept in your browser.
- **The signifiers, with no button:**
  - when the pointer comes near, the pill fades to cream
  - the ball gets shading and its string, so it reads as something hanging
  - it sways a little, and "Hit the ball" appears under it
  - phones have no hover, so there it's always in that ready state, with "Tap the ball"
- **While you play, the page steps back:** the nav links and hero text turn the solid muted color. Whatever you point at or Tab to comes back at once. Esc, scrolling away, or the end of a streak brings the whole page back.
- **"Too flat?":** I answered with light, not shadows, since the system is flat. At rest the mark stays a flat logo. Once it's in play, the ball is shaded (new `--color-accent-shade`) and the hero's plum light travels with it, so the ball seems to carry the light. That also settled the earlier conflict between the spotlight and the logo: on Home the pointer only drives the game, and the light follows the ball, not the pointer.
- **The logo no longer plays in on load.** It's already in place, and nothing moves until you reach for it.
- **Keyboard and screen readers:** one real button covers the logo ("Play: hit the ball").
  - Space or Enter hits the ball the way it's swinging, the arrows hit it left or right, and Esc stops.
  - Focus shows the yellow ring and a key hint.
  - A screen reader hears one line when a streak ends, not a sound on every hit.
- **Reduced motion:** no swinging. Each hit steps the ball out to one side, and it steps back home.

**What broke:**
- The first tuning was too lively: an ordinary swipe sent the ball looping over the A, up under the nav. I gave the ball some weight, so it takes about half the speed of the hit, and capped its speed just short of a loop.
- On Home, the light used to follow the pointer. It would have fought the game, so `hero.js` now leaves the light to Play on any hero that has the game.
- **The a11y review found two blockers:**
  - My first version of "steps back" faded the text to 30% opacity. That dropped it to 1.8–2.5:1 and broke our own "no transparency for text" rule. It now turns the solid muted color instead. That's still a visible step back, and it keeps 4.5:1 or better. The opacity token is gone.
  - The keyboard hint was too long for a phone and got cut off, so it's now "Space: hit · Esc: stop".
- **Smaller fixes from the same review:**
  - Any click on the logo now hits the ball, which helps voice control and switch access.
  - Pinch-zoom works on the logo.
  - Esc stops play from anywhere on the page.
  - The hidden key help is only read as the button's description.
  - The screen reader hears "New best."

### Not a pendulum: a boxing reflex ball

**What Alesia said:** "It's cute, but not quite what I'm looking for. Please research the boxbollen game. It's a boxing game, not a pendulum."

**What the research showed:** Boxbollen is a ball tied to a headband by an elastic cord. You punch it away, the cord snaps it straight back at your face, and you punch it again. Its app counts the punches you land in a row. The game is timing and rhythm, not aiming a swing. I had built the wrong game.

**What changed:**
- **The A is the head, and the ball is tied to its tip.** A punch sends the ball into the screen: it shrinks and rises toward the tip on a short cord. Then the elastic brings it back, growing as it comes at you. That answered "too flat?" better than shading did: the depth is the game itself.
- **The cord is a spring,** so the trip out and back follows a sine. The first trip takes half of `--motion-duration-swing`, and each punch in a row makes the next one 3.5% quicker, down to 480ms, like the real rhythm.
- **Timing:**
  - Punch as it comes back (from 72% of the trip until it reaches your face) and it counts.
  - Right as it gets home is the sweet spot, and you get a bigger ring.
  - Too early is a whiff: nothing happens, and your fist needs 320ms to come back, so mashing doesn't work.
  - Too late, it bops you: it's big in your face, the logo jolts, the streak ends, and the ball settles back into the A.
- **Input:** a swipe through the ball, a click or a tap, or Space and Enter. The arrows are gone, since there's no direction to aim.
- **Reduced motion:** the same timing game, in steps. A punch steps the ball far, and it steps back near you when it's time.
- **Kept from the first version:** the signifiers (on arrival, the ball now bobs once on the cord instead of swaying), the cream pill, the page stepping back to the muted color, the light that travels with the ball, the score line, and every accessibility fix.
- **Reviews of the punch game:** the a11y re-review passed AA. I fixed what it raised:
  - Space and Enter now punch on key down. Space used to land only on release, a real handicap in a reflex game.
  - Holding a key doesn't repeat punches.
  - A whiff says "Too early".
  - A pointer only punches once you've come to the logo, so a pointer passing on its way to the nav can't start a game.
  - Reduced motion has no squash.
  - The help text says it's a visual timing game.
  - The docs cite 2.2.1's essential exception.

### Seen from above: flat, a stretchy cord, and the hero becomes the court

**What Alesia said:**
- The game should be front and center. On the left, the logo felt like an afterthought, with no room to play.
- If the logo is flat, everything should be flat. The ball's gradient felt dated, and the 3D flight felt off.
- She pictured the ball bouncing off in the direction of the punch, with a stronger, more visible cord that stretches and ricochets. "Imagine watching this game from the top, not the front."
- The cord should be tied to the bottom of the triangle. Hovering the logo should show a "Tap to play" button. Pressing it should drop the ball on its cord with a soft bounce, and the first punch starts the game.

**What changed:**
- **The hero becomes the court.** "Tap to play" (the shared primary button over the mark, shown on hover or focus, and always on touch) hides the hero's text and slides the logo to the middle. The ball then drops out of the A on its cord. The score and a Done button sit at the top. Done, Esc or scrolling away puts everything back and returns focus to the button. This answers "front and center" without moving the page around at rest.
- **Flat, top-down physics.** There's no gravity, because it's seen from above. The cord is a cream line, 3 logo units thick, tied to the middle of the A's base.
  - It only pulls once it's stretched past its length, and it thins as it stretches.
  - The ball ricochets off the edges of the court and off the G.
  - Hitting the A, the head, is a miss: the logo jolts and the streak ends. If the ball comes to a stop, the streak ends too, and the ball settles back where it hangs.
- **Punches:** a swipe through the ball (as hard as the swipe), a click or tap (away from where you touched it), or the keys.
  - Space and Enter punch the ball away from the A.
  - The arrows punch it in that direction.
- **Removed:** the gradient, the `--color-accent-shade` token, the 3D flight, and the hint line under the logo. The button is the signifier now.
- **Reduced motion:** the same game in steps. The ball steps out, then steps back near the A, and you punch it then.
- **The a11y review of this version found one blocker:** the yellow focus ring on "Tap to play" sat on the cream mark at 1.07:1. It now has a dark band behind it, built from the focus tokens.
- **Also fixed:**
  - Starting while scrolled brings the court to the top first, so nothing sits under the sticky nav.
  - Pinch-zoomed in, panning wins on the court, so Done stays reachable.
  - Browser zoom or a resize re-centers the game instead of ending it.
  - Starting from the keyboard shows "Space: punch · Esc: stop" in the bar.
  - The `h1` stays readable by screen readers while it's out of sight.
  - The final score is announced after focus moves.
  - A click after Space is no longer swallowed.
  - Esc hides "Tap to play" again.
- **Left for Alesia:** whether "Tap to play" shows only on hover with a mouse (her design) or always, as both reviews suggest.

### Getting there: a real cord, a range you can play in, the triangle alone

**What Alesia asked:** "It's getting there, I think. What's your take?" Her list:
- The cord should feel completely natural, like a real elastic string.
- "Tap to play" should be the logo fading a bit with the words in the center, with no button box.
- Right now the ball goes anywhere. It needs a range of movement so the game is doable; the pendulum's range worked for her.
- The ball should always stay a circle, with no squash on bounces.
- In the game, the triangle alone should take the stage.
- Should the counter be more exciting, or is understated better?
- Hovering the ball shouldn't move it; only a click or tap should hit it. Unless swiping on desktop is worth keeping because it's more like boxing.
- Done should probably sit at the bottom center.

**What I proposed:** agreed with every point. On the two questions: the counter should be more exciting, but in the brand's voice (a scoreboard, not confetti), and the swipe should go, because on a screen it moved the ball whenever the pointer passed by, which read as a bug rather than as boxing.

**What changed:**
- **A real cord.** It's now simulated as a chain of 14 short links. When it's slack it curves and wobbles, when the ball flies it trails behind, and when it's stretched it pulls straight and thins (from 3 to about 2 logo units).
- **A range you can play in.** The ball swings at most 75° either side of straight down, and the cord stretches to at most twice its length. Past the edge of the range the ball bounces back in, so it always returns within reach.
- **Tuned to be doable.** Measured in the browser: a punch used to come back into the A in about 0.6 seconds. With a softer cord and a lighter punch it now takes about 1.1 seconds.
- **"Tap to play":** a see-through button the size of the logo. On hover or focus, the logo fades to 30% (a new token, `--effect-play-fade-opacity`) and the words appear in the middle in the display font. The logo is a picture, so it can fade; the words stay solid cream. On touch screens the words always show. The dark band behind the focus ring is gone, because the ring now sits around the logo on the dark hero.
- **The triangle alone.** In the game the G and the pill fade out, and the A moves to the middle and grows to fit the ball's whole range. The hero fills the screen while you play.
- **A scoreboard.** A big number in the display font that pops up on every punch, with a small mono label under it ("in a row · best 6"). Beat your best and the number turns pink and says "new best". After a miss it keeps the number and says "missed · best 9".
- **Click or tap only.** Where you hit the ball decides where it goes. Hovering does nothing.
- **Done** sits at the bottom center.
- **No squash.** The ball is always a perfect circle; the pink ring and the A's jolt carry the impact.
- **Found while testing:**
  - The A first landed on top of the scoreboard's label, because the board was measured before it had any words. It's now measured after.
  - The reduced-motion demo hero had never marked its name to step aside, so the name stayed on the court. Fixed.
- **The a11y review of this version found no blockers.** It found one Major: on short screens (a phone on its side, or 400% zoom) the court grew taller than the screen. Done ended up below the fold, tabbing to it scrolled and ended the game, and focus landed out of sight. Now the court is exactly one screen tall, the scoreboard and Done shrink on short screens, and if scrolling ends the game, "Tap to play" scrolls back into view with focus. Measured at 740×360 and 320×256: Done is on screen, and focus stays visible.
- **Also fixed from both reviews:**
  - Pressing "Tap to play" no longer turns the words pink over the faded logo (about 2:1). They shrink slightly instead.
  - Moving the mouse off the logo no longer hides the words while the keyboard focus is on it.
  - The logo never fades in Windows High Contrast.
  - The demo's reduced-motion copy no longer fades the name.
- **Known limit:** at 400% zoom the nav takes almost half the screen, so the ball is small there. Space still punches without aiming.

### A heavier ball, the score on the head

**What Alesia asked:**
- The "Tap to play" hover look stayed on after scrolling or moving away. It should only show on hover.
- A tighter range on desktop.
- A heavier ball: at rest it should hang lower, with the cord fully stretched, so it has more room to travel down and gives players more time. "Right now it's too close to the triangle."
- Where you hit the ball should matter: center sends it down and strong, the left side sends it right, and the right side sends it left.
- Questions: Should the score go inside the triangle? Should a new best turn yellow instead of the clickable pink? Should the ball be bigger? Should the logo animate when the game ends by scrolling away?

**What I proposed and changed:**
- **The sticky hover had two causes.** My last fix kept the words up while "Tap to play" had focus, but after Done the focus comes from a mouse click too. Also, the hover look from the click that started the game was never cleared. Now only real keyboard focus (`:focus-visible`) or the pointer keeps it, it's cleared when the game starts and when the page scrolls, and after the game it's re-checked.
- **Weight.** The ball now has weight. At rest it hangs 50% further from the A, with the cord already stretched straight. A punch dead center drops it further (measured: 168px on a 1440 screen) and it springs back in about 1.3 seconds, up from 1.1. With weight added, the air drag had to come down so a strong punch still makes it back up to the A; otherwise nothing could ever be missed.
- **Aim by where you hit.** Dead center goes straight down at full power. Toward an edge, it goes to the opposite side, up to 35% softer. A hard edge hit swings wide and safely away from the A, so the choice is risk against reward.
- **Range.** 50° either side with a mouse, 45° on a phone. Narrower on the phone because phones are narrow: a tighter swing lets the whole court grow, so **the ball got bigger without changing the logo's proportions** (65px on a 375 phone; about 135px on a 1440 screen). That answers the question about the ball's size.
- **The score inside the A.** Yes: the A is the head, the score goes on it, and the room below goes to the ball. It's page text placed over the A, not text drawn into the logo, so it keeps the type tokens' sizes on every screen (text drawn into the logo would have been 8px on a phone). It's dark type on the cream A, with short words ("tap it", "best 6", "missed", "new best") so they fit.
- **A new best isn't a color.** No to yellow: in this system yellow means keyboard focus, so a yellow A would look focused, and yellow on cream is almost invisible. The pink is gone too. The words say "new best" and the number jumps higher.
- **Scrolling away:** no animation. The game is leaving the screen anyway, so everything snaps back at once. Done and Esc still glide.
- **The nav links** are next, as their own change on the hero PR, where they were set.
- **The a11y review of this version found one blocker:** on short screens the A shrinks to fit, but the score doesn't, so at 400% zoom and on a phone on its side the dark text spilled onto the dark hero, where it was unreadable. Now, when the A is narrower than 110px, the score moves beside it, in cream on the hero. Checked at 740×360 and 320×256; a phone held upright keeps it inside the A.
- **Also fixed:**
  - The new-best jump is smaller, so a two-digit number stays inside the A.
  - The keyboard hint says "space · esc" wherever it fits.
  - "Too early" (reduced motion) is announced to screen readers.
  - The ball can always be hit across at least 44px, however small the court gets.

### Harder, livelier, quieter

**What Alesia asked:** with the heavier ball and longer cord, the narrower range made the game too easy (her best was 41), so go back to the wider range. She also asked for:
- some punches to be stronger, so the ball bounces back faster
- a missed punch to end the game, not only hitting the A
- the ball and cord to keep moving after a punch, not freeze in place
- a resting ball that hangs fully, on a straight cord
- a smaller, quieter "Tap to play"

**What changed:**
- **Range:** 75° either side again. The court's sides are now walls the ball bounces off, so a phone doesn't need to shrink everything to fit the widest swing (the ball stays 67px on a 375 phone).
- **Counter-punches.** These follow the real Boxbollen: punch the ball while it's coming back at you, and its speed adds to your punch, up to 80% harder, with a bigger ring. Measured: a first punch drops it 168px and it's back in 0.9s; a counter sends it 198px and it's back in 0.55s. Timing raises your power and the difficulty together.
- **A whiff ends the streak.** A click or tap that misses the ball during a streak says "missed".
- **A living hang.** Between punches the physics keeps running. The ball swings and bobs to a stop on its cord, with a faint sway at rest, timed off the swing's own beat so it never builds up.
- **The bent cord was a bug.** The cord's simulation stopped a moment after the ball dropped in, which froze the cord mid-wiggle. It now runs the whole game. Measured at rest: the cord is within 1 logo unit of a straight line.
- **"Tap to play":** a small mono label, "▸ Tap to play", in the work card's meta style, with a play triangle that echoes the A. It's cream on the faded logo; see the review notes below for the measured contrast.
- **The a11y review of this version found no blockers, and two Major issues,** both about the new "a whiff loses" rule:
  - A slow press that missed ended the streak, and then its release was treated as a voice-control click and punched the ball. Now a click that follows any pointer press is never a second punch; only a click with no press before it (voice control, switch access) punches.
  - Zooming and panning counted as misses. Now a miss is judged when the finger lifts, and only for a real swing. A press that turns into a pan, a second finger (a pinch), a right-click or a pen's side button, or any press while zoomed in, never ends a streak.
- **Also fixed:**
  - The reviewer measured "Tap to play" pixel by pixel: 6:1 on average, but 4.65:1 at the worst pixel, over the light and the grain. That passes, with little room. The logo now fades to 25% instead of 30% for more headroom (not re-measured pixel by pixel), and the token's description says to measure before raising it.
  - Under reduced motion, the animation loop stops while the ball waits.
  - The demo's notes now say how misses are judged, and that the swing and sway are motion-on only.

### "Tap the logo to play," and the score stays on the head

**What Alesia asked:** put "Tap to play" under the logo, very minimal, and make it say "Tap the logo to play". Keep the counter number inside the triangle on phones and smaller sizes. If the words don't fit, they can sit above the triangle, centered.

**What changed:**
- **The line moved under the logo** and is always there (later, on touch screens only; see below). It's a small mono line, in muted cream, lined up with the logo's left edge like the text below it. Hover or focus turns it full cream. The whole logo is still the button, and the visible line is its name, so voice control users can say what they see.
- **Contrast under the logo is simple to prove:** the line sits on the plain dark hero, a pair the token build already checks (8.8:1 muted, 15.5:1 cream). No pixel-by-pixel measuring needed, unlike words on a faded picture.
- **The score on a small A:** the number always stays inside the A. When the number and its words don't both fit, the words move above the A's tip, centered, in cream. The decision is made once per layout, using a two-digit score and the longest words, so the board never jumps mid-game. On a very small A (a phone on its side) the number also shrinks, only as far as it must, down to half size.
- **"Beside the A" is gone.** The old fallback put the board to the A's right on short screens. Alesia's rule replaces it everywhere.
- **Measured:**
  - 375×812: the words sit over the tip and "88" fits inside at full size.
  - 812×375: the words fit inside the court, and "88" is at 50%.
  - 768×1024 and up: unchanged, with both lines inside the A.
  - No sideways scroll at any size.

**Then Alesia corrected it:** the line under the logo was meant for phones only. On desktop, the hover state stays: less busy, and more of a hidden find. So there are now two looks:
- **With a mouse, from 768px:** hidden at rest. Hover or focus fades the logo to 25%, and "Tap the logo to play" shows in its middle. The fade token (`--effect-play-fade-opacity`) now notes that it applies to desktop only.
- **On touch screens, and on narrow windows:** the always-there line under the logo. Under 768 the logo is too narrow to hold the longer words inside it (the words are 201px; the logo can be 160px).

**What broke:** the first version made the A room for the words with a second sizing pass. It measured the words line while it was still empty (0px tall), so the words ran into the nav area on a phone on its side. Now the line's height is measured while it holds the sample words, and both layouts are worked out before the A moves.

**Reviews (design-review and a11y-reviewer):** no blockers. The a11y reviewer measured the desktop hover at 5.4:1 at the worst pixel, even with the longer words. It found 2 Major and 4 Minor issues:
- **Major, fixed: at 400% zoom the number spilled off the A.** The A was so small that even a half-size "88" ran off its edges onto the dark, where dark text on dark disappears. Now, when half size isn't enough, the whole score moves above the tip, in cream. The sizing repeats until the room it makes settles, and the A's tip never goes above the court's top. This also applies to a phone on its side.
- **Major, Alesia's call: the words are hidden at rest on desktop.** The project rule says hover must never be the only way to see something. This passes WCAG AA: keyboard focus shows the words, and they're still the button's name. But a mouse user who never goes near the logo won't know it's a game. Alesia chose hidden-at-rest on purpose, so it stays, and the demo page now says it's deliberate instead of claiming "nothing depends on hover".
- **Minor, fixed: High Contrast.** There the logo doesn't fade, so the centered words could vanish into it in Firefox. High Contrast now always uses the line under the logo.
- **Minor, fixed: larger text.** The line under the logo was positioned outside the logo's box, with only 1.6px to spare before the name. Now the logo makes room for it, sized in the line's own font. Larger text gets more room, and the focus ring and tap area include the line.
- **Minor, fixed: the demo pages scrolled sideways by 13px at 320px.** The component nav now wraps.


## Phase 6a: Password-protected case studies

**What Alesia asked:** add a third case study. A company had asked for the password to her protected work. She weighed two NDA projects, one with stronger visuals and one better organized, and picked the second. Then she decided to show both, password-protected, as two smaller thumbnails side by side under the two main case studies on Home. "Use the images and let's just password protect. It is what it is."

**What Claude flagged first:** this repo is public. A password screen on a public site hides nothing: every image and line of text in the repo can be downloaded directly, whatever the page shows. So Claude offered two options: real encryption, or a cosmetic screen. Alesia chose real encryption. She also chose for the public thumbnails to show only a description, not even the project name.

**What was built:**
- **`scripts/protect.mjs`**, plain Node with no packages, like the token build. The readable page lives in `private/`, which git ignores, so it never leaves her Mac. The script encrypts the protected part of the page, images included, and writes a locked copy that's safe to commit:
  - PBKDF2-SHA256 with 600,000 rounds turns the password into a key, and AES-256-GCM encrypts the page
  - the password is typed hidden in her own terminal, so it never passes through Claude, the chat or the repo
  - the script checks its own output and refuses to write if any protected word is still readable
  - it also refuses to run if `private/` isn't ignored by git
- **The Protected component** (`components/protected/`): a heading, one line on why, a password field and Unlock. The browser's own Web Crypto unlocks the page, and nothing is sent anywhere. The states:
  - a wrong password gets a clear message, a thicker border and the field marked invalid, with no red
  - "Unlocking…" for the second the key takes
  - once unlocked, focus moves to the case study's heading
  - the password stays in the tab, so the second case study opens without asking again
- **A rule in CLAUDE.md:** protected work lives only in `private/` and reaches the repo encrypted. Public parts, commit messages and PR text never name the project or client.

**Honest limits:** anyone can download the locked file and try passwords offline. The 600,000 rounds slow each guess down, but only a long passphrase makes guessing hopeless, so the script asks for at least 12 characters.

**Reviews (design-review and a11y-reviewer):** no blockers. The a11y reviewer found 2 Major and 5 Minor issues, and all are fixed:
- **Major: a saved password pulled focus.** After unlocking once, every later visit unlocked quietly and pulled keyboard focus to the heading, skipping the skip link and the nav. Now only a real submit moves focus. A quiet unlock just shows the content, and the demo never saves the password, so the form is always there to try.
- **Major: errors might not be read aloud.** The message line was hidden while empty, which some screen readers (VoiceOver in Safari) treat as nothing to announce. It's now always there, just empty.
- **Minor, all fixed:**
  - focus returns to the field after a wrong password in every browser
  - the "!" before an error is visual only
  - "Unlocking…" is said once, not twice
  - the demo can open on its own page
  - a Show password button, because a long passphrase typed blind is easy to get wrong

## Phase 6b: The MatchX case study, rebuilt on the system

**What Alesia asked:** build MatchX first. The site is being rebuilt and republished, so what already exists comes first, then the new pages: MatchX, then the protected case study, then the repo.

**What was built:**
- **A shared case-study component** (`components/case-study/`), used by every case study:
  - a dark head for the title, the facts and the product
  - a light body for the story, so long reading and dark product screenshots both read at their best
  - numbered sections in mono, stats, before and after, insight cards, question-and-answer steps beside their images, feature clips, quotes
- **`matchx/index.html`**, at the same address as on the live site. The text comes from the live page, tightened, with the facts from her deck: FDA 510(k) BK241067, 99% acceptance, EU IVDR validation in progress, and training cut from days to hours. The three "aha" moments are rewritten as the three assumptions testing overturned.
- **The software walkthrough is real tabs**, with arrow keys, Home and End. Without the script, every screen shows.

**What changed on the way:**
- **The 8 feature GIFs (16MB) are now short videos (6MB)** with poster frames. The GIFs looped forever with no way to stop them, which fails WCAG 2.2.2 and ignores reduced motion. Each clip now plays only while on screen, has a visible Pause, stays paused once paused, and under reduced motion waits for Play.
- **Screenshots are resized to 2400px and saved as JPEG.** All the images and clips together are 13MB, against 22MB on the live page.
- **The training tool is a link to the Figma prototype**, not an embedded frame. An embedded third-party prototype is heavy and hard to use with a keyboard or a screen reader.

**What broke:** the clips didn't pick up the figure styles, so they rendered at full size and made the page 2018px wide at 1440. Fixed. Headless Chrome also won't make a window narrower than about 500px, so the phone check moved to the browser pane: no sideways scroll at 320, 375 or 768.

**Reviews:**
- **design-review** found no blockers and no major issues. It left 4 minor notes: two links that point at the Home preview until Home moves to the site root, the placeholder footer, captions for Alesia to check, and the Figma link in place of an embedded frame.
- **a11y-reviewer** found 1 blocker on the component's demo page: it never loaded `case-study.css`, so every screenshot was cut off and the tabs were too small to tap. The page now loads its styles.
- **Two majors, both fixed:**
  - Four clips looping at once, each with its own Pause, met the rule but made the text hard to read. Now only the clip most in view plays.
  - Each clip's name said only "a short silent clip". Each clip is now linked to the paragraph that describes its feature.
- **Minors fixed:**
  - The screenshot alt text no longer repeats the caption word for word.
  - Fixed a typo ("dNA").
  - The Work link no longer claims to be the current page.
  - "Days → hours" now reads "Days to hours", so screen readers don't announce the arrow.
  - Unselected tabs get a border you can see (3:1).
- **One minor kept:** the Play/Pause pill stays on the clip's corner, where it's easy to find.

### Revised after Alesia's read: chapters, not one long scroll

**What she said:**
- The page felt longer than the original, and the challenge felt text-heavy.
- Images sitting in white boxes looked bad, and so did the before and after.
- The section menu was gone, and a page this long needs one. On phones she likes the original's sheet that slides up from the bottom, because it's easy to reach with a thumb.

**What the side-by-side showed:**
- The new page was actually shorter than the original: 958 words against 1,309. It felt longer because it was one even cream stretch, with nothing marking where one chapter ended and the next began.
- The original changed background between chapters, gave its numbers real weight, and set its screenshots straight on the page. Those were its strengths.
- Its weak points:
  - an empty first screen
  - section dots with no labels
  - eight features in the same text-and-image zigzag (the "cookie cutter" a recruiter noticed)

**What changed:**
- **Bands.** Sections alternate cream and white. The research numbers and the outcomes sit on dark panels, with the numbers in yellow. A pull quote with a yellow highlight gets its own band, between what we learned and what we decided.
- **The challenge** is now a two-sentence lead and four short points.
- **Images have no frame.** Screenshots drawn on a white canvas sit on the white bands.
- **Before and after** have their labels above, and the two screens are cut to the same shape and start on one line.
- **Section menu:**
  - On wide screens, a labeled rail on the left marks the current section.
  - On phones, tablets and short screens, a "Sections" bar at the bottom names the current section and opens a sheet from below. The sheet is a real modal, so Esc, a tap outside or a swipe down closes it, and picking a section takes you to its heading.
- **Features are one player:** a numbered list beside one clip. It's deliberately not the walkthrough's pills, so the two don't read as the same control twice. Only the selected clip plays, which also settles the review's point about too many clips moving at once.

**Checked:**
- No sideways scroll at 1440, 768, 375, or 320 by 256 (400% zoom).
- The feature list works with the arrow keys, and the clip follows the list.
- The sheet opens on the current section and jumps to the heading you pick.
- At 400% zoom, whatever has focus stays clear of the bar.

**Reviews of the revision:** the a11y-reviewer found 3 blockers. All 3 are fixed:
- **The desktop rail could land on dark areas.** It floated over the dark head when you tabbed into it, and over the dark "More work" band at the end. There, its text and focus ring nearly vanished. It now shows only while all of it sits inside the light story. When it's hidden, it's out of the Tab order too.
- **The pink marker for the current item was 2.99:1 on cream,** a hair under 3:1. It now uses the link color, which clears 3:1, and the current item also gets the medium weight, so color isn't the only cue.

Minors fixed:
- The Sections bar now comes early in the Tab order.
- A tap on the sheet's own edge no longer closes it.
- The feature panel and the heading you land on get the designed focus ring.
- Pausing a feature clip keeps the whole player still, even when you pick another feature.
- The current section is announced as `aria-current="location"`.
- The demo page now shows the rail and the sheet in their states.

### Second read: bigger screens, one marker, the quotes

**What she said, and what changed:**
- **Before and after were too small to show the impact, and their titles didn't line up.** Side by side, each screen was 448px wide. They now stack, each at the full column width (920px), with its label above it.
- **The patient and batch list image was small, and its pink labels didn't match the next image's.** The labels in the source images are the same size. The difference came from the layout: every second step flipped its image into the narrow column. The image now keeps the wide column on either side, so every step image is the same width and the labels match.
- **The rail's marker looked like a bracket,** a shape the system doesn't use anywhere else. The rounded inset bar curved at its corners. The rail now marks where you are with the highlighter, the same yellow mark as the pull quote. On the dark sheet it shows as yellow text, as the highlighter does on dark. The feature list keeps its straight pink line. The two do different jobs: the rail says "you are here", and the list marks the control you picked.
- **The big annotated layout image sat too close to the one above, and its line underneath got lost.** It now has its own room, with the line centered above it in display type.
- **Star Award:** given to her, not to the project. Corrected.
- **The quotes felt like an afterthought.** They now have their own white band after the outcomes, in the pull quote's voice: large light display type, each opened by a pink quote mark. A label ties them to the 99%: "99% acceptance. In participants' words."

**What broke:** the page's own footer style also hit each quote's attribution, adding a rule and padding. Both the page and the demo now aim that style at the site footer only.

**Kept as is, on purpose:**
- **The feature clips don't advance on their own.** A list that moves by itself pulls the eye away from the text, takes the choice away from the reader, and behaves like a carousel.
- **The training tool stays a link** for now. See the note on the embedded prototype in the phase notes above.

## Phase 6c: The first protected case study

**What was asked:** have the protected case study ready to share with a recruiter by the next day at 5pm. It didn't exist yet, not even on the old site: its card asked for a password, then led to a missing page.

**What was built:**
- **The page**, from Alesia's written case study and her executive posters. It lives only in the gitignored `private/` folder, and reaches the repo only after she locks it with her own password. It uses the same layout as MatchX:
  - a dark head with a collage of screens
  - a challenge, an approach with the end-to-end workflow map, and what operators showed us
  - a pull quote
  - key decisions, key screens, the design library, and outcomes
- **Screens cropped from the posters,** without the poster headings, at most 2000px wide. The lock script embeds them, so they're encrypted along with the text.

**What changed in the shared layout:**
- **The case-study script runs again after unlocking.** A locked page has no content until the password opens it, so the tabs, the clips and the section menu now set themselves up then.
- **A wide step** (`.cs-step--wide`) puts the text above the image for very wide images, such as a diagram or two screens side by side. Squeezed beside the text, those were too small to read.
- **The unlock form lines up with the page's content column** on a full site page. Before, it sat against the left edge.

**Checked with a throwaway password,** on a preview copy git doesn't track:
- It locks, unlocks, and remembers the password for the tab.
- The section menu works.
- No sideways scroll at 1440 or 375.
- The lock script's leak check passed.

**Reviews:**
- **design-review on PR #18:** no blockers or majors. Two minor notes: Home has no cards for the protected studies yet, and the "already set up" check was fragile.
- **a11y-reviewer:** passes AA (1 major, 3 minor). Fixed in this PR:
  - **Wide diagrams were unreadable on a phone** (major): about 335px wide, with tiny labels. Below 1024 they now keep a readable size and scroll sideways, which WCAG allows for diagrams. When one scrolls, a short "Scroll sideways" hint shows, and the picture becomes a named Tab stop, so the arrow keys can scroll it too. On wide screens nothing changes.
  - **Set-up-once check:** now a flag on the page itself, so tabs and clips can never be wired up twice.
  - **The demo page** shows a wide step.
  - Left for later: the bottom Sections bar can partly cover the "Back to the top" link's focus ring on phones. AA still passes. The fix is to hide the bar once the footer is on screen.

### Revised over several reads: the product shown live, not in screenshots

**What was asked, over about ten rounds of annotated feedback:**
- Make the top of the page show the product working, not a still: the main screen and its phone companion.
- Add the phone experience to the story itself, not just the hero.
- Fix what looked "pixelated", dated, crowded or random: cards, pills, toggles, headers that scrolled oddly.
- Cut what read like a school presentation: a whole "Approach" section, a structure diagram, a long closing paragraph.
- Keep buttons and tabs consistent with the brand, in both dark and light.

**What was built (all product-specific parts stay in the private page):**
- **A live, code-built screen.** The product's main screen, rebuilt in HTML, CSS and SVG from the design library, plays a whole run by itself about 50 times faster than life, with a paired phone following along. Chapter buttons jump to a moment; a Pause button stops it. Being code, it stays sharp at any size and every label is real text.
- **Three phone stills** in the story: the same phone, frozen at three moments, instead of screenshots.
- **Sharper screenshots:** the design screens were exported at the device's own size, so they looked soft on Retina screens. They were re-exported at twice the size with the same framing.
- **A shorter story:** six sections instead of seven, and the ending turned into a short "Next steps" and a one-line takeaway with the highlighter.

**What changed in the shared layout:**
- **The case-study script can drive a live screen** (`.cs-live`): its state lives in data attributes, so the CSS draws each moment, and the script only moves time forward. It sets itself up again after a page is unlocked.
- **Walkthrough tabs switch only when clicked.** An autoplay with a crossfade was tried and dropped: it flashed between screens and fought with the tabs for attention.
- **Tabs and chapter buttons share one style:** an outlined pill, with a pink outline and full-color text on the selected one. The decision: pills are choices, the square-cornered button is for actions. A pink fill and a thick edge were tried first and read as dated.
- **The lock script also locks images drawn inside SVGs** (`<image href>`), not just `<img>`.

**What broke, and how it was fixed:**
- **The crossfade flash:** removed with the autoplay (above).
- **The phone's top bar overlapped its title and the list scrolled oddly.** The screen's content was slightly taller than the phone, so the layout squashed the bar to make room. The bar is now never squashed, and the cards were tightened so the list fits without scrolling.
- **A scroll effect jittered** (an automatic "there's more" nudge on the phone): removed.
- **Locking needs a 12-character passphrase,** and the script refused two shorter ones, as designed. One was then typed at the regular command line by mistake, where it isn't hidden, so it was retired and a new one used. Lesson for the README: only ever type the password at the script's own `Password:` prompt.
- **The token hook flags the locked page** as containing a confidential term. It's a false alarm: a few short words turn up by chance inside 3 MB of encrypted text. The readable part of the page was checked by hand and is clean.

**Reviews:**
- **design-review on PR #18:** no blockers or majors. Checked at 375, 768 and 1440, with no sideways scroll and no console errors. Two minor notes:
  - The token hook flags the locked page as containing a confidential term. It's a false alarm: a few short words turn up by chance inside the encrypted text. The readable part of the page is clean. Follow-up: have the hook skip the encrypted block.
  - The scroll effects on the live phone, a title that fades in and a header that shrinks, work in Chrome and Edge. Safari and Firefox show the same screens without the effect.
- **a11y-reviewer:** 3 blockers, 5 majors, 7 minors. Fixed in this PR:
  - **Selected tab and chapter were marked by color alone** (blocker). They now have a 2px pink outline, drawn inside the pill so it doesn't change size. Hover is now quieter than selected. The chapter buttons also get a Windows High Contrast style.
  - **Focus rings disappeared on the live screen's white panels** (blocker). The ring is yellow on dark surfaces. Those panels, and the phone, now use light mode, so the ring turns dark ink on them, following the "modes go on containers" rule. The yellow status header gets a navy ring.
  - **The live screen's controls were under 24px on phones** (blocker). They're drawn at the screen's scale. Below 768px the screen is now a picture: its controls are inert, and the chapters and Play / Pause still work.
  - **Focus could be pulled into the screen from elsewhere** (major). Now only a person's own press, or focus already in the screen, moves it.
  - **The running clock could change or close what someone was using** (major). Pressing anything in the screen now pauses the run. If what held focus is hidden anyway, focus moves to Play / Pause.
  - **The demo alert was announced as a real alert on every loop** (major). It isn't any more.
  - **Play / Pause came after about 40 controls** (major). It's now first in the Tab order and still shows in the same place.
  - **Phone copies shared one radio group** (minor). Each copy now has its own.
  - **The wide-diagram scroll area was announced twice** (minor). It now has a short label.
  - Left as is, with reasons:
    - **Panel text is small at tablet widths** (major, "needs checking"). It's a picture of a product screen at its true proportions, and the story repeats what matters in text.
    - **Machine steps finish after Pause** (minor). They're the device answering a press, so they complete.
    - **Tabs sit under the picture in the code** (minor). The reviewer judged this acceptable.

### Phone widths

- **Asked:** "Placement, spacing and sizing are a little weird" on phones.
- **Changed:** Pause and the chapter buttons now share one row under the run screen, which scrolls sideways on phones instead of stacking six buttons. The phone pictures, the numbered pins and the closing line are smaller below 768px.

## Phase 7: Launch on alesiagil.com

- **Asked:** relaunch the whole site on alesiagil.com, replacing the old one, so a hiring manager sees the new experience end to end, not just one case study.
- **Changed:**
  - The Home draft (`components/hero/example.html`) became the real home page at the site root. The About text comes from Alesia's own words on the old site; the contact line is her public email and LinkedIn.
  - About lives on Home, so Work and About are both jumps down the same page (an About page was built first, then folded in: one page reads as one story, and a mix of jump links and page links felt inconsistent). Photo on the left, the experience timeline on the right with Highlights to open; the photo stays in view while the timeline scrolls. Updated from her latest résumé.
  - The protected case study got a Home card with a description only, no project or client name.
  - Every "home" link on the case studies now points at the new home page instead of the demo.
  - A 404 page catches old links, and the old `/work/` address forwards to the work on Home.
  - A `CNAME` file tells GitHub Pages to serve this repo at alesiagil.com.
- **What broke:**
  - **Stacked PRs merged into each other, not into main.** #15 to #18 were each built on the one before. Merging them in order put each into the branch below it, so main stopped at #14 and the first publish was missing everything after it.
    - **Fix:** one catch-up PR (#19) with no new changes.
    - **Lesson:** after each merge in a stack, switch the next PR's base to main. That's step 4 of the `after-merge` skill; it just wasn't run between merges.
  - **Changing the case study's links means locking it again.** The protected page's links live inside the encrypted part too, so Alesia re-locks it after every change, even a link.
  - **The switch to alesiagil.com.** GitHub lets only one repo use a domain, so Alesia removed it from the old site's settings first (Claude doesn't touch that repo). Then the domain moved here in one step, with HTTPS. `www` and plain `http` forward to it, and old links land on the 404 page. The DNS already pointed at GitHub, so nothing changed there.
  - **"It still shows the old text."** GitHub Pages tells browsers to keep a page for 10 minutes, so a reload right after a merge can show the old version. A hard refresh (Cmd+Shift+R) fixes it; the live server was already right.
- **Revised after reading Home live:**
  - **The cards read as a set.** Each label names the platform the same way (Native desktop; Embedded and mobile), and the protected study gets the third line the others have: it's shown live, rebuilt in code. The lock icon replaced a sentence saying it's password protected.
  - **Blurred images instead of empty panels.** The blur is baked into the file at 32×18 pixels, so nothing in it can be recovered.
  - **About folded into Home.** Photo beside the experience timeline, updated from the latest résumé, with no client or device names from the confidential list.
- **The re-lock routine.** Any change inside the protected page, even a link, means locking it again. Alesia types the password at the script's own prompt (never on the command line, where it stays in the shell's history), then Claude checks that only the lock screen is readable and commits it.
- **Tooling fix.** The confidentiality check flagged the locked page because the encrypted text, a long run of random letters, can spell a short term by chance. It now blanks out runs of 200+ such characters before checking, and still catches a real term anywhere else.

## Phase 8: The repo case study, as a site page

**What Alesia asked:** start the Repo case study, and make it a real page on the site rather than a document on GitHub.

**What was built** (`design-system/index.html`):
- **The same case-study layout as MatchX.** A hiring manager clicking a portfolio card expects a case study page, and this page is itself built from the system it describes.
- **A before and after of the home page**, using the audit's own screenshot of the old site and a fresh one of the new site.
- **The audit numbers as an outcome panel:** 95 colors, 32 font sizes, 3.64:1 pink contrast, and 13 kinds of text failing AA.
- **The working loop as six steps:** rules → Claude builds → the hook checks → two reviewers report → Alesia reviews in the browser → everything resyncs after merge.
- **All ten phases in one short list**, through components, Play, real password protection, the case studies and the launch.
- **Alesia's own words**, taken unchanged from her interview answers in the first draft. New phases have no quotes yet; she adds them.
- **The Home and MatchX cards now link to the page**, labelled "Design system · Built in Claude Code".

**Not yet:** her own words on the later phases, and a decision on whether the old markdown draft stays in the repo.

### Phase 8, round 2: Alesia's review of the page

**What Alesia asked:**
- Show the studies and decisions behind the work, and the logo and the game.
- Fix the big, uneven gaps where bands of colour meet, at the root, in the system's rules.
- Don't show the old site big and next to the new one, where it could pass for the current brand. And no screenshot of this site inside this site.
- She liked the Repo page's numbered step cards better than MatchX's boxed cards: audit and consolidate.
- "My role" undersold what she did.

**What changed:**
- **A system rule for bands** (new `--layout-band` token, written into CLAUDE.md):
  - every full-width band has the same padding
  - content adds no margin at a band's edge
  - same-colour neighbours with no divider, like a pull quote beside a section, merge into one gap instead of stacking two paddings
- **One card component.** The step card became the system's `.cs-card`: outlined, optional step number, optional mono label at the foot. The old filled card is gone.
- **The page:**
  - the hero shows the brand system board
  - the old home page moved, smaller, into the audit section
  - a Studies section opens five windows into the live study pages
  - a Logo and game section tells how the kept logo became Play
  - "My role" lists the calls she made across the project, from direction to confidentiality

### Phase 8, round 3: a shorter story

**What Alesia asked:**
- "If I don't want to read it, other people even less": make the Repo page concise, cohesive and more interesting.
- Take out the paragraph about feedback on her colors; it felt too vulnerable.
- No two coloured bands in a row: the gaps between them were too big.
- Make the pull quote smaller, like the protected study's closing line.
- Open the studies and GitHub links in a new tab.
- Make the quotes at the end more insightful, drawn from our conversations.

**What changed:**
- **The page went from nine sections to seven,** and lost about half its words:
  - the start and the audit became one section
  - the ten-phase list was cut; the build log link covers it
  - "My role" keeps six calls, one line each
- **The system rule grew:** never two coloured bands side by side. The story is one colour with a hairline between sections, and the pull quote closes its section instead of being a band.
- **Links that leave the story open in a new tab,** marked with ↗ and announced to screen readers.
- **New quotes,** drafted from things Alesia said while we worked, for her to confirm in her own voice.

### Play: a goal on screen and an invitation that finds you

**What Alesia asked:** she tested the game with two people, and both needed it explained out loud. She also worried that people who never point at the logo would never find the game.

**What changed:**
- **The goal is on screen the whole time you play:** one line above Done, "Hit the ball before it swings back into the A." Screen readers read it too. On very short screens it gives its room to the ball.
- **The logo invites you in by itself.** With a mouse, "Tap the logo to play" only shows on hover. Now, after 4 seconds, the logo wakes on its own for a moment, then rests. It does this once, only while it's on screen, and not at all once someone has pointed at it, focused it, played, pressed a key or scrolled. The accessibility review first had it twice; once keeps it clear of content that keeps changing by itself. Phones already show the invitation all the time.

**Round 2, after Alesia played it again:**
- **The goal moved to the top.** At the bottom it got lost. Now it's the first thing under the nav, in body type: "Level 1. Punch the ball 12 times in a row, before it swings back into the A."
- **"Punch", not "hit" or "click".** The A says "punch it" before the first punch.
- **Levels.** 12 in a row, then 24, 32, 48, 64, 96, then 32 more each. The A shows "3 of 12"; clearing a level keeps the streak going toward the next goal. The level is kept for the visit, the best streak in the browser.
- **Phones were too easy.** Taps all landed near the ball's middle, so every punch went straight down, and the ball mostly swung side to side without threatening the A. On touch screens the punch is now harder, the cord snaps back faster, where you tap counts for more, each punch varies a little, and the sideways swing dies sooner.
- **Review fixes:** the accessibility review found screen reader users were never told the goal, so the court now reads it ("Level 1. Punch the ball 12 times in a row…") before its help. The level-up message says what happened: "Level 1 cleared, 12 in a row. Level 2: reach 24." The harder touch feel now follows the punch itself, not the device, so keyboard, switch and screen reader punches on a phone keep the calmer cord. A goal that wraps longer after a level-up makes room for itself.

### Site polish: links, the contact card and one background on Home

**What Alesia asked:** every link should open in a new tab; "Write an email" did nothing for her; is the "Selected work" title needed; should the hero and the page be one background?

**What changed:**
- **Links that leave the site open in a new tab,** marked ↗ and announced as "opens in a new tab": LinkedIn, the FDA listing, the Figma prototype, GitHub. Buttons get the same cue as links now. Links between pages of the site still open in place: a new tab for every click would pile tabs up and break the Back button, which people expect inside one site.
- **"Write an email" never dead-ends.** It's a mailto link, which does nothing when no email app is set up, common with webmail. If no app takes over within a second, the card copies the address and says so.
- **Section titles on Home became quiet labels.** "Selected work" and "About" are small mono labels now, still headings, so screen readers and the nav's Work and About land on a named section. The About intro became the big line instead.
- **One background.** The hero's light and grain fade into the page's own color at the bottom, so there's no edge between the hero and the work. While playing, the fade is off: the court is the whole screen.

- **Review fixes:** the email fallback's message is true either way ("If no email app opened, the address is copied"), and a second click restarts the check instead of speaking twice. The button demo shows the new-tab look.

### Phase 8, round 4: a stronger story, and the game in motion

**What Alesia asked:** the role points undersold her (a contact card isn't a decision worth naming; "About folded into Home" is one decision, not structure; "my own logo over a recommended wordmark" isn't a strong story). The guardrail stories were hard to follow. Was "8 components" right? Should the game be moving? And did the yellow audit numbers read as good news?

**What changed:**
- **My role, rewritten around the calls she made:** each color given one job, how much the site moves, a structure study that cut the site to Home and three case studies, and a concrete consistency rule.
- **The guardrails, told as stakes a reader feels:** values that drift (a callback to the audit's 95 colors), a pink that can't be text, a client name that must never go public, and conflicts that weren't real (the one Alesia had just hit).
- **25 components, not 8.** 8 was the number of folders. Counted the way a designer would: 9 for the site (button, link, nav, skip link, contact card, hero, game, work card, lock screen) and 16 in the case study kit.
- **The game is a clip now,** recorded from the real game: the invitation, the tap, counter-punches and level 2, in nine seconds. It uses the case study's video player: it plays when it's on screen, has a Pause button, and waits for Play under reduced motion.
- **Audit numbers lost the highlighter.** Yellow marks a win; "95 colors" isn't one. A new plain variant, `.cs-stats--plain`, is for numbers that describe a problem.

- **Review fix:** the accessibility review caught the clip's Play/Pause focus ring, dark on the dark game footage. A new rule for the kit: a clip's mode follows its footage, not the band it sits in, so the game clip is `.theme-dark` and its ring is yellow. The caption now covers level 2 too.

### Phase 8, round 5: the game, live on the page, and harder on phones

**What Alesia asked:** after playing it on her phone: still too easy, the ball felt slow, and each punch swung it to the other side on a predictable beat. On the locked case study, the title showed up boxed in yellow after unlocking, as if something were selected. On the Repo page: the goal at the top of the game felt like an afterthought; the clip felt "inception-y" and dated, so could the game itself be on the page?; the motion and interaction work she did on the game deserved credit; 29 pull requests was out of date; "100+ tokens" didn't add to the story; and was 25 components a good number?

**What changed:**
- **The title after unlocking has no ring** (its own PR). Focus still moves to the case study's heading, so screen readers start at the top. But pressing Enter in the password field counts as keyboard use, so the browser drew a focus ring on the heading. A heading isn't a control, so it now draws none, and goes back to plain text once focus moves on.
- **Phones: faster and less predictable.** The cord snaps back faster and the punch flies faster, so the ball comes back in about 0.6 to 0.9 seconds instead of 0.9 (simulated). Each punch varies a little in power, angle and a sideways spin, so the ball curves and comes back sooner or later, from somewhere new. Mouse play is unchanged at level 1.
- **Levels get faster,** 6% a level, up to 40% by level 8, so clearing one means something.
- **The goal reads like a game's heads-up display:** "Level 1" as a title, a pink bar that fills with the streak, and the rule underneath in quieter type. The bar is a picture only; the A still says "3 of 12" in words.
- **The game is live on the Repo page,** not a clip. `components/play/embed.html` is the game on its own, with no nav and no copy, framed in an iframe by a new kit piece, `.cs-embed`. Its invitation always shows under the logo (`.play--invite`), since nobody hovers a picture to find out it's a game. The clip and its poster are gone.
- **Credit for the motion design.** Section 04 now lists what was tuned, play by play: the cord, the weight, speed and range, and the rules. In My role, "Interaction" became "Motion and interaction."
- **Outcomes tell the before and after:** 30+ pull requests; 19 colors, down from the audit's 95; 9 font sizes on one scale, down from 32; 0 Figma files. "25 components" was honest but didn't say anything on its own, and "100+ tokens" made a big number out of plumbing.

**What broke:** the clip's removal slipped into the game's commit, which would have broken the Repo page if the game merged first. Caught before pushing and moved to the Repo page's branch. The framed game was a little taller than its frame, so Done was cut off: the court now takes the frame's height, not the screen's.

**Reviews:** three accessibility reviews, no blockers.
- **The title fix:** the heading went back to plain text on blur, and switching apps counts as blur. It now waits for focus to move somewhere else on the page.
- **The game (one Major):** the level speed-up reached keyboard, switch and screen-reader players too, wearing away the calmer feel they get on purpose. Keys now keep the level 1 pace at every level. The progress bar's track got darker, so the pink fill reads without color. Short screens and small frames now show a one-row goal instead of none. The framed page got a hidden h1.
- **The Repo page (two Majors, both about phones):**
  - Mid-game, a swipe on the frame didn't scroll the page. Now it does.
  - Starting a game brings the frame into view, and scrolling it away or leaving it ends the game.
  - The frame could be taller than a phone held sideways. Now it never gets taller than the screen, so Done is always in view.
  - The frame is named "The logo game, playable", and the caption keeps a link to play it on Home in case the frame doesn't run.
- **Open:** your level, and its speed, last for the visit, with no way back to level 1 except closing the tab.

**After the reviews, Alesia's last notes:**
- **Tokens are back in Outcomes.** She meant design tokens, which belong in the story more than a color count: 86 tokens, the only source of every value.
- **"19 colors and shades"**, since 19 colors on its own sounds like a lot.
- **Phone and desktop** is now one of the game's points: a finger is a blunter tool on a smaller court, so the phone game is faster and less predictable, and the mouse game rewards aim. Weight and range share a point.
- **A full-screen button** in the frame's corner. The first version only asked the browser for true full screen, and it did nothing for Alesia: some browsers refuse, and the app's built-in browser never answers. Now the frame grows to fill the window, which works everywhere, iPhone included, and asks for true full screen on top where allowed. The same button, Esc, or leaving the frame brings it back.

### Phase 8, round 6: a punch that comes straight back

**What Alesia asked:** on her phone, the new game still swung the ball from side to side with every punch. And the level label should use the mono type, the "tech" one.

**What we found:** where your finger lands on the ball was multiplied almost 2× on touch, so most punches flew off at a steep angle. A steep punch turns the ball into a pendulum: in a simulation, a punch at about 50° never came back to the A, and swung side to side for over six seconds. The sideways spin added for variety made it worse.

**What changed:**
- **On touch, a punch stays within about 25° of straight down,** where you tap steers it less, and any sideways motion dies away quickly. The cord brings the ball straight back at you, like the real ball. Measured with real touch taps in headless Chrome, the ball now reaches 0.1 to 1 ball-radius to the side after a punch, down from 1.6 to 4.4.
- **Variety comes from timing, not direction:** each punch's strength varies by up to 25%, so the ball comes back in 0.55 to 0.85 seconds. The sideways spin is gone.
- **Levels still get stronger and faster,** as Alesia wanted. No "Start over".
- **"LEVEL 1" is in the mono type,** uppercase like the site's other labels.

### The favicon

**What Alesia asked:** should we update the favicon?

**What we found:** the brand study had settled it on 2026-12-07 (the A alone, charcoal on the logo's pink tile), but it was never added. The site had no favicon at all: browsers asked for one and got a 404.

**What changed:** `favicon.svg` (the A on the pink tile, sharp at any size), `favicon.ico` (32px, for older browsers) and `apple-touch-icon.png` (180px, for a phone's home screen; iOS rounds the corners itself), linked from every page.

**What broke:** the first SVG didn't render at all. Its comment named the tokens, and XML doesn't allow two hyphens inside a comment. The comment now says "the accent and on-accent tokens".

### Phase 8, round 7: nearly straight

**What Alesia asked:** better on her phone, but the ball still swung annoyingly.

**What changed:** a finger's punch now stays within about 11° of straight down, not 25°. Where you tap steers it even less, and any sideways motion dies twice as fast. Measured with touch taps landing anywhere on the ball, even just past its edge: the ball reaches at most a quarter of its radius to the side, down from up to 1.6 on the live game. The challenge stays in the timing: each punch is a different strength, and levels get stronger and faster.

**Lesson:** the simulation said 25° was fine, and a real thumb said it wasn't. Feel has to be judged on the device.

### Phase 8, round 8: one tap, one punch

**What Alesia asked:** still swinging like crazy on her phone, wherever she punched, and a little slow: "fingers can tap very fast. Why is this happening?"

**What we found:** the real bug, behind every phone note since the first one. On iPhone, one tap was two punches. Safari sends a "click" a moment after every tap. The game is built so a click with no finger or mouse press before it (voice control, a switch, a screen reader) still punches, and those punches alternate left and right at the calmer keyboard pace. Its guard against a tap's own click only lasted until the browser's next free moment, and Safari's click comes later than that. So every tap punched once where you aimed, then again to alternating sides, slower. That's the side-to-side swing that no amount of tuning could fix, and why the game felt too easy in the first place: every tap scored twice. Chrome sends its click right away, so every touch test in Chrome passed.

**What changed:**
- **A click within a second of a real press is ignored,** timed from the press and from the lift, so a long press can't sneak one in. Voice control, switches and screen readers still punch: their clicks come with no press.
- **Assistive taps still punch.** The a11y-reviewer caught a Major: iPhone Voice Control and Switch Control "tap" by pressing the exact middle of the court, then clicking. With the new guard, a press there that missed the ball became a swing and a miss, and its click was silenced. Now a press at the exact middle that misses the ball is treated as an assistive tap: no miss, and its click punches. Each press also silences only its own click, one and no more, so mixing a finger and a switch never loses a punch.
- **Phones are faster:** the ball comes back in about 0.45 to 0.7 seconds, down from 0.55 to 0.85.
- **Tested the way an iPhone behaves:** a touch tap with the click sent 300 ms later. On the live game it scored 2; now it scores 1.

**Lesson:** three rounds of tuning went after the wrong cause, because the tests ran in Chrome and the problem lived in Safari. When a fix measures well but the person still sees the problem, test on their device, or copy how their device behaves, before tuning again.

### Phase 8, round 9: back to aiming

**What Alesia asked:** "LOL omg now it's too fast and too straight. It does need to react to where the ball is hit. And it does need to give the user a chance to hit it."

**What changed:** with the phantom punch gone (round 8), the tuning from rounds 6 and 7 was fixing a problem that no longer existed, and it overshot. Where your finger hits the ball steers it again, as with a mouse, within about 35° of straight down (wide enough to aim, short of the angle where the ball swings across instead of coming back). The ball comes back in about 0.9 seconds at level 1 (simulated), up from 0.6, and still speeds up with each level.

**Lesson:** after finding the real cause, undo the workarounds made for the wrong one.

## Phase 9: an outside review

**What happened:** a relative's Claude reviewed the live site and the public repo and wrote a work order: 4 Blockers, 11 Majors and 8 Minors, grouped into PRs, with the questions only Alesia could answer. Claude checked each public finding against the code before planning (all reproduced), asked Alesia the questions in batches, and kept her answers in the gitignored `private/` folder. The review itself stays out of the repo, because it describes the locked case study.

**Why it matters for the case study:** the setup worked as a second opinion. The review used the same severity scale and the same rules (verify first, never invent numbers, one PR per group), so its findings dropped straight into the workflow.

### PR 1: link previews and search

**What changed:**
- **Link previews.** Home, MatchX and the repo case study get Open Graph and Twitter tags and a 1200×630 share image, so a link pasted into LinkedIn, Slack or WhatsApp shows a card. The images are made from the site's own type, colors and logo (`scripts/og/card.html`, rendered by `scripts/og/build.mjs`). The locked page gets the generic Home card, with no project details.
- **Search.** The 21 scaffolding pages (directions, components, tokens, the 404) get `noindex`, so a search for Alesia's name lands on the portfolio. They stay reachable from the case study. `robots.txt` keeps the Markdown files and audit screenshots out, and `sitemap.xml` lists the real pages.

**What almost broke:** the lock step rebuilds the locked page from its private copy and only swaps the `<title>` for a public one. The private copy's real title names the project, so copying it into the preview tags would have leaked that name at the next re-lock. The private copy now carries the public title in its preview tags, and the favicon lines that were pending from #36.

### PR 2: accessibility and weight

**What changed:**
- **Tap targets.** Links inside figure captions ("Read the full audit", "Or play it on Home", "Open the directions study" and four more) were 18px tall, under the repo's own 24px rule. Padding on an inline link grows the tappable area without moving the text: they're 26px now.
- **The walkthrough's tab panels.** The tabs script put `role="tabpanel"` on each `<figure>`, a role figures can't take (the one issue axe-core found site-wide). Each figure now sits in a `<div>` that carries the role. Same layout, same keyboard behavior.
- **Phone-sized images for MatchX.** The 16 large screenshots (up to 2400px wide) now come with a 1200px version, and the browser picks the one it needs. On a phone the screenshots weigh about 1.3 MB instead of 5.4 MB.

### PR 3: Home copy

**What Alesia decided:** keep her hero line, "I design complex systems with clarity and intention.", with no second line: an FDA line under it would tie her too closely to healthcare. Keep "regulated MedTech" in the page title and description, where it's proof, not identity.

**What changed:**
- About: "tools people trust, and actually want to use" became "tools people trust and want to use".
- The Lead UX/UI Designer and Manager highlights (2024–26) now open by default, next to 2026. A recruiter skimming the page sees the coaching, the design-systems practice and the device work without clicking.
- The locked card no longer says "Shown live, not in screenshots". Only its opening is live code, so it now says "Opens with both screens rebuilt in code, running live."

### PR 4: MatchX, said the same way everywhere

**What Alesia decided:** she led UX/UI on MatchX from 2021 to 2025, while her title grew from UX/UI Designer to Lead UX/UI Designer and Manager. The 99% means participants who approved the design, and she didn't have the study name or the number of people, so the page says only what she knows. The talks are "4, including ASHI 2023 and EFI 2024", everywhere.

**What changed:**
- **Role.** "Lead UX/UI product designer" became "UX/UI discipline lead, start to finish", which stays true across the title changes.
- **The 99%.** "Acceptance in usability sessions" became "of usability participants approved it", on MatchX, on Home and in the case-study component demo.
- **Talks.** MatchX said "a major industry conference and several symposiums"; Home named two conferences. Both now say 4 talks, including ASHI 2023 and EFI 2024.
- **Before and after.** The "after" image is the same file as the DNA results screen higher up the page, and its caption promised "a central worklist". Alesia pointed out that the "before" is the legacy DNA results screen, so the pair already compares the same task. The fix was the words: both captions and alt texts now describe what each screen shows.
- **What I owned.** A short list at the end of Outcomes: the role, the research, the design scope, the usability evidence and the training tool. Claude drafted it; Alesia confirmed it as written.

### PR 5: a quicker desktop game

**What Alesia asked:** the desktop game felt slow and easy next to the phone one.

**Why:** the mouse settings hadn't changed since the game launched. Every later round tuned the phone, so the phone got harder and desktop stayed put.

**What changed:** with a mouse, the cord pulls back 60% harder and the punch flies 30% faster, and each punch varies a little in strength (the phone already did), so the ball doesn't settle into one beat. Keyboard, switch and voice players used to share the mouse's settings. They now keep the original, gentler pace on purpose, so the change doesn't make the game harder for people who can't aim a pointer.

### The locked study, fixed in its private copy

Nothing about the locked study goes in this repo, including what the fixes were. Its readable copy lives in the gitignored `private/` folder. The fixes reach the site only when Alesia re-locks it herself.

In general terms: numbers on its screens that didn't agree now agree, placeholder text in a screenshot became realistic, a few claims were narrowed to what's true, and her role and years now match Home. Where a figure in a screenshot was wrong, Claude corrected it using the digits already on that screen, so the type still matches.

- **What I owned.** A short list at the end of Outcomes: the role, the research, the design scope, the usability evidence and the training tool. Claude drafted it; Alesia corrects it.

### PR 6: "What I owned", collapsed

**What Alesia asked:** the "What I owned" list got lost at the end of a long case study. She suggested a collapsed accordion, and rewrote the locked study's list herself.

**What changed:** a new `.cs-owned` pattern in the case-study component. It starts closed and uses the same plus and minus as the experience rows on Home. The first version was a `<details>` with the heading inside its summary. The accessibility reviewer pointed out that most screen readers flatten a heading inside a summary, so it would vanish from the headings list. It's now the standard accordion: a real heading holding a button that says whether it's open. Without JavaScript the list simply shows.

**Round 2:** Alesia found the first version looked like a stray button, not part of the system, and asked for a true accordion. It's now a full-width row between hairlines, the title at the start and the plus or minus at the end, and the list keeps a readable line length. She also asked whether it belongs at the start or the end. It moved to the start, right under the role facts. The role is the first thing a hiring panel asks about, so the detail sits next to it, closed, one click away.

**Round 3:** Alesia rewrote the MatchX bullets. She co-designed the research with human factors researchers and co-moderated the complex usability studies, rather than running it alone. The 510(k) line went, and she added the new tools she identified, the design system, client communication and her talks. The figure after the accordion now gets the same space it had after the facts. MatchX uses it too, so both case studies close the same way. The spacing rule added in #43 for a heading inside prose is gone, because nothing uses it now.

**Also fixed, in the locked study's private copy:** its live screen demo kept its own layers (above the site header's), so parts of it slid over the header while scrolling. Each demo now keeps its layers inside itself, so the header always stays on top. The public pages were checked the same way: nothing on them rises above the header.
