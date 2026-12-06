---
name: design-review
description: Review a page, component or pull request in this design system against the tokens, the component states checklist and the WCAG 2.2 AA checklist in CLAUDE.md, and write findings with severity (Blocker / Major / Minor). Use when asked to "review", "design-review", check a component or page, or before/after opening a PR. Pass a PR number to post the review as a PR comment.
---

# design-review

A repeatable design QA pass. It answers one question: **does this work follow the system and is it accessible?** The output is a findings report a designer can act on without reading code.

## Input

`$ARGUMENTS` is one of:
- a **PR number** (e.g. `3`): review the files changed in that PR, then post the report as a PR comment;
- a **path** to a component folder, page or file (e.g. `components/button`, `matchx/index.html`);
- nothing: review the files changed on the current branch compared with `main`.

## Steps

### 1. Collect the files

- PR: `gh pr view <n> --json title,body,headRefName,files` and `gh pr diff <n>`.
- Branch: `git diff --name-only main...HEAD`.
- Sort the files into **UI files** (`.html`, `.css`, `.js` under `components/`, pages, `directions/`), **token files** (`tokens/`, `dist/`), and **other** (docs, config).

### 2. Confidentiality gate (every review)

Search the diff, the PR title and body, and the commit messages, including file names and image paths, for every term in the local, gitignored list `.claude/confidential.local.txt`:

```bash
grep -v '^#' .claude/confidential.local.txt > /tmp/terms && gh pr diff <n> | grep -n -i -F -f /tmp/terms
```

Any hit is a **Blocker**: this repo is public. In the report, say *which file and line* matched, but **never quote the matched term**.

### 3. Token check (UI and token files)

Run the same checker the hook uses:

```bash
node .claude/hooks/token-check.mjs <ui and token files…>
```

Every hard-coded value is **Major**; every failing contrast pair is a **Blocker**. Then read the CSS for things the script can't judge:
- tokens used for the wrong role (e.g. `--color-accent` used as body text);
- one-off component variables that duplicate an existing token;
- `rgba()` used to fade text into a "muted" color (**Major**).

### 4. States check (components and pages)

For each interactive element, confirm the CSS and the demo page cover every item in the **Component states checklist** in `CLAUDE.md` (default, hover, focus-visible, active, disabled, empty/loading/error, responsive, reduced motion). A missing **focus-visible** or **reduced-motion** rule is a **Blocker**. Other missing states are **Major**.

### 5. Accessibility check (components and pages)

Go through the **Accessibility checklist** in `CLAUDE.md` item by item. Read the HTML for semantics, names, headings, landmarks and dialogs. If a page can be served, open it in the browser pane (`python3 -m http.server` from the repo root on 127.0.0.1) and:
- Tab through it, and confirm the order is logical and every focus ring is visible and not hidden behind the sticky nav;
- **repeat the Tab walk at 400% zoom (a 320×256 viewport)**: sticky or fixed bars that look small at 100% can cover most of the screen when zoomed. Any focused element fully hidden behind author content is a **Blocker** (WCAG 2.4.11);
- check widths 320, 375, 768 and 1440 for overflow and layout breaks;
- measure the rendered contrast of anything over images or gradients, where the script can't see.

### 6. Docs and config (other files)

When a PR has no UI files, say so plainly and check what applies instead: the facts in the doc are correct and traceable (spot-check 3 claims against the source), token names follow the naming table, nothing confidential appears, and instructions are runnable.

## Severity

| Severity | Meaning | Examples |
|---|---|---|
| **Blocker** | Must fix before merge. Fails WCAG AA, breaks the system, or exposes confidential work. | Failing contrast, no focus style, keyboard trap, confidential name in the diff |
| **Major** | Should fix in this PR. Works, but drifts from the system or degrades the experience. | Hard-coded value, missing disabled/empty state, heading level skipped |
| **Minor** | Nice to fix, or a follow-up. | Naming nit, a comment that would help, a slightly long transition |

## Output format

Write the report in plain language: say what's wrong, why it matters to a user, and the fix. Keep it scannable. If there are no findings at a level, write "None".

```markdown
## design-review: <target>

**Verdict:** ✅ Ready to merge | ⚠️ Merge after fixes | ⛔ Blocked
**Scope:** <n> UI files, <n> token files, <n> other. <one line on what was reviewed>

### Blockers
| # | Where | Finding | Why it matters | Fix |
|---|---|---|---|---|

### Major
| … |

### Minor
| … |

### Checks run
- [x] Confidentiality gate
- [x] Token check (`token-check.mjs`): <result>
- [x] States checklist: <result or "n/a: no UI files">
- [x] Accessibility checklist: <result or "n/a: no UI files">
- [x] Browser pass at 375 / 768 / 1440: <result or "not run: reason">

<sub>Generated by the `design-review` skill in `.claude/skills/design-review`.</sub>
```

## Posting

- If the target is a PR, save the report to a temporary file and post it: `gh pr comment <n> --body-file <file>`. Then reply with the comment URL.
- Otherwise, print the report in the conversation. Don't commit it.
- Never approve or merge the PR; Alesia does that.
