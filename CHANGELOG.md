# Changelog

All notable changes are documented here. The project follows [Semantic Versioning](https://semver.org/) for its public surface (identifiers, node format, distribution paths, metadata schemas).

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
