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
