<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

- Render every public page from its captured live-site markup in `src/data/live/<slug>.json` through `LivePageView`, because the user wants the pages to match jackofclicks.com exactly; do not hand-restyle sections.
- Keep the live theme styles as static files in `public/assets/live/` (base, theme) linked from inside each page's markup in source order, because the cascade order between theme and per-page rules must match the source; Tailwind preflight stays off so it cannot reset them.
- Keep all site motion in the `public/assets/live/` site script (the source theme's scripts plus a small page-builder shim and starter), loaded once by `useLiveScripts` from `LIVE_SCRIPT`, so interactions stay identical to the source; internal links stay plain anchors because the scripts initialise per full page load.
- Files in `public/assets/live/` are named `<name>.<first 8 hex of sha256>.<ext>` because hosting tells browsers to keep everything under `/assets/` for a year; after editing one, rename it to its new hash and update every reference (page markup, `LIVE_SCRIPT`) — the page tests fail on a stale name.
- Each page loads its web fonts with one combined Google Fonts link and names every icon-only link with `aria-label`; captured `<img>` tags carry their intrinsic `width` and `height`. Re-apply all three if a page is recaptured.
- Set the per-page body classes from loader data in the root shell, because the theme styles pages through body classes.
- Store images and fonts as Lovable assets and reference their URLs in the captured markup and CSS; keep WordPress PHP, admin and account records out of the project.
- Replace logo images in every captured page variant together, preserving intrinsic aspect ratio; keep the favicon as a square file in public so browsers load it directly.
- Contact forms submit through a validated server function, store enquiries privately in `contact_submissions`, and notify the project owner; exact custom recipients require a verified sending domain. The same server function then appends the enquiry to the leads Google Sheet through `src/lib/lead-sheet.server.ts` (connector gateway, values written RAW so visitor text never runs as a formula); a sheet failure is logged and never fails the submission, because the row is already stored.
- Apply requested public-name changes directly to captured page text and metadata, preserving asset URLs and external destinations so renaming cannot break images or invent social accounts.
- The footer About link goes to `/about-us`; footer links to homepage sections use `/#team`, `/#contact`, whose ids are added to the section containers in `src/data/live/index.json`; re-add them if the homepage is recaptured, because all 40 page footers depend on them.

- Apply brand-blue updates to both shared live stylesheets and captured per-page CSS/SVG colors, including RGB tokens, preserving alpha and non-blue colors so the source cascade cannot restore old blues.
- Per-page search extras (`canonical`, `hreflang`, `jsonLd`) are optional fields in the page JSON emitted by `liveHead`, so SEO edits stay with the page data and survive without touching routes; re-apply them and any rewritten body text if that page is recaptured.
- The sitemap is served by `src/routes/sitemap[.]xml.ts` from the page files in `src/data/live/` via `livePagePaths`, so new captured pages are listed automatically; every route sets `staticData.sitemap`, and duplicate captures go in that file's `DUPLICATE_PATHS`.
- Moved or renamed public addresses keep a small route that permanently redirects to the new page (see `src/routes/about.tsx`), with `staticData.sitemap: false`, so old links never show "not found".
- Owner-only tools live under `src/routes/_authenticated/` and render inside `.app-shell`, which carries its own small reset and brand tokens in `src/styles.css`, because the public pages get their reset from the live theme and Tailwind preflight is off.
- Who may use owner tools is decided in the database: the `owner_emails` table plus `claim_owner_role()`, which grants or removes the `admin` role in `user_roles` for the signed-in caller; server code calls it before any owner action and never trusts the browser. Change access by editing `owner_emails` rows.
- The SEO advisor's model call lives in `src/lib/seo-advisor.server.ts` and is streamed to the browser by `src/routes/api/seo-advisor.ts`, which checks the caller's bearer token and owner access itself; keep the model call streaming so long answers do not hit the request time limit.
- Pages written for this project rather than captured (the three `digital-marketing-agency-*` market pages) reuse the header, banner and footer shell of `services__wikipedia-page-creation.json` with only the article body, banner label and intro replaced, so they stay visually identical to captured pages; `public/llms.txt` lists the key pages for AI assistants and is updated when service or market pages change.
- The Case Studies page body (`.jc-cases` in `case-studies.json`, styled in `src/styles.css`, filtered by CSS `:has()` on radio chips) is written for this project; re-apply it if the page is recaptured, and keep every figure on a card traceable to its linked page or to owner-supplied results, never naming a client the owner marked confidential — playbook cards carry no results.
- Addresses from the old site, trailing slashes and leftover query values are sent permanently to the current page by `permanentLocation` in `src/lib/legacy-redirects.ts`, run for every request in `src/start.ts`; add retired addresses there, so links in the captured markup never need a route of their own.
- Every captured page gets a self-address tag from `liveHead` (its `canonical` field overrides it, used to point a duplicate capture at the original) and needs a non-empty `description`; the page tests fail on a missing description or a link to a page that does not exist.
- Routes load pages with `loadLivePageMeta`, which keeps the markup out of route data (it is read on the server through `liveHtml`), because route data is repeated inside the document and would send every page twice; the browser never rewrites the markup after the first paint, since the site script has attached to it.
- The site script is built from the source theme's scripts minus the parts no page uses (countdown/Snap.svg, parallax-background and the old TweenMax) and minified; before a recaptured page relies on one of those, add it back. Images over ~30 KB are re-encoded as WebP at no more than twice their shown width, with pointers in `src/assets/optimized/`; soft translucent background textures are halved in size instead, because lowering their transparency quality causes visible banding. Images that sit more than 1.5 screens down on both desktop and phone carry `loading="lazy"`; re-apply after a recapture. The Font Awesome Brands, Font Awesome Solid and Bootstrap icon fonts are cut down to the icon codes the stylesheets use (pointers in `src/assets/optimized/*.subset.woff2.asset.json`); before adding a new icon from those sets, rebuild the subset with its code, or the icon shows as an empty box.
