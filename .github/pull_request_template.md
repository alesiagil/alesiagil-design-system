## What this changes (plain language)

<!-- One or two sentences a non-developer can follow. -->

## Why

<!-- The problem from AUDIT.md or the decision it implements. Link the finding. -->

## How to review it

<!-- What to open in the browser, at which widths, and what to try (Tab through it, resize, etc.). -->

## Checklist

- [ ] On its own branch, not `main`
- [ ] `node .claude/hooks/token-check.mjs <changed files>` is clean (no hard-coded values, no failing contrast)
- [ ] Every state covered: default, hover, focus-visible, active, disabled, empty/error (where relevant)
- [ ] Checked at 375, 768 and 1440px
- [ ] Keyboard only: everything reachable and visible
- [ ] Respects `prefers-reduced-motion`
- [ ] Nothing confidential: no term from the local list `.claude/confidential.local.txt`, in files, commits or this description
- [ ] `CASE_STUDY.md` updated if this finishes a phase

## Reviews

- [ ] `design-review` comment posted
- [ ] `a11y-reviewer` run (component and page PRs)
- [ ] Approved and merged by Alesia
