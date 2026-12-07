# The repo behind my brand

**How I took my portfolio from vibe-coded to a design system, designed and built in Claude Code with no Figma.**

Role: Lead UX/UI, directing and reviewing · Built by: Claude Code · Timeline: December 2026 · Repo: this one

<!-- Draft 2. Quotes and first-person answers are Alesia's own words from our interview. -->

---

## Where it started

I put together a super quick mockup in Figma, showing the colors and style I wanted for my home page. I fed it to Claude so it could build it in code, and vibe coded the rest of the website. It was quite informal and not very structured, but fun, and it got me to a decent portfolio I could share.

Then I got feedback: the type didn't feel modern, and the palette wasn't cohesive. I was hesitant about my colors too, and I couldn't say why.

Vibe coding was a fun exercise, but it doesn't work at scale, and the weaknesses and inconsistencies are hard to hide. It was best to create a structured repo, to make sure of a cohesive story and strong branding, even if it's simple.

## The audit put numbers on the feeling

Before changing anything, Claude audited the live site, reading every style rule and measuring every page in a browser. The hesitation turned out to have causes:

- **95 colors, not a palette.** About 10 base colors stretched into 95 values, mostly one lavender faded 16 different ways.
- **32 font sizes and no scale**, many of them one-offs.
- **The brand pink failed contrast** in both directions (3.64:1, where 4.5:1 is needed), and 13 kinds of text failed WCAG AA.
- **Every page carried its own copy of the styles**, and the copies had drifted apart.

> Sometimes having a second pair of eyes is what gets the process unstuck. Claude ran a visual design study by the numbers and pointed out all the inconsistencies and potential issues behind my hesitation. It presented a few alternatives and fixes, which was exactly the push I needed to move forward.

→ [AUDIT.md](../AUDIT.md)

## I thought I'd lose control. I moved it.

Going in, I thought I was losing control of the process entirely. It turned out to be about moving control away from what was making me less efficient, pushing pixels, and into what makes a true product designer: **process, structure and decision making.**

In practice, that meant writing the rules before touching anything visual.

## The rules, and the guardrails that enforce them

**CLAUDE.md is my design brief, and it never forgets.** It holds the token naming, the states every component must ship with, a WCAG 2.2 AA checklist, and how we work: every change on its own branch, every branch a pull request, and I approve and merge. Claude reads it at the start of every session.

On top of that, four guardrails run without me having to ask:

| Guardrail | What it does | When |
|---|---|---|
| **Token hook** | Flags any hard-coded color or size, and any text that fails contrast, and sends it back to Claude to fix | After every single edit |
| **`design-review` skill** | Reviews the work against the tokens, the states checklist and accessibility, and reports findings by severity | On every pull request, posted as a comment |
| **`a11y-reviewer` subagent** | A second, independent accessibility reviewer that only reads the code | On every component and page pull request |
| **`after-merge` skill** | Syncs everything after I merge, and updates any pull request that was built on the merged one, so a false "merge conflicts" error never reaches me | After every merge |

A fourth rule protects my clients: the names of confidential projects live in a list that never leaves my machine, and every edit and every review is checked against it.

→ [CLAUDE.md](../CLAUDE.md) · [.claude/](../.claude)

## How the work actually went

Each phase ended with a stop for me to review in the browser. Claude proposed options; I chose, pushed back, or sent it back to try again.

1. **Audit.** The numbers behind the feedback.
2. **Setup.** The rules, hook, skill and reviewer above.
3. **Directions.** Three visual directions, side by side, built with real content. I chose one and refined it.
4. **Tokens.** One source of truth for every color, size and speed. The brand pink moved from `#ff1493` to `#ff3d9a`, the closest pink that passes contrast on every dark surface.
5. **Brand.** My logo, kept and refined.
6. **Information architecture.** An honest look at a portfolio with one open case study.
7. **Motion.** Precise, playful, satisfying.

Every phase is a pull request with a review on it, and a log entry saying what I asked for, what changed, what broke and how it was fixed. Anyone can trace why any value is what it is.

→ [CASE_STUDY.md](../CASE_STUDY.md) · [Pull requests](https://github.com/alesiagil/alesiagil-design-system/pulls?q=is%3Apr+is%3Amerged)

## Where I was the designer

Some moments where my eye changed the outcome:

- **The logo gaps.** The first build drew the gaps as black outlines, uneven in thickness. I asked for real gaps instead, and for the G's half-circle to merge with the pill into a single pink shape.
- **The logo in motion.** I didn't like the shapes starting with their holes already cut. Now the A and G start solid, and the pink parts cut into them as they arrive. I also asked for the pill to stretch in and snap into the G like glue.
- **Keeping my logo.** Claude leaned toward a new wordmark, for practical reasons: it scales to any size and is simple to animate. Its notes also implied my mark read as "tech startup". I asked about it, and Claude agreed it was a weak argument against a mark people already know. I kept my logo and we refined it.
- **The swing.** For the logo on page load, Claude recommended the quick pop and suggested keeping the swinging circle for Play. I chose the swing anyway. Now the logo and the toy are the same idea.
- **Links.** My idea: on hover, a pink highlighter mark instead of a lighter shade, so links and the yellow highlighter feel like one family.
- **The focus ring.** I asked whether pink would work in both modes. We kept the yellow, because pink already means "click here".

Most of the time I didn't overrule a recommendation outright. I tweaked it, and the tweak is usually where it became mine.

## Where the system caught what we'd both missed

- **A card that never disappeared.** In the motion study, opening a case study was supposed to hide the work card. The accessibility reviewer found that a style on the card was overriding the "hidden" instruction, so keyboard users could still reach a leftover button. The browser check had confirmed where the keyboard focus went, but not that the card had gone.
- **A highlighter that never drew.** I noticed the highlighter animation wasn't playing at all. Replaying it switched the mark off with an animation and straight back on, so it reversed before it ever drew. Now it resets instantly and then draws. The tools checked the code; my eyes checked the result.

## What I kept for myself

> Content. Only I know my story. Not even Claude can have enough context to make every decision a mindful one.

Claude can draft structure, measure contrast and catch a broken focus order. The words about why I design and who I design for are mine.

## Should a team work like this?

> Let's make it happen. With an agreed set of rules and processes, there's no reason why we can't all work out of a system repo that keeps us all aligned and the work consistent.

What makes it work for a team is the same thing that made it work for me: the rules live in the repo, not in anyone's head, and every change is reviewed against them, by the tools and by a person.

## What's next

- **Components, then pages:** the nav, buttons, work cards, and the rebuilt MatchX case study, each as its own reviewed pull request.
- **Play:** a small toy made from my logo, starting with the circle on a string. It's built the same way.

---

*Written with Claude Code. The words in quotes, and every decision, are mine.*
