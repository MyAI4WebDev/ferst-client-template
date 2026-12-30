# Publishing your site yourself

If Ferst hosts your site (a **managed** site), you don't need this page: we build and publish
it for you, and it goes live when you release it from the portal.

If you host it yourself, these are the steps. Ferst gives the site its editor (the CMS at
`/admin`), its pages and its modules; publishing it is yours.

## The two copies

| Copy | Branch | Who sees it |
|---|---|---|
| Live site | `main` (or `master`, if that's what your repository uses) | your visitors |
| Test copy | `dev` | you and your editors, to try changes first |

Edits made in the editor at each address are saved to that copy's branch. A change on the test
copy reaches the live site when you merge `dev` into the live branch with a pull request.

**Where the site is.** It's the folder that holds this `docs/` folder and `ferst-site.json`.
If `ferst-site.json` has a `repoRoot`, the site sits in that folder of a larger repository;
otherwise it's the whole repository.

## With Cloudflare Pages (what we use)

1. In Cloudflare, go to **Workers & Pages → Create → Pages → Connect to Git** and choose this
   repository.
2. Build settings:
   - Production branch: your live branch (`main` or `master`)
   - Framework preset: Astro (or none)
   - Build command: `npm run build`
   - Build output directory: `dist`
   - Root directory: the `repoRoot` from `ferst-site.json`, or leave it empty for a whole repository
3. Environment variables (Production and Preview):
   - `NODE_VERSION` = `20`
   - `GITHUB_REPOSITORY` = the repository as `owner/name` (the editor saves to this repository)
4. Under **Settings → Builds → Branch control**, build previews for `dev` only. For a site in a
   folder, set **Build watch paths** to include only `<repoRoot>/*`, so changes elsewhere in the
   repository don't rebuild the site.
5. Save and deploy. Cloudflare gives the live site an address like `your-site.pages.dev` (add
   your own domain under **Custom domains**), and the test copy `dev.your-site.pages.dev`.

## Then tell Ferst where it is

In the [Ferst portal](https://portal.ferst.co.uk), open the site's **Settings**:

- **Address**: the live site's address. Until it's set, the editor can't sign in there.
- **Test copy address**: the `dev` address, so edits made there save to `dev`.

## Any other host

Build from git with Node 20: `npm install`, then `npm run build` in the site's folder, and
serve `dist`. Set `GITHUB_REPOSITORY` to the repository as `owner/name`, and `CF_PAGES_BRANCH`
to the branch being built (the editor uses it to save to the right copy). Server routes in
`functions/` need Cloudflare Pages Functions; without them the site works, but forms that post
to them won't.
