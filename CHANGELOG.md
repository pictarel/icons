# Changelog

All notable changes are documented here. The project follows [Semantic Versioning](https://semver.org/) for its public surface (identifiers, node format, distribution paths, metadata schemas).

## [0.1.0] - first public version

Registre, the first collection: 1 250 masters for 1 240 concepts and 2 generated mirrors, with labels, usage notes and keywords in English and French. Four packages under MIT: `@pictarel/svg`, `@pictarel/react` (React 18.2+ and 19), `@pictarel/vue` (Vue 3.3+) and `@pictarel/svelte` (Svelte 5). The public API may still change before 1.0 ([docs/policies.md](docs/policies.md)).

### Changed

- The icons, components and metadata are those of 0.1.0-rc.4; package READMEs, the repository README and the portal describe a published version.

### Fixed

- Release tooling: the bootstrap script accepts a relative `-Dir`, and waits up to ten minutes for npm to serve a new package; the publish job has more time for the same reason.

## [0.1.0-rc.4] - release candidate, bootstrap of the npm packages

### Changed

- **License adopted**: MIT for code, drawings and metadata ([LICENSE](LICENSE), notice `Copyright (c) 2026 Pictarel`, the project's name); the name and logo follow [TRADEMARKS.md](TRADEMARKS.md); contributions carry a DCO sign-off. `@pictarel/svg`, `react`, `vue` and `svelte` are public packages under MIT, each shipping the license; `@pictarel/core` stays private.
- The repository check accepts two states only, the same for every distribution package: private and `UNLICENSED`, or public, MIT and shipping a `LICENSE` identical to the repository's. The publication gate stays closed until the owners date every legal condition of `docs/legal/status.json` (rights to license, generation tools, MIT scope and notice, name policy, DCO).
- Provenance page completed: sources of the 1 250 masters, the method every drawing goes through, third-party material ([docs/provenance.md](docs/provenance.md)); licensing page rewritten for the adopted license ([docs/licensing.md](docs/licensing.md)).

## [0.1.0-rc.3] - release candidate, not published

### Changed

- **French wording decided by the owners** (proposals of the 2026-12-10 art review, `docs/i18n-review.md`). Labels: flag-golive "Mise en service", signature-hmac "Code d'authentification HMAC", biometric-iris "Reconnaissance de l'iris", audio-crossfade "Fondu enchaîné audio", cross-dissolve "Fondu enchaîné vidéo", the redo mirror "Rétablir". Usage recommendations, distinct from descriptions: book-docs, book-open, shipment, truck, refund, payment-cancel, payout-withdraw, biometric-iris, the two crossfades, flag-golive, signature-hmac and both mirrors.
- English made exact to match: signature-hmac is "Message authentication code (HMAC)" (it is not a digital signature; "signature" stays a keyword), flag-golive is "Go-live" ("milestone flag" stays a keyword).
- The French homonym "Fondu enchaîné" is resolved; its policy entry is removed.
- Identifiers, synonyms, drawings and public API unchanged. Only `@pictarel/svg` changes in content (`icons.json`); the other packages change only by version.

## [0.1.0-rc.2] - release candidate, not published

### Changed

- **Registre: eight masters redrawn after the pre-release art review**, imported through `pictarel import` from `Pictarel-Registre-PreRelease-Refinement.zip` (SHA-256 `fef965fac79313b6d930a5986479909017c7524a574b482bd2cacd138db84e85`): binary-heap, trie, ring-topology (optical area), mail-opened, mail-envelope, trophy (distance from common open-source drawings), book-docs, shipment (meaning). Each previous master matched the fingerprint the review was made on; its provenance entry moved to `revisions`. Identifiers, variants and public API unchanged; the 1 242 other masters are byte for byte identical.
- Optical review: the 41 remaining optical-area warnings are accepted exceptions, each bound to the SHA-256 of the drawing that was reviewed. `pictarel check` fails on a warning that is not a known case, on an accepted drawing that changed, and on an entry that no longer warns. The validator's rules are unchanged.
- `icons.json` gains `lookalikes`: concepts linked only because the drawings look alike leave `related`, which now lists semantic neighbours only. The portal shows them under "Graphically close".
- English wording from the art review for book-docs/book-open, shipment/truck, audio crossfade/video cross-dissolve, flag-golive/milestone, the two mirrors and the sensitive finance, security, health and infrastructure concepts. French metadata unchanged; French proposals recorded for the owners in `docs/i18n-review.md`.
- Portal: master and mirror counts in the cover and the result line; the inspector opens on the first tile; compact cover on short screens; the scrolling family row keeps the active family in view; one preview with a light/dark switch on phones; visible scrolling for wide code blocks; mirror pages link to and download their source master, and label their own download as a generated SVG.

### Added

- Hosting on the project's own production server ([docs/hosting.md](docs/hosting.md)): `portal-server.yml` (manual only; builds and audits by default, deploys or rolls back only on `main` behind the `portal-production` environment), precompression in CI, an atomic and reversible release script used as the forced command of the deploy key, nginx and Caddy configurations with HTTPS, cache rules, security headers and truncated-address JSON logs. GitHub Pages stays available as an alternative. Nothing is deployed.
- The Figma workshop's eight canonical components follow the new masters, with the previous geometry kept apart ([docs/review/figma-sync.md](docs/review/figma-sync.md)).

## [0.1.0-rc.1] - release candidate, not published

### Added

- Independent monorepo: semantic catalog, Registre collection, `@pictarel/core`, `@pictarel/svg` (private, not published).
- **Registre: 1 250 masters for 1 240 concepts in 37 families**, imported from the reviewed design archive `Pictarel-Registre-1250-Review.zip` with full checksum verification.
- 47 registered lots: lots 1 to 3 (historical masters, provenance and revision history preserved) and open-source extensions OS-01 to OS-44, each strictly complete.
- `share` and `cloud-connected` reactivated for generic use. Fourteen archived product-specific identifiers stay reserved.
- Catalog policy: reserved identifiers, reactivations, acknowledged homonyms, documented close pairs (`book-docs` / `book-open`, `shipment` / `truck`).
- Core: contract-parameterized SVG normalizer (ported and verified equivalent on every master), catalog and collection verification, delivery validation, strict import with per-file provenance and revisions, deterministic generators (manifest, per-icon SVG, sprite, metadata, node representation), distribution lock, CLI.
- Tests: SVG security, contract, property-based normalization and mirroring, end-to-end pipeline with tamper detection, repository invariants.
- CI: zero-dependency policy, full check, strict lot validation, tests, reproducible build on Node 22 and 24.
- Documentation: architecture, SVG contract, icon guide, catalog, consumers, provenance, licensing recommendation, decision records.

- Framework packages generated from the canonical nodes (private, not published): `@pictarel/react` (React 18.2+ and 19, Next.js), `@pictarel/vue` (Vue 3.3+, Nuxt), `@pictarel/svelte` (Svelte 5, SvelteKit). One module per icon, typed props (`size`, `color`, `accent`, `bold` where allowed, `title`), decorative by default, SSR and hydration safe, tree-shakeable.
- Per-package fingerprints and publication policy checks; consumer suite installing the packed packages in React, React 18, Next.js, Vue, Nuxt, Svelte, SvelteKit and four bundlers; private-resource scan in CI.
- Optical-area review tracking for the 44 masters awaiting an art review (drawings unchanged).
- Draft license (MIT), name and logo policy, and DCO, not adopted.

- Bilingual catalog: English meanings and usage notes for the 1 240 concepts, written US-English labels (451 replaced id-derived labels); `pictarel check` now requires both languages. French metadata unchanged. Ambiguities listed in `docs/i18n-review.md`.
- `icons.json` exposes meaning and usage; signal variants report their bold weight.
- Portal (`site/`, private, not deployed): catalog with instant bilingual search, family and variant filters and shareable URLs; icon pages with light and dark previews, usage sizes, a playground limited to what each drawing supports, master and customized SVG, React, Vue and Svelte snippets; developer documentation in English and French; light and dark themes. Static Astro build, no telemetry, audited output, tested in Chromium, Firefox and WebKit.
- CI job for the portal and a manual-only GitHub Pages workflow (no deployment unless explicitly requested).

- Release chain: `tools/release/rehearse.mjs` (one version, changelog section, check, reproducible packing, exact contents, private-resource scan, checksums, release manifest, publication gate), a manual `release.yml` (rehearsal by default; attestation when public; npm trusted publishing behind the `npm` environment and the gate) and a CI rehearsal job.
- Generated mirrors `redo` and `refresh-sync-ccw` have proposed bilingual labels, meanings, usage notes and keywords of their own, instead of their source's wording. They stay generated mirrors with the same identifiers.
- Portal: Open Graph metadata, `sitemap.xml` with language alternates, `robots.txt`, a visible error when the search index cannot be loaded.
- Governance: compatibility, deprecation and support policy (`docs/policies.md`), release, fix and rollback procedures (`docs/release.md`), launch checklist, infrastructure notes, issue templates, a DCO check that reports until the DCO is adopted, rights-chain record and portal font notices (drafts).
- Review tooling: resemblance measurement against nine open icon libraries and the pre-release design review dossier for the 44 optical-area cases (`tools/review/`).

### Changed

- Version 0.1.0-rc.1 for every package; package metadata gives the repository, its directory, the homepage and the issue tracker.
- English labels: `signature-hmac` is "HMAC signature" (was "Cryptographic signature", which reads as a public-key signature), with a meaning that says so; `hydropower` is "Hydroelectric dam" (was "Dam"). French labels unchanged.
- CI: the portal is built once and tested with one browser engine per runner; heavy jobs run only when what they test changed; npm cache for the portal; default Playwright timeouts.

### Security

- SVG parser: processing instructions other than a leading XML declaration and character references in attribute values are refused instead of being dropped or decoded silently.
- Import: lot identifiers are validated before they name a provenance file (a crafted `collection.json` could otherwise write outside the provenance directory).
- Portal: Content Security Policy on every page; Markdown from the repository rendered without raw HTML, event handlers, inline styles or script URLs; the build audit checks all of these, and the sitemap.
- A property test applies thousands of hostile mutations to real masters.

### Preserved

- Concept identifiers, geometry and SHA-256 fingerprints of every earlier master. The `data-kz-tone` accent attribute keeps its name.
