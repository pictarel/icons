# Pictarel: project notes

Open-source icon library (historical name: Kadryza Icons). Private repository until the public release is decided.

## Architecture

- `catalog/`: semantic concepts, collection-agnostic. One file per family, concepts sorted by id. `policy.json`: reserved ids, reactivations, homonyms, close pairs.
- `collections/<id>/`: a graphic style. `collection.json` (contract, variant rules, registered lots), `drawings.json` (concept -> drawn variants and lots, generated variants), `svg/` (canonical masters), `provenance/<lot>.json`, generated `manifest.json`, `reviews/`.
- `packages/core`: zero-dependency ES modules. Contract normalizer, verification, delivery validation, import, deterministic generators, CLI (`node packages/core/bin/pictarel.mjs --help`).
- `packages/*` distributions are generated from `nodes.json`-equivalent data in the core; `dist/` is never committed, its fingerprints are (`packages/<pkg>/dist.sha256`).
- Registre is the only active collection. Facette and Courant are reserved names: do not start them.

## Commands

```sh
npm run check               # what CI runs; must stay green
npm test
npm run validate -- --strict
npm run manifest            # after any data or generator change, then review the diff
npm run build
```

## Invariants (never weaken)

- Masters are written only by `pictarel import`; never edit or re-save an SVG master by hand. Do not modify masters without explicit approval.
- Concept identifiers are permanent; no rename or merge without a catalog decision (`book-docs`/`book-open`, `shipment`/`truck` stay distinct).
- Masters keep `data-kz-tone="accent"` (ADR 0003).
- An unregistered lot is a usage error (exit 2), never a pass.
- Every master has exactly one provenance entry with a matching SHA-256; files are LF.
- Generators are deterministic: no clock, no environment, sorted output.
- The 44 optical-area warnings are tracked in `collections/registre/reviews/optical-area.json` for an art review; leave those drawings unchanged.
- French metadata is never replaced or dropped; English is added alongside.

## Private resources

Never copy into this repository: Kadryza Pay catalog fields (`apps`, `code_refs`, `legacy_symbols`, `occurrences_web`), archive review notes or screenshots, design-tool reports, internal endpoints, credentials. Consumer applications live in other repositories and are out of scope: do not modify them or start their migration from here.

## Release constraints

- No npm publication, no public site, repository stays private, no paid service.
- License: MIT proposed for code and drawings, not adopted; packages stay `UNLICENSED` and `private: true` until the decision.
- Branch protection is unavailable on the current plan: CI and review discipline are the safeguards.
- Heavy work (framework installs, bundler builds, consumer tests) runs on the dev VPS or in CI, not on the local workstation.

## Conventions

- Code, docs, commit messages in English; conventional commits (`feat(core): ...`).
- No em dash in docs or UI copy.
- Node.js 22+ (CI: 22 and 24).
