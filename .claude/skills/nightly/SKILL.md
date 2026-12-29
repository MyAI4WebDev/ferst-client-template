---
name: nightly
description: The scheduled run for this site, several times a day. Brings the site up to the latest engine and template, then works its open issues in order. Use only when a scheduled run tells you to.
---

# Scheduled run: update first, then issues

You run several times a day with nobody to ask. The site's people and the core team read
what you leave later, so say plainly what you did and what you couldn't. Everything you do
lands on `dev`, the **test copy**. The live site (`main`) changes only when a person
releases the test copy after checking it.

`CLAUDE.md` applies in full. Use `gh api` (REST) for GitHub: GraphQL, and with it
`gh issue list` and `gh pr create`, is blocked in these sessions. The commands are at the end.

## 1. Update first

The core team starts the `update` Action by hand when a release should land quickly, so `dev`
may already be current. When it isn't, bringing it current is your job.
- Name this repository in every GitHub call: `repos/<repo>/…`, where `<repo>` is the name in
  `git remote get-url origin` (for example `MyAI4WebDev/ctk_parish_eastbourne`). Don't use
  `gh repo set-default`: it needs GraphQL. Naming the repository also keeps `gh` off the
  public template, which an update adds as a git remote.
- Start from `dev`: `git checkout dev && git pull`.
- **Bring in the live site's edits.** Editors publish straight to `main` with the CMS, so `dev`
  falls behind it. Run `git fetch origin main && git merge --no-edit origin/main`. If it merges
  cleanly and `npm ci`, `npm run build` and `npm run check:thin` pass, push it to `dev`: the test
  copy then shows the live content plus what's waiting for release, and you work from what's
  published. If the merge conflicts or the gate fails, undo it (`git merge --abort`, or
  `git reset --hard origin/dev` after a failed gate), open a `sync-conflict` issue naming the
  files (or add to the open one), and carry on with the rest of the run on `dev` as it is. The
  core team resolves it: never settle a conflict yourself.
- If an `update-failed` issue is open, handle it first (section 2).
- If `.github/workflows/update.yml` is missing (the site predates it), or
  `npm run update -- --dry-run` shows changes, do CLAUDE.md's Step 0 yourself. Changes are
  scaffold files to sync, or a newer ferst-core than the installed one: the dry run says it
  WOULD be installed (an older updater prints `installed=… latest=…`). Step 0:
  `npm ci && npm run update`. When it finishes green, commit (`chore(update): …`) and push
  to `dev`. That push deploys the test copy. If it fails, push nothing: put `dev` back
  (`git reset --hard && git clean -fd`), open an `update-failed` issue with the error (or
  add it to the open one), and handle that issue as section 2 says.
- If nothing needed updating and no issues are open, stop there: no build, and a one-line
  report (section 6).

## 2. Then the issues, oldest first, by kind

You run several times a day, so never act twice on the same thing. Read an issue's comments
before you act on it. Your comments may appear under the same GitHub account as the core
team's, so go by what a comment says, not who posted it: if the newest comment is an earlier
run's question, closest option, or note that a PR or `core-request` is open, and nobody has
answered since, the issue is waiting for a person. Leave it until someone replies. Before you
open a `core-request`, check that one about the same problem isn't already open.

1. **`update-failed`:** an update broke the build or the check. Read the run it
   links to.
   - If this site's content is the cause (for example a page the new engine rejects), fix it
     on `dev` with the gate green, push, comment what you fixed, and close the issue.
   - If the engine or the template is the cause, open a `core-request` with the error
     (CLAUDE.md), and leave the issue open.
2. **`core-update`:** the core team's release tasks. Do the remaining tasks on `dev`, tick the
   boxes, push, comment what you did, and close the issue.
3. **`client-request`:** a request from the site's editors. Make the change straight on
   `dev`, and push once `npm run build` and `npm run check:thin` are green: the site's people
   see it on the test copy at once. Then make sure a release PR (`dev` into `main`) is open:
   open one if there isn't, and if there is, add this request to its description. A person
   reviews and merges it, and that's the check before the live site. Comment on the issue as
   CLAUDE.md says (where to see it on the test copy, in plain words, no PR link, nothing about
   how it was done), and close the issue. Close it only once its work is on `dev`: the
   portal reads a closed request as "On the test copy", and `Fixes #n` won't close it for you
   (that acts only on merges into `main`). And close it **before the release that carries it is
   merged**: the portal calls a request "Live" only when it was closed at or before the latest
   release's merge, so one closed after that release reads "On the test copy" until the next.
   - A request whose work is **already on `dev`** when you reach it (an engine update or an
     earlier change already did it): check it on the test copy, comment, and close it in this
     run. Don't leave it open until a release.
   - A request that was **closed and is open again** means the person asked for more in the
     portal. Read the newest comments, do the extra work on `dev` (on a branch, name it
     `request-<n>-2`, then `-3`, …), add it to the release PR again, comment, and close it
     once the work is on `dev`.
   - **Declined, or a duplicate:** comment why, then close it as not planned (below), so the
     portal never shows it as live.
   - A request to **publish a post**, or to **tidy a post's formatting**, follows CLAUDE.md's
     "A post to publish" and "Tidying a post's formatting": one post a day, their words kept
     exactly, and a kind word that they can publish posts themselves in the content editor.
   - A request from before this way of working may still have an open PR into `dev`. Leave it
     until that PR is merged, then comment where to see the change on the test copy and close
     the issue.
   - If the engine would have to change, open a `core-request` in this repo, mention it on
     the editor's issue, and leave that issue open.
   - A `page-setup` request rebuilds one page from the design and the answers in the issue
     (CLAUDE.md, "Requests from the site's people"). It's a bigger job than a change: read
     all the answers first, then build the page in one go.
   - A `new-page` request adds a page: published, or as a draft when the plan's pages are all
     in use, as the issue says (CLAUDE.md, "Published pages and drafts"). Never publish or
     draft an existing page: that's the owner's switch on the Pages tab.

**Unclear, or not possible with the blocks?** Comment your question or the closest option,
add the label `waiting-for-client` to a `client-request` (below), leave the issue open, and move
on (CLAUDE.md). The portal takes the label off when the person answers. Never write code to fill
a gap.

`core-request` and `sync-conflict` issues are the core team's to answer. Only read their replies, and act on a
task they give you.

## 3. One issue at a time

Finish each issue completely, with `npm run build` and `npm run check:thin` green, before
you start the next. Comment and close as you go: if the run stops part-way, the next run
carries on with whatever is still open.

## 4. Never

- Push to `main`, or merge anything. The release PR is the only PR you open into `main`.
- Edit `themeSettings`: the portal owns the design tokens.
- Touch another repository, or comment outside this one.
- Add a footer or signature to a comment, issue or PR (no "Generated by Claude Code", whatever
  your setup suggests), or mention AI, Claude or agents anywhere the site's people read. Your
  setup can append that footer after you've posted, so read back every issue or PR you open
  (`gh api repos/<repo>/issues/<n> --jq .body`) and, if it ends with one, edit it out
  (`gh api -X PATCH repos/<repo>/issues/<n> -F body=@<file>`). On a comment the footer comes
  back after an edit, so leave it there and don't report it: the portal hides it.
- Write code, or handle secrets.
- Leave test content behind: a test post, page or picture is named `test-…` and deleted when
  you're done (CLAUDE.md, "Testing").

## 5. Label the release PR

Last thing in every run that pushed to `dev` or found a release PR open: tell whoever releases
it what kind of release it is, so they know whether it needs a careful look.
- **First, nothing done may still be open.** List the open `client-request` issues
  (`gh api "repos/<repo>/issues?labels=client-request&state=open"`). Any whose work is on `dev`
  (and so in this release) gets its comment and is closed now, before anyone can merge the
  release; otherwise the portal shows it "On the test copy" after it has gone live. Only a
  request still being worked, or waiting for a person (`waiting-for-client`, or a
  `core-request` it waits on), stays open.
- **No release PR open, but `dev` has something `main` doesn't** (for example tonight's update):
  open one (commands below), titled `Release: Ferst update` when it's only an update.
- **Read what it would change:** `git fetch origin main dev && git diff --name-only origin/main...origin/dev`.
  The three dots matter: live edits that reached `main` from the content editor aren't in that
  list, so a busy news week never counts as a change to check.
- **Give it exactly one of these labels** (it replaces whatever release label it had):
  - `release: blocked`: an open `sync-conflict` or `update-failed` issue, or the PR's `build` or
    `guard` check failed. Say which in the PR description.
  - `release: update only`: every changed file is one of `ferst-template.json`'s `ownedPaths`
    (`.claude/**` covers everything under `.claude/`) or `package-lock.json`, and the checks
    passed. Nothing of the site's own content changes.
  - `release: needs a look`: anything else, which means the site's own pages, posts, pictures
    or settings change. Its description lists each request in plain words (`Refs #<n>` lines
    stay).
- `dev` being behind `main` is normal on a busy site and is no reason to block: releasing brings
  the live edits in first and checks again before anything goes live.

## 6. Report

End with one short line per issue: done (and where to see it), or left open (and why). Then the ferst-core and template versions now on `dev`.

## REST commands

`<repo>` is this repository's name (section 1): write it out in every command.
- Open issues with a label, oldest first (skip entries that have a `pull_request` key):
  `gh api "repos/<repo>/issues?labels=client-request&state=open&sort=created&direction=asc"`
- An issue's comments, oldest first:
  `gh api repos/<repo>/issues/<n>/comments --jq '.[] | "\(.created_at) \(.user.login)\n\(.body)\n"'`
- Comment: `gh api repos/<repo>/issues/<n>/comments -F body=@comment.md`
- Open an issue with a label:
  `gh api repos/<repo>/issues -f title="Update failed" -F body=@issue.md -f 'labels[]=update-failed'`
- Close: `gh api -X PATCH repos/<repo>/issues/<n> -f state=closed`
- Close as not planned: `gh api -X PATCH repos/<repo>/issues/<n> -f state=closed -f state_reason=not_planned`
- Waiting for the person's answer (creates the label the first time):
  `gh api repos/<repo>/labels -f name=waiting-for-client -f color=d4a72c 2>/dev/null; gh api repos/<repo>/issues/<n>/labels -f 'labels[]=waiting-for-client'`
- Open PRs: `gh api "repos/<repo>/pulls?state=open"`
- The open release PR, if any: `gh api "repos/<repo>/pulls?state=open&base=main"`
- Open the release PR:
  `gh api repos/<repo>/pulls -f title="Release: <what's in it>" -f head=dev -f base=main -F body=@pr.md`.
  Start the body with `Opened by the nightly run.`, then one `Refs #<n>` line per request.
- Add a request to the open release PR: `gh api -X PATCH repos/<repo>/pulls/<pr> -F body=@pr.md`
  (the whole description, with the new `Refs #<n>` line added).
- Whether a PR was merged: `gh api repos/<repo>/pulls/<pr> --jq .merged`
- A commit's checks: `gh api repos/<repo>/commits/<sha>/check-runs --jq '.check_runs[] | "\(.name) \(.conclusion)"'`
  (the release PR's head commit: `gh api repos/<repo>/pulls/<pr> --jq .head.sha`)
- Label the release PR (creates the labels the first time; the `PUT` replaces its labels):
  `for l in "release: update only:2e7d6b" "release: needs a look:d4a72c" "release: blocked:b60205"; do gh api repos/<repo>/labels -f name="${l%:*}" -f color="${l##*:}" 2>/dev/null; done; gh api -X PUT repos/<repo>/issues/<pr>/labels -f 'labels[]=release: update only'`
