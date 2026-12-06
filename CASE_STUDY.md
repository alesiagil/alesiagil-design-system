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

**Result.** [`AUDIT.md`](AUDIT.md): 91 colors, 32 font sizes, 34 spacing values, 61 transitions, 13 contrast failures, and 9 components scored on every state.
