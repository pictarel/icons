# Portal

The developer and designer portal of Pictarel lives in `site/`. It is a static site: no server, no database, no account, no tracking. Deploying a new version is a maintainers' decision ([hosting.md](hosting.md)). Its look and behavior follow one design contract, [site/DESIGN.md](../site/DESIGN.md).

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

- **Astro 7, static output**, no client framework: pages are HTML, enhanced by four small modules (catalog, playground, ink, chrome). Astro telemetry is disabled by the build script (`scripts/astro.mjs`) and in CI.
- **One source of data.** `src/lib/data.mjs` calls `@pictarel/core` (`loadRegistry`, `buildDistribution`) at build time: the same generator as `@pictarel/svg`. The site keeps no catalog of its own; component names come from `componentName`, rendering from `layerAttributes`, the functions every framework package embeds.
- **Routes.** English at the root, French under `fr/` (same paths). Home and catalog, `icon/<name>/` for each of the 1 252 icons, `docs/` (SVG, React, Vue, Svelte, roadmap), `guide/`, `changelog/`, `contribute/`, a bilingual `404.html`.
- **Data endpoints** generated at build time: `data/catalog.json` (search index, no geometry), `data/geometry/<family>.json` (compact layers per family), `svg/<name>.svg` (the master, byte for byte).
- **Progressive enhancement.** Every tile is a link to its icon page and the first 120 tiles are painted in the HTML, in one section per family; without JavaScript the catalog still navigates. The script adds search (ranked results move to one flat list), filters, keyboard navigation, the inspector and the choice of the second ink.
- **Loading.** The search index is fetched after first paint (on focus of the search field or when idle); geometry is fetched per family when tiles approach the viewport. Measured on the home page, fewer than 10 family files load before any scroll.
- **Layout cost.** Families away from the screen are skipped by the browser (`content-visibility: auto`) until they come near; the last six are always laid out, so a link to the section under the wall lands exactly on it.
- **URL state.** `?q=`, `?family=`, `?variant=` and `?icon=` on the catalog; `?size=`, `?color=`, `?accent=`, `?bold=1` on icon pages. Every view can be shared. `accent=none` is the single-ink print; without `accent` an icon page starts in the ink of the visitor.
- **Second ink.** `src/lib/inks.mjs` lists the inks; `data-ink` on the root element selects one, set before first paint by the same inline script as the theme. Code copied from the inspector or the icon page carries it.
- **Page transitions.** Cross-document view transitions, in CSS only: the drawing opened in the catalog moves to its icon page. The site ships one stylesheet (`cssCodeSplit: false`), because Chromium refuses the transition when the next page still waits for a stylesheet; `_assets/` must therefore be served with a long cache, as [hosting.md](hosting.md) does. Other browsers, and visitors who ask for reduced motion, get a plain navigation.
- **Search.** Accent-insensitive, over identifiers, English and French labels, keywords, synonyms, meanings, family names and related concepts. Ranking: exact identifier or concept, exact label, identifier prefix, label prefix, exact keyword, word prefixes, then full text. Default drawings come before their variants at equal relevance.
- **Repository documents** (`CHANGELOG.md`, `CONTRIBUTING.md`, `docs/svg-contract.md`, `docs/icon-guide.md`) are rendered from the repository through a content collection; relative links are mapped to portal pages or to the repository (`src/lib/repo-links.mjs`).

## Playground rules

- Controls exist only for what the drawing supports: the accent control only on icons with `data-kz-tone="accent"` layers (1 058), the bold switch only on the 10 icons allowed by the collection rules.
- "Download master" and the "Master SVG" tab serve the canonical file. "SVG" and "Download customized SVG" are generated from the same layers with the settings and are labeled as not the master.
- Colors are accepted only as `#rgb` or `#rrggbb`, sizes only between 8 and 512; the URL is validated the same way. SVG is built from numeric layers with DOM APIs, never from user markup.

## Accessibility

Skip link, landmarks, one `h1` per page, visible focus, keyboard support for every control (grid with roving tab stop and arrow keys, listbox with arrows, Home, End, Escape, tabs with arrows, `/` to search), accessible names on icon-only buttons, decorative icons hidden, live announcements for result counts and copy actions, `prefers-reduced-motion` and `prefers-color-scheme` honored. axe (WCAG 2.2 A and AA rules) runs on five pages in both themes in the three engines, with no violation.

## Security and privacy

- No third-party request: fonts are bundled (Special Gothic, Fragment Mono, Latin subsets), no CDN, no analytics, no cookie. The only storage is the theme and the second ink, in `localStorage`; a stored value is used only if it is in the list.
- `scripts/audit-build.mjs` fails the build output on: unexpected file types or source maps, private project names, analytics or telemetry endpoints, any external script, stylesheet, image, frame or fetch, any private resource found by `tools/audit/private-resources.mjs`, a served master differing from the distribution, or an internal link that does not resolve under the base path.
- JSON embedded in pages escapes `<`; SVG previews use `createElementNS` and attribute setters only.
- Every page carries a Content Security Policy in a `<meta>` element: `default-src 'none'`, scripts only from the site or by SHA-256 hash, styles from the site or by hash, no inline style attribute, `base-uri 'none'`, `form-action 'none'`. Colors chosen in the playground go through the CSSOM. A `<meta>` policy cannot set `frame-ancestors`; the production server sends it as a response header ([hosting.md](hosting.md)); GitHub Pages cannot.
- Repository Markdown rendered in the documentation passes through a sanitizer: no raw HTML, no script, style, frame, form or embedded media, no event handler or inline style, links limited to http(s), `mailto:`, anchors and relative paths.
- The audit also checks the policy on every page, that every inline script is hashed in it, the absence of inline handlers, script URLs and embedding elements, and that `sitemap.xml` lists exactly the indexable pages.
- Public metadata: canonical URL, language alternates, Open Graph and a summary card on every page, `sitemap.xml`, `robots.txt`, all derived from `PICTAREL_SITE` and `PICTAREL_BASE`, so a future custom domain needs only those two values. No social image yet: none was drawn, and none is invented.

## Measurements

Built and measured on the dev machine (Linux aarch64, Node 24.24, Chromium from Playwright 1.65), served locally without compression, median of 7 runs, 2026-12-22 (the machine was shared and busy).

| Metric | Value |
|---|---|
| Build (3 828 files, both languages) | about 10 s |
| JavaScript before interaction | 2 modules, 7.4 KB gzip (18.5 KB raw) |
| Fonts | 2 files, 58 KB; the interface font is preloaded |
| Home HTML | 627 KB raw, 49 KB gzip, 39 KB brotli (1 252 tile links, 120 drawings) |
| LCP | 224 ms |
| CLS | 0, also with fonts delayed by 150 ms |
| Main-thread work, phone viewport, CPU slowed 4 times | 1.1 s (2.1 s if every family were laid out) |
| Typing to first ranked result | 70 ms (60 ms of it is the input debounce) |
| Search index `data/catalog.json` | 318 KB raw, 92 KB gzip, 79 KB brotli |
| Geometry, all 37 families | 230 KB raw, 88 KB gzip; largest family 20 KB raw, 6.9 KB gzip |
| One query in Node, whole catalog | under 16 ms (unit test budget) |

The home page HTML carries every tile so the catalog works without JavaScript and is indexable; at several thousand icons, the next step is to paginate the server-rendered list per family and keep the index-driven search.

## Limitations

- **Generated mirrors** (`redo`, `refresh-sync-ccw`) show bilingual labels of their own ("Redo", "Refresh, counterclockwise") and stay marked as generated mirrors.
- **Repository documents are English only**; French pages show them with a notice. The interface and all catalog texts are complete in French.
- For many concepts the usage note repeats the meaning in both languages (catalog data); the icon page shows the usage only when it differs.
- Not tested: real screen readers (NVDA, VoiceOver), Safari on a physical iPhone (WebKit engine only), and slow networks.
- The measurements above are laboratory figures on one machine, not guarantees for real devices or networks.
- **Firefox on CI runners** takes 15 to 20 s to become responsive on the catalog page, against 0.5 to 1.2 s for the same build elsewhere; cause not identified, tracked in issue #5 (see `docs/infrastructure.md`). The longer test budget is a mitigation, not a fix.

## Hosting

The portal is hosted on the project's own production server: built, audited and precompressed in CI, then switched atomically by `.github/workflows/portal-server.yml` (manual only; `deploy` and `rollback` need an explicit release decision). HTTPS, cache rules, security headers (including `frame-ancestors`, which a `<meta>` policy cannot set), logs, monitoring and rollback: see [hosting.md](hosting.md).

## GitHub Pages (alternative)

`.github/workflows/pages.yml` runs only by hand (`workflow_dispatch`). By default it builds, audits and stores the site as a Pages artifact; it publishes only with `deploy: true`, which requires Pages to be enabled and a public release decision. Base path and site origin are inputs, so the same workflow serves `https://pictarel.github.io/icons/` and a root custom domain. It is kept working as an alternative; nothing depends on it.
