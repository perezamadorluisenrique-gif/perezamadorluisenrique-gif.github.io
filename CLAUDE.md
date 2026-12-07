# perezamadorluisenrique-gif.github.io

User site for Hidden Problems Lab: the landing page linking the three apps, and
`.well-known/assetlinks.json` for the Android TWAs.
Live: https://perezamadorluisenrique-gif.github.io/
Also hosts `plugin-inspector/`, the public Obsidian Plugin Inspector (any community plugin's
downloads, rank, version chart, similar plugins, release health check; `?q=<id-or-owner/repo>` deep links):
https://perezamadorluisenrique-gif.github.io/plugin-inspector/
General rules: the owner's Claude project instructions. This file adds only what is specific to this repo.

## Commands
| Job | Command |
|---|---|
| Tests | `npm test` |
| Serve | `npm start` (:8080) |
| Catalog (one page per free product, sitemap, robots; reads each repo's README and manifest) | `node catalog/build.mjs --out /tmp/site [--local <dir with the clones>]` |
| Live demos (bundles of five plugins' pure logic, committed; rebuild when a plugin's logic changes; needs `npx esbuild`) | `node catalog/demos/build.mjs --from <folder with the clones>` |
| Inspector CLI (same checks, on a local folder or owner/repo; exit 1 on fail) | `node plugin-inspector/cli.js <folder\|owner/repo> [--json] [--offline]` |
| Static plugin pages (top 2,000 of the directory at `/plugin-inspector/p/<id>/`, index, `p/sitemap.xml`, a `Sitemap:` line added to `robots.txt`, plus the "how to tell if an Obsidian plugin is abandoned" guide at `/plugin-inspector/abandoned/` and `/plugin-inspector/es/abandonados/` (`plugin-inspector/abandoned.mjs`, client `abandoned.js`, opt-out list `optout.json`; reads `archived` for 100 repositories from the GitHub API with `GITHUB_TOKEN`); run after `catalog/build.mjs` in the same `_site`; validates every page and exits 1 on a problem; facts only, never "safe/unsafe") | `node plugin-inspector/pages.mjs --out /tmp/site [--limit n] [--no-guide]` |
| IndexNow ping (Bing, Yandex, Seznam, Naver) for every URL in the site's sitemaps, or only the new ones with `--prev <file of the URLs listed before>`; never fails a deploy | `node plugin-inspector/indexnow.mjs --site _site [--prev f] [--dry-run]` |
| Health badges (one shields.io JSON per directory plugin; ~1 min for 10,000; daily deploy runs it) | `node plugin-inspector/badges.js --out <dir> [--limit n]` |

## Rules
- Public repo: never add a `Claude-Session:` trailer or any claude.ai link to commits, PR titles or PR bodies. This rule beats the default attribution guidance.
- Same Pill never identifies a pill ("confirm with your pharmacist"); RecallRadar never calls a product safe; Cert Radar dates come from public CT logs.
- `assetlinks.json` lists only the three package ids in the test, each with both SHA-256 fingerprints (Play app signing key and upload key). A wrong file breaks every installed Android app's full-screen mode.
- Plugin Inspector: logic only in `plugin-inspector/inspect.js` (tested under Node in `test/plugin-inspector.test.js`), the page only fetches and renders; external text goes in with `textContent`, never `innerHTML`. Keep its checks in step with `obsidian-dev/tools/doctor` and `tools/release/review-lint.mjs`.

## Catalog
- `/catalog/` is generated, never committed: `catalog/products.json` lists the products, `catalog/build.mjs` writes pages, `sitemap.xml` and `robots.txt` into `_site` on every deploy and daily (`schedule` in `pages.yml`), so a release shows up within a day. A new product is one line in `products.json`; `optional: true` skips it until it exists (the three pending WordPress plugins).
- Video: `catalog/video/<slug>.mp4` (real Obsidian captures, committed) wins; else a README GIF becomes MP4; else the README's first image. Pro and prices never appear there.
- The build validates every page (title, description, one h1, OG, alt, JSON-LD, canonical in the sitemap) and exits 1 on a problem.

- Live demos: `/catalog/<slug>/demo/` (and `/es/`) for typography-as-you-type, section-numbering, spreadsheet-to-table, text-format and folder-counts. `catalog/demos/src/<slug>.ts` is the entry, `catalog/demos/<slug>.js` the committed bundle (header names the plugin commit, `sources.json` records it), `catalog/demos.mjs` the pages. Free features only, text in with `textContent`, no network calls; `test/demos.test.js` guards it. Update Radar is not demoed (needs live directory data).
- Alternative pages: `catalog/alternatives.json` lists `{slug, ours, rival}`; `catalog/alternatives.mjs` renders `/catalog/alternatives/<slug>/` and `/catalog/es/alternativas/<slug>/` from the Obsidian directory files only (numbers and dates are never typed by hand; `test/alternatives.test.js` fails on any number outside the facts). Entries with `"kind": "wordpress"` (`catalog/wp-alternatives.mjs`) take their numbers from the wordpress.org plugin API instead (`test/alternatives.test.js` checks them too); their feature rows only restate what each plugin says in its own wordpress.org listing. Neutral tone; if the rival's author asks, remove their entry. Spanish pages translate the frame only, product text stays English (`lang="en"`).
- Every product page also has `/catalog/es/<slug>/` and a "From the same author" block (`SAME_AUTHOR` in `catalog/build.mjs`).

## Traps
- IndexNow: the key is the 32-hex `<key>.txt` file in the repo root (its content is its own name; `pages.yml` copies it into `_site` and pings after the deploy). Google does not use IndexNow: for Google the site still has to be added in Search Console and its sitemap submitted (a task for Enrique). Never rename or delete the key file without changing `pages.yml`.
- The guide page has the only scripts allowed on the Inspector's static pages (`inspect.js`, `abandoned.js`); its figures come from the data and a test fails on a number that is not in it. Wording stays factual: "a prompt to look, not a verdict".
- Never add a folder named after an app repo: the project site at that path wins.
- Keep `.nojekyll`, or Pages stops serving `.well-known`.
- A new top-level folder must also go in the deploy job's `cp` line in `.github/workflows/pages.yml`, or it is never published.
- The sandbox can't reach github.io; the workflow's `live` job is the probe, WebFetch the page.
