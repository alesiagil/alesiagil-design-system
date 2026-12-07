---
name: after-merge
description: Tidy up after Alesia merges a pull request in this repo. Syncs main, updates any open PR that was built on the merged one (so GitHub doesn't report false "merge conflicts"), removes the merged local branch, and checks CASE_STUDY.md. Use when she says she merged a PR, pastes a "Squashed and merged" line, or asks to sync or tidy up after a merge. Pass the PR number.
---

# after-merge

The routine after every merge, done the same way every time. It answers one question: **is everything still in step with what's now on main?**

Why it exists: PRs here are squash-merged. A squash turns a branch's commits into one new commit on main, so git no longer recognizes them. Any open PR that was built on top of the merged one still carries the old commits, and GitHub reports "merge conflicts" even though nothing really clashes. The fix is always the same one-step update, and this skill does it right away instead of when a merge fails.

## Input

`$ARGUMENTS` is the merged PR number (e.g. `11`). If it's missing, use the most recently merged PR: `gh pr list --state merged --limit 1`.

## Rules

- **Never merge, never force push, never discard work.** If a step would need any of those, stop and ask.
- Only touch this repo. `~/alesiagil` stays read-only.
- Run git commands one at a time from this session, never at the same time as Alesia's own terminal commands. If she has just run `git pull` herself, check the state first instead of pulling again.

## Steps

### 1. Confirm the merge

```bash
gh pr view <n> --json state,headRefName,headRefOid,mergeCommit,title
```

If `state` isn't `MERGED`, stop and say so: there's nothing to tidy.

### 2. Check for unsaved work

```bash
git status --porcelain
```

If anything is listed, stop. Show the files and ask what to do. Never stash, reset or delete them on your own.

### 3. Sync main

```bash
git checkout main && git pull --ff-only
```

Confirm `git log -1 --oneline` shows the merge commit from step 1.

### 4. Update open PRs that need it

For each open PR (`gh pr list --state open --json number,headRefName,baseRefName`):

- **Built on the merged branch** (`baseRefName` is the merged branch): change its base to main (`gh pr edit <m> --base main`).
- **Check for conflicts against the new main:**
  ```bash
  git fetch origin
  git merge-tree --write-tree origin/main origin/<branch>
  ```
  - **Exit code 0:** it's clean.
  - **Otherwise,** or if the branch contains the merged branch's old commits: check out the branch, run `git merge origin/main`, and resolve.
    - For `CASE_STUDY.md`, keep both sides in phase order.
    - For any other file, stop and ask.
    - Push normally, never with force.
- Confirm with `gh pr view <m> --json mergeable,mergeStateStatus`. GitHub can take a few seconds to refresh. `UNKNOWN` means wait and check again.

### 5. Remove the merged local branch

Only if its tip matches the PR's `headRefOid`, so nothing unpushed is lost:

```bash
test "$(git rev-parse <branch>)" = "<headRefOid>" && git branch -D <branch>
```

`-D` is needed because a squash merge leaves git unable to recognize the branch as merged. The work is safe: it's on main, and the branch is still on GitHub. Leave the GitHub branch alone. Deleting it is Alesia's call.

### 6. Check CASE_STUDY.md

- The merged phase has its entry, including a **Reviews** part.
- No heading appears twice within the same phase, which is a sign of a bad conflict merge: `grep -n '^## \|^### ' CASE_STUDY.md`.

### 7. Report

Report in plain language, in a few lines:

```markdown
**#<n> merged:** <title>
- main is at `<sha>` and matches GitHub
- Open PRs: <none | #m updated and clean | #m needs your call: …>
- Local branch `<branch>`: removed | kept (<reason>)
- CASE_STUDY.md: in order | <what's off>
```

Then name what's next on the plan, in one line.
