# Ferst thin client — guide for a coding agent

This repository is a **thin client** of the **`ferst-core`** engine. It holds only the
site's **content data** — no application code. Your job here is to **compose pages and
content as data**, never to write or change code.

## Step 0 — update first (always)
Before doing anything else, bring the repo current so you build on the latest engine +
scaffold:

```sh
npm install
npm run update      # ferst-update: syncs the scaffold from upstream + bumps ferst-core to latest, then verifies
```

`npm run update` reads `ferst-template.json` (`upstream` = the template repo, `ownedPaths` =
the template-owned files), fetches the template, `git checkout`s the latest scaffold into the
owned paths (**your content is never touched**), installs `ferst-core@latest`, and runs
`build` + `check:thin`. If it reports a failure, fix or surface that before continuing — do
not build on a stale or broken base. (`--dry-run` previews; `--no-core` syncs scaffold only.)

`npm run update` adds the public template as a git remote. When you use `gh`, name this
repository in each call (`gh api repos/<owner>/<repo>/…`, the name from `git remote get-url
origin`), so it never acts on the template. Cloud sessions block GitHub's GraphQL API, so use
`gh api` there: `gh repo set-default`, `gh issue list` and `gh pr create` need GraphQL.

## The site keeps itself current
- **Several times a day, a scheduled run** follows `.claude/skills/nightly/`: it first merges
  the live site's edits (`main`) into `dev`, so the test copy shows the live content plus what's
  waiting for release. Then it brings `dev` up to the latest engine and template when a release
  is waiting, works this repo's open issues, and leaves comments and PRs.
- **The `update` Action** (`.github/workflows/update.yml`), when the core team starts it to land
  a release sooner: when the engine or the template is newer, it runs `npm run update`,
  pushes the result to `dev` and deploys the test copy. A failure pushes nothing and opens an
  `update-failed` issue.

So `git pull` before you start, and expect commits on `dev` you didn't make. Neither ever
touches `main`: the live site changes only when a person releases the test copy. Before changing
content on `dev`, merge `main` in (`git fetch origin main && git merge origin/main`), so you work
from what's live and a release carries only your change.

## Rebuilding an existing website from a URL
Use the **`migrate-site` skill** (`.claude/skills/migrate-site/`). It snapshots the old site
into a git-ignored `.migration/` folder and plans every URL with the `site-inventory` agent. It
then builds pages in parallel with `page-builder` agents and audits coverage with the
`migration-auditor` agent. The `content-architect` agent then restructures the result to fit
Ferst's model (dated items as posts, merged pages, structured text), keeping every word. It
finishes with a pull request whose `MIGRATION-REPORT.md` lists what was restructured and
everything **undeliverable** with the current blocks. **Carry the content, not the old
design.** Never write code to fill a gap. Report it.

## Principles of a modern Ferst site (apply always, not only when migrating)
1. **A short, clear menu.** At most about seven top-level items, named for what visitors
   come to do (*Visit · Times · Sacraments · Parish life · News · Contact*). No deep nested
   menus.
2. **Reference pages live in the footer.** Policies, safeguarding, privacy, terms,
   complaints, accessibility, data protection, governance documents, reports and minutes,
   and downloadable forms go in **footer columns** (`footerSettings.groups`, headed
   *Policies / Documents / Forms*). They don't go in the main menu, even when the old site
   had them there behind a big dropdown.
3. **Times have one home.** Weekly recurring times (services, opening hours, sessions)
   live once, in a `timetable` on one page (e.g. `/times`), linked from the menu. Every
   other page that mentions them **links to that page** instead of repeating the times;
   repeated times go stale.
4. **No hard-coded dates for events.** A dated event (a concert, a fair, a First Communion
   date, a diary entry) never goes in page text: it belongs in the **calendar** (`/calendar`,
   fed by the Events module). A page links to the calendar; news about an event is a post.
   When migrating, collect every dated event into the report's **Calendar to set up** list
   so a person can enter them. Never copy dates into pages.
5. **Forms and calendars come from the portal.** The organisation's forms and calendars
   live in the Ferst portal (the Forms and Events modules), never in this repo. Run
   `npx --no-install ferst-modules` to see what this site has. Place a form by its name on
   this site, exactly as that prints it: `{ "type": "form", "form": "<name>" }`. It reads its
   fields and where it sends from the portal at build, through this site's `siteId` in
   `ferst-site.json`, so never copy a form's fields or wire a `contactForm` `action` by hand.
   The organisation decides which form fills each name, and may swap or move one in the portal
   with no change here, so never replace a name with a form's id. Pages from before names give
   a form's id (`form_…`), which still works: leave it as it is.
   Show the calendar by setting `calendarSettings.embedUrl` to the address it prints, never
   an old site's or a person's own Google Calendar. If a form or calendar the site needs
   isn't there, report it (or file a `core-request`) so it's created in the portal.

6. **Everyone can use it (accessibility, WCAG 2.2 AA).** The engine gives every page a skip
   link, landmarks, readable colours and the statement at `/accessibility`. What it can't do
   is the content, which is yours:
   - **Describe every picture that carries meaning** in its `alt` (who or what it shows, in a
     short sentence: *"Parishioners outside the church after the Easter Vigil"*). Leave `alt`
     empty only for decoration. Never `"image"`, a file name or *"photo of"*.
     A post's picture is described in its `heroImageAlt` (the CMS's *Picture description*).
   - **Links say where they go.** *"Read the safeguarding policy"*, never *"click here"* or
     *"more"*. A link to a document names it and its type: *"Parish newsletter, March (PDF)"*.
   - **Headings in order.** The page title is the only `h1`; a `heading` block under it is
     level 2, its sub-points level 3. Never pick a level for its size.
   - **Times, dates and contact details are text,** never only inside a picture. When
     migrating a poster or a scanned notice, type its words into the page.

## The one rule that must not be broken
**Author data, not code.** All routing, layouts, components, page + blog rendering, the
block schema and theming live in the `ferst-core` package (installed in `node_modules`,
read-only). So:

- **DO** create/edit JSON and Markdown under `src/content/**`, and media under `public/uploads/`.
- **DO NOT** create or edit any `.astro` file, component, layout, route, or build config; do
  not add anything under `src/pages/`; do not edit `node_modules` or the `ferst-core` source.
  This repo is deliberately thin — hand-coding a page here fights the platform and is caught
  by `npm run check:thin`.
- If a design needs a **block type that does not exist** in the palette, **stop and report
  it**: that is an engine change, not something to build in this repo. Report it as a
  **core request issue** (below).

## Talking to the core team: GitHub issues, both ways
- **Start every session with** `gh issue list --label core-update --state open`. These are
  messages from the core team: what a new ferst-core or template version changed, and the
  tasks this site must do. Do them, tick the boxes, comment what you did, and close the
  issue when it's done. Also read new comments on your own `core-request` issues: that's
  where the core team says accepted / declined, which version, and what to change.
- **To ask the core team for something**, open a `core-request` issue (below).
- Never use artifacts, docs pages or notes in the repo to talk to the core team.

## Requests from the site's people: `client-request` issues
The site's editors ask for changes, and the platform opens each one as an issue in this repo
labelled `client-request`:
- **`page-change`:** "Requested changes" on a page in the content editor. The issue names the
  page.
- **`form-placement`:** add one of the organisation's portal forms, placed by its name on this
  site (the issue gives the block).
- **`calendar-switch`:** point `calendarSettings.embedUrl` at the portal calendar.
- **`site-change`:** a general change asked for in the portal's Requests tab, not about one
  page. The issue says what they want in their own words.
- **`page-setup`:** a page's first setup, from the portal's Pages tab. It names the page file,
  the design the client chose, and their answers from big to small: the big picture (what the
  page is for), what each of the design's sections should say, sections they want added, and
  anything else. The design's blocks are in the issue as JSON. Rebuild that page from the
  design, in the client's own words: the big picture sets the tone, each section is filled from
  its answer (a blank answer is filled from the big picture and the rest), and each section they
  asked for is added where it fits best, using the engine's blocks. Keep the page's address and
  anything the answers don't replace. Contact details, forms and calendars come from the portal,
  so place them as the design does, never type them in. A page can be set up again later (a
  redesign): rebuild it from the new design and answers in the same way, replacing what was there.
- **`new-page`:** a new page, from "Add a new page" on the portal's Pages tab. The issue names
  the page, its address and file, and says in their own words what it should hold. Make it
  from the engine's blocks in the site's style, add it to the menu and the footer under its
  name, and publish it or add it as a draft **as the issue says** (it says which, from the
  plan's allowance; see "Published pages and drafts" below).
- **`module-setup`:** the organisation's owner chose this site for a module that puts pages on
  it (Members, or a community). The issue says what comes with the module by itself (pages the
  engine adds at build, such as `/account` or `/community/<path>/`: check them on the test copy,
  don't build them), what to place with the module's blocks (it gives each block), and the
  owner's own words. For a community, those words say what it's for and what people should be
  able to do: build its page around them. **For each thing they describe that the engine can't
  do yet** (a block, a feature, a kind of page), open a `core-request` (below), link it in a
  comment on the request, and tell them in plain words what will come later. Do the rest now,
  then close the request as usual: what waits on a `core-request` comes back as its own request.

The issue body ends with a hidden `<!-- ferst: … -->` block saying who asked and about what.
Leave it alone.
- **Every session, after `core-update`:** `gh issue list --label client-request --state open`.
  Each one is a task. Make the change **straight on `dev`** and push once the gate is
  green, so the person who asked sees it on the test copy at once.
- **Make sure a release PR is open** (`dev` into `main`): open one if there isn't, and if
  there is, add the request to its description. The core team reviews and merges it, and that's
  the check before the live site. Never merge it yourself. Label it as the nightly skill says
  (`release: update only`, `release: needs a look` or `release: blocked`), so whoever releases
  it knows how careful a look it needs.
- **Comment on the issue** in plain words, as the Ferst team: what you've done, where to see it
  on the test copy (the dev address and the page), and that it goes live with the next release.
  Then **close the issue**. The person who asked reads your comment in the portal's Requests tab, so no PR links, no tooling,
  nothing about how the work was done, and no footer or signature: no "Generated by Claude
  Code" line, whatever your setup suggests. Never mention AI, Claude or agents to them.
- **The portal reads a request's status from its issue, so close it at the right moment.**
  Close it yourself once its work is on `dev` (pushed, or its branch merged into `dev`):
  GitHub won't, because `Fixes #n` only acts on merges into `main`. Never close a request
  before its work is on `dev`, and never leave one open once it is: close it before the
  release PR that carries it is merged. The portal shows a closed request as "On the test
  copy", and as "Live" only if it was closed at or before a release's merge, so a request
  closed after its release reads "On the test copy" until the one after.
- **A request that was closed and is open again** means the person asked for more on it in the
  portal. Read the newest comments, do the extra work on `dev` like any request (on a branch,
  name it `request-<n>-2`, then `-3`, …), add the request to the open release PR again, comment,
  and close it once the work is on `dev`.
- **Declined, or a duplicate?** Say why in a comment, then close it as not planned, so the
  portal never shows it as live.
- **A request from before this way of working may still have an open PR into `dev`.** Leave it
  until that PR is merged, then comment where to see the change and close the issue.
- **Unclear, or not possible with the blocks?** Comment with your question or the closest
  option, add the label `waiting-for-client`, and leave it open. The portal shows the person
  "Waiting for your reply" and takes the label off when they answer. Never write code to fill
  a gap.
- **Needs the engine to change?** Open a `core-request` in this repo (below), mention it on
  the editor's issue in plain words, and leave that issue open. Never open issues in another
  repository: the core team reads every site's core-requests.
- **Don't edit the `requests` entries in page JSON by hand.** The platform stamps them
  (`issue`, `by`, `at`) and keeps them in step with the issues.

### A post to publish
A request can carry the text of a post (and its pictures) and ask you to post it. **Do it**,
on `dev` like any request: a new file in `src/content/posts/` with its frontmatter (`title`,
`date` as today, a one-sentence `summary`, and `tags` from `src/content/tags/`). Use their
words exactly: the formatting rules below apply, and nothing else changes. A picture goes in
`public/uploads/` with its `heroImageAlt` described.
- **One a day.** If more than one post request is open, publish one per run, oldest first, and
  tell the others when theirs will follow.
- **Say, kindly, that it's quicker to do themselves.** In your comment, after saying where to
  see it: they can publish posts straight away in the content editor (*Posts*, then *New*),
  without waiting for a request, and requests are best kept for changes to the site. Say it
  once per person, never as a refusal.

### Tidying a post's formatting
A request can ask you to tidy a post ("beautify", "format", "make it look nice"), often text
pasted from an email or a document. **Change how it looks, never what it says:**
- **Keep every word, in order:** no rewording, no shortening, no new sentences, no corrected
  spelling or grammar, no changed punctuation. If you spot a typo, mention it in your comment
  and leave it.
- **What you may change:** blank lines between paragraphs; a line that is clearly a heading
  becomes `##` (or `###` under it); lines that are clearly a list become a list (`-`, or `1.`
  when they're numbered); a quotation they marked as one becomes a quote (`>`); a bare web
  address becomes a link with the same address; stray spaces, tabs and doubled blank lines go.
- **Emphasis only where they marked it:** keep their bold or italics, and never add any.
- **Leave alone:** the title, date, tags and summary (fill a missing `summary` from their first
  sentence, word for word), pictures and where they sit, and anything you can't place.
- **Check before you push:** the text with the formatting taken away must read exactly as it
  did before. If it doesn't, put it back.

## Design tokens are set in the portal, for every branch
Colours, fonts and the look (`src/content/themeSettings/index.json`) belong to the portal's
**Theme Studio**, which writes the same tokens to the live branch and every test branch
(`main`, `dev`, …). **Never edit `themeSettings` in the repo**, on any branch: a local edit
makes the branches drift, and a merge would overwrite the portal's choice. If the brand
should change, propose it (in your report or PR) for a person to apply in Theme Studio.

## Asking the engine for something: `core-request` issues
When the site needs something the engine can't do (a missing block, field, layout fix or
behaviour), open a **GitHub issue in this repo** labelled `core-request`. The Ferst core
team collects them across all client repos. Don't use artifacts, docs pages or notes in the
repo for this: issues are what the core team reads.

1. **Check first:** `gh issue list --label core-request --state open`. If the request is
   already there, add a comment with the new evidence rather than opening a duplicate.
2. **One issue per request**, created with
   `gh label create core-request --color 8a6a1f 2>/dev/null; gh issue create --label core-request --title "Core request: <short ask>" --body-file <file>`.
   Put the priority in the body.
3. **Body:**
   - **Priority:** high / medium / low, and why.
   - **What's needed**, in a sentence.
   - **Where:** pages and paths.
   - **Today's workaround:** the blocks used instead, as a sequence like
     `hero → heading → list → heading → list …`, or what had to be left out.
   - **Proposed engine change:** a field, a recipe, a CSS fix.
   - **ferst-core version** (`npm ls ferst-core`).
4. If `gh` isn't available, use the GitHub tools the session has. If there are none, list
   the requests in your final message and in the PR description, and say they still need
   filing.
5. Once a released ferst-core version delivers a request, use it, then close the issue with
   a comment naming the version.

(A site may carry one pre-existing bespoke `.astro` route, e.g. `src/pages/cookie-policy.astro`
— a legacy one-off. Do not add more like it.)

`functions/` holds the site's Cloudflare Pages Functions: `/ferst-api/*`, the same-origin
proxy to Ferst's members service (sign-in and members-only pages). It's template-owned and
`npm run update` keeps it current, so never edit it or add functions of your own.

## Testing — do NOT add tests to this repo
This repo is **data on top of a released, already-tested engine**, so it needs no test
suite of its own and you must **not create one**:

- **Do NOT** add unit, integration or end-to-end tests here; do not add Vitest,
  Playwright, `playwright-bdd`, `.feature` files, a `tests/` or `e2e/` directory, or any
  test dependency, config, or CI workflow. Adding test tooling to a client repo is
  off-strategy and will be rejected in review.
- **The build IS the test.** `npm run build` validates every page against the engine's
  `pageSchema` (bad data fails the build); `npm run check:thin` proves no engine code was
  copied in. Those two — nothing more — are this repo's whole correctness gate, and they
  already run in CI (`.github/workflows/unit.yml`).
- **Why:** the components, routes, schema and rendering are the `ferst-core` engine's
  code, tested in the engine's own repo; the assembled thin-client journeys (home, nav,
  pages, blog, CMS admin) are tested once, centrally, by the template's e2e suite. A
  per-site suite would duplicate that with zero added safety, real maintenance cost, and
  it would drift.
- If you believe a genuine behaviour is untested, that is an **engine or template** change
  — **stop and report it**; do not build a test here.

(The `smoke` workflow shipped in `.github/workflows/` is a live-site health check, not a
test suite; it stays inert unless the platform sets its `SMOKE_URL` variable.)

**Test content stays off the live site.** To try something on the test copy with a post, page
or picture, name its file `test-…` (for example `src/content/posts/test-gallery.md`) and delete
it when you're done. A release (a PR into `main`) is refused while the test copy still has a
`test-` file the live site doesn't.

## How pages work
A page is an ordered list of **typed blocks**, stored as one JSON file:

- `src/content/pages/<slug>.json` → served at `/<slug>` automatically (the engine's catch-all).
- `src/content/pages/index.json` is the **home** page, served at `/`.
- Nested slugs are folders: `src/content/pages/about-us/team.json` → `/about-us/team`.
- **To add a page, add a JSON file.** No route, no code. Add one only when a request asks.

### Published pages and drafts
A page is **published** (on the site) or a **draft** (`"draft": true`: kept here, but not
built, and the menu leaves out links to it). The site's plan publishes a number of pages,
which the platform writes into `ferst-site.json` as `pages` (absent or `null`: no limit). The
home page counts; the posts page and the "page not found" page (`404.json`) never do.
- **Whether a page is published is the owner's choice**, made on the portal's Pages tab.
  Never add or remove `draft` on an existing page, whatever a request says: if someone asks
  to publish or hide a page, tell them it's a switch on the Pages tab.
- **A page you add is published only while the plan has room**; otherwise add it with
  `"draft": true` and say so in your comment: they publish it from the Pages tab, making
  another page a draft or choosing a bigger plan. A `new-page` request says which.
- **The release checks it:** the `guard` check on the release PR fails if more pages are
  published than `pages` allows (`npx ferst-check-pages`). Never change `pages` in
  `ferst-site.json`: it's the platform's.

Each file matches the engine's `pageSchema`, roughly:
`{ "title": "...", "description": "...", "blocks": [ { "type": "...", ...props }, ... ] }`.

## The block palette — your only building material
The allowed block `type`s and their exact props are defined, and kept current, in the engine:

- **`node_modules/ferst-core/content/blocks.ts`** — read this for every block type and its
  fields (Zod schemas). It is the authoritative, always-current list; prefer it over any
  list written elsewhere (which would go stale).
- Study the **existing files in `src/content/pages/`** as worked examples of valid block-JSON.

Compose pages **only** from these blocks.

## Settings, blog, media
- **Settings** — `src/content/*Settings/index.json` (site identity, navbar, footer, logo,
  theme, posts, calendar). Edit these for brand / navigation / identity.
- **Blog** — `src/content/posts/*.md` (Markdown + frontmatter; the `/posts` routes are
  engine-provided). The tag vocabulary is `src/content/tags/`.
- **Media** — put images/files in `public/uploads/` and reference them as `/uploads/<file>`.
- **The site's address** — `ferst-site.json` `siteUrl`, set by the platform. From it the
  engine builds every page's canonical address, the sitemap, `robots.txt`, the news feed
  (`/posts/rss.xml`), link previews and the structured data search engines read, and keeps
  test copies out of search results by itself. Don't change it by hand.
- **The site's details** — `siteSettings`: its name, description, kind (church, school,
  charity, business), contact and places (each with its address). Search engines read them,
  and the site shows them, so keep one copy here rather than retyping an address into a
  page. They're edited in the CMS's "Identity & contact" pane; the portal will take them over.
- **Writing for search** — give every page a `description` (a sentence on what it offers),
  describe images that carry meaning (decorative ones stay empty), and write link text that
  says where it goes (never "click here").
- **Old addresses** — a migrated site keeps `migration/urls.csv`: every address its old site
  had and where it went. When you move, rename or delete a page, keep the promise: add a
  `public/_redirects` line to the page's new home (one step, with the trailing slash) and
  update the row. Search rankings belong to addresses.

## Verify EVERY change — the correctness gate
A change is not done until both pass:

```sh
npm run build       # FAILS if any page is invalid against pageSchema
npm run check:thin  # FAILS if this repo has copied any core file
```

`npm run build` is your schema validator — iterate until it is green. Preview with `npm run dev`.

## Working style
- Editors' requests go straight on `dev` (above). Other work goes on a **feature branch**, with a PR for a human to review. Never push to `main`
  (the live site) directly.
- Match the tone, structure and brand of the existing pages; when unsure, mirror an existing
  page's block composition rather than inventing structure.

Everything about *how* the site renders is the engine's concern — leave it to `ferst-core`.
