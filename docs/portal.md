# Portal

The developer and designer portal of Pictarel lives in `site/`. It is a static site: no server, no database, no account, no tracking. It is **not deployed**: the repository is private and publishing is a release decision.

## Review it locally

Any machine with Node.js 22.23.4 or later:

```sh
cd site
npm ci
npm run build          # dist/, base /icons/ as on GitHub Pages
npm run serve          # http://localhost:4321/icons/
```

On a workstation that must not run builds, build on the dev machine and forward the port:

```sh
ssh -L 4321:localhost:4321 <dev-host> "cd <checkout>/site && npm ci && npm run build && node scripts/serve.mjs dist"
# then open http://localhost:4321/icons/
```

The CI run of every pull request also attaches the screenshots, the Playwright report and the measurements as the `portal-reports` artifact.

Other commands, from `site/`:

| Command | Does |
|---|---|
| `npm run test:unit` | search ranking, renderer compared with every master, snippets, sanitizing, interface strings (Node, no browser) |
| `npm run audit` | audits `dist/` (see Security) |
| `npm run test:e2e` | user journeys and axe in Chromium, Firefox and WebKit, desktop and mobile |
| `npm run screens` | screenshots at 1440×900, 1280×633 and 390×844, light and dark, into `screens/` |
| `npm run measure` | load, LCP, CLS, search time and data sizes against a running `serve` |

For a custom domain at the root: `PICTAREL_SITE=https://example.org PICTAREL_BASE=/ npm run build`.

## Architecture

- **Astro 7, static output**, no client framework: pages are HTML, enhanced by three small modules (catalog, playground, chrome). Astro telemetry is disabled by the build script (`scripts/astro.mjs`) and in CI.
- **One source of data.** `src/lib/data.mjs` calls `@pictarel/core` (`loadRegistry`, `buildDistribution`) at build time: the same generator as `@pictarel/svg`. The site keeps no catalog of its own; component names come from `componentName`, rendering from `layerAttributes`, the functions every framework package embeds.
- **Routes.** English at the root, French under `fr/` (same paths). Home and catalog, `icon/<name>/` for each of the 1 252 icons, `docs/` (SVG, React, Vue, Svelte, roadmap), `guide/`, `changelog/`, `contribute/`, a bilingual `404.html`.
- **Data endpoints** generated at build time: `data/catalog.json` (search index, no geometry), `data/geometry/<family>.json` (compact layers per family), `svg/<name>.svg` (the master, byte for byte).
- **Progressive enhancement.** Every tile is a link to its icon page and the first 40 tiles are painted in the HTML; without JavaScript the catalog still navigates. The script adds search, filters, keyboard navigation and the inspector.
- **Loading.** The search index is fetched after first paint (on focus of the search field or when idle); geometry is fetched per family when tiles approach the viewport. Measured on the home page, fewer than 10 family files load before any scroll.
- **URL state.** `?q=`, `?family=`, `?variant=` and `?icon=` on the catalog; `?size=`, `?color=`, `?accent=`, `?bold=1` on icon pages. Every view can be shared.
- **Search.** Accent-insensitive, over identifiers, English and French labels, keywords, synonyms, meanings, family names and related concepts. Ranking: exact identifier or concept, exact label, identifier prefix, label prefix, exact keyword, word prefixes, then full text. Default drawings come before their variants at equal relevance.
- **Repository documents** (`CHANGELOG.md`, `CONTRIBUTING.md`, `docs/svg-contract.md`, `docs/icon-guide.md`) are rendered from the repository through a content collection; relative links are mapped to portal pages or to the repository (`src/lib/repo-links.mjs`).

## Playground rules

- Controls exist only for what the drawing supports: the accent control only on icons with `data-kz-tone="accent"` layers (1 058), the bold switch only on the 10 icons allowed by the collection rules.
- "Download master" and the "Master SVG" tab serve the canonical file. "SVG" and "Download customized SVG" are generated from the same layers with the settings and are labeled as not the master.
- Colors are accepted only as `#rgb` or `#rrggbb`, sizes only between 8 and 512; the URL is validated the same way. SVG is built from numeric layers with DOM APIs, never from user markup.

## Accessibility

Skip link, landmarks, one `h1` per page, visible focus, keyboard support for every control (grid with roving tab stop and arrow keys, listbox with arrows, Home, End, Escape, tabs with arrows, `/` to search), accessible names on icon-only buttons, decorative icons hidden, live announcements for result counts and copy actions, `prefers-reduced-motion` and `prefers-color-scheme` honored. axe (WCAG 2.2 A and AA rules) runs on five pages in both themes in the three engines, with no violation.

## Security and privacy

- No third-party request: fonts are bundled (Inter, Instrument Serif, IBM Plex Mono, Latin subsets), no CDN, no analytics, no cookie. The only storage is the theme choice in `localStorage`.
- `scripts/audit-build.mjs` fails the build output on: unexpected file types or source maps, private project names, analytics or telemetry endpoints, any external script, stylesheet, image, frame or fetch, any private resource found by `tools/audit/private-resources.mjs`, a served master differing from the distribution, or an internal link that does not resolve under the base path.
- JSON embedded in pages escapes `<`; SVG previews use `createElementNS` and attribute setters only.
- Every page carries a Content Security Policy in a `<meta>` element: `default-src 'none'`, scripts only from the site or by SHA-256 hash, styles from the site or by hash, no inline style attribute, `base-uri 'none'`, `form-action 'none'`. Colors chosen in the playground go through the CSSOM. A `<meta>` policy cannot set `frame-ancestors`; the production server sends it as a response header ([hosting.md](hosting.md)); GitHub Pages cannot.
- Repository Markdown rendered in the documentation passes through a sanitizer: no raw HTML, no script, style, frame, form or embedded media, no event handler or inline style, links limited to http(s), `mailto:`, anchors and relative paths.
- The audit also checks the policy on every page, that every inline script is hashed in it, the absence of inline handlers, script URLs and embedding elements, and that `sitemap.xml` lists exactly the indexable pages.
- Public metadata: canonical URL, language alternates, Open Graph and a summary card on every page, `sitemap.xml`, `robots.txt`, all derived from `PICTAREL_SITE` and `PICTAREL_BASE`, so a future custom domain needs only those two values. No social image yet: none was drawn, and none is invented.

## Measurements

Built and measured on the dev machine (Linux aarch64, Node 24.24, Chromium from Playwright 1.65), served locally without compression, median of 5 runs, 2026-12-11.

| Metric | Value |
|---|---|
| Build (3 830 files, both languages) | 8 s, 0.6 GB peak memory |
| JavaScript before interaction | 2 modules, 4.7 KB gzip (11.4 KB raw) |
| Home HTML | 563 KB raw, 40 KB gzip, 32 KB brotli (1 252 tile links) |
| LCP | 180 ms |
| CLS | 0.0015 |
| Typing to first ranked result | 79 ms (60 ms of it is the input debounce) |
| Search index `data/catalog.json` | 327 KB raw, 96 KB gzip, 81 KB brotli |
| Geometry, all 37 families | 230 KB raw, 88 KB gzip; largest family 20 KB raw, 6.9 KB gzip |
| One query in Node, whole catalog | under 16 ms (unit test budget) |

The home page HTML carries every tile so the catalog works without JavaScript and is indexable; at several thousand icons, the next step is to paginate the server-rendered list per family and keep the index-driven search.

## Limitations

- **Art direction coverage.** The Figma file has one page with two desktop frames (catalog light, catalog dark). Mobile layouts, icon pages, documentation pages and the 404 page were derived from those tokens and components; nothing else was invented, but they were not drawn by the art director.
- **Inter** is used because the art direction specifies it, with Instrument Serif for display and IBM Plex Mono for code.
- **Generated mirrors** (`redo`, `refresh-sync-ccw`) show proposed bilingual labels of their own ("Redo", "Refresh, counterclockwise"), pending owner approval, and stay marked as generated mirrors.
- **Repository documents are English only**; French pages show them with a notice. The interface and all catalog texts are complete in French.
- For many concepts the usage note repeats the meaning in both languages (catalog data); the icon page shows the usage only when it differs.
- `npm install` lines in the documentation show future commands: the packages are private.
- Not tested: real screen readers (NVDA, VoiceOver), Safari on a physical iPhone (WebKit engine only), and slow networks.
- The measurements above are laboratory figures on one machine, not guarantees for real devices or networks.
- **Firefox on CI runners** takes 15 to 20 s to become responsive on the catalog page, against 0.5 to 1.2 s for the same build elsewhere; cause not identified, tracked in issue #5 (see `docs/infrastructure.md`). The longer test budget is a mitigation, not a fix.

## Hosting

The portal is hosted on the project's own production server: built, audited and precompressed in CI, then switched atomically by `.github/workflows/portal-server.yml` (manual only; `deploy` and `rollback` need an explicit release decision). HTTPS, cache rules, security headers (including `frame-ancestors`, which a `<meta>` policy cannot set), logs, monitoring and rollback: see [hosting.md](hosting.md).

## GitHub Pages (alternative)

`.github/workflows/pages.yml` runs only by hand (`workflow_dispatch`). By default it builds, audits and stores the site as a Pages artifact; it publishes only with `deploy: true`, which requires Pages to be enabled and a public release decision. Base path and site origin are inputs, so the same workflow serves `https://pictarel.github.io/icons/` and a root custom domain. It is kept working as an alternative; nothing depends on it.
