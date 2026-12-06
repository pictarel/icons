# Changelog

All notable changes are documented here. The project follows [Semantic Versioning](https://semver.org/) for its public surface (identifiers, node format, distribution paths, metadata schemas).

## [Unreleased] - 0.1.0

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

### Preserved

- Concept identifiers, geometry and SHA-256 fingerprints of every earlier master. The `data-kz-tone` accent attribute keeps its name.
