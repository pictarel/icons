# Pictarel

Pictarel is an open-source icon library built around a semantic catalog and precise, carefully reviewed drawings. Every icon starts from a named concept with labels, usage notes, keywords and neighbours, then receives a master drawing that passes a strict, machine-checked SVG contract.

> Status: **0.1.0**, first public version, MIT licensed ([LICENSE](LICENSE); name and logo: [TRADEMARKS.md](TRADEMARKS.md)). The public API may still change before 1.0 ([docs/policies.md](docs/policies.md)).

## Registre, the first collection

**Registre** is the first graphic collection of Pictarel and the only active one.

- 24 x 24 grid, live area 2 to 22, optical overshoot tolerated from 1 to 23
- 1.75 stroke, square caps, round joins
- small solid anchors that carry the meaning: a value, a destination, the active part
- an optional accent layer, marked in the SVG, that takes a second color while the icon stays legible in monochrome
- `currentColor` only, no transforms, no styles, at most 2 048 bytes per master

| | Count |
|---|---:|
| Concepts | 1 240 |
| Master drawings | 1 250 |
| Families | 37 |
| Concepts with an optional accent | 1 057 |
| Drawn filled variants | 4 |
| Drawn signal variants | 6 |
| Generated mirrors | 2 |
| Registered lots | 47 (lots 1 to 3, open-source extensions OS-01 to OS-44) |

Future collections (working names *Facette* and *Courant*) are reserved directions. The architecture supports them, none is in production.

## Repository layout

```text
catalog/                    semantic concepts, collection-agnostic
  families.json             37 families, English and French labels
  concepts/<family>.json    one file per family, concepts sorted by id
  policy.json               reserved identifiers, reactivations, homonyms, close pairs
collections/
  registre/
    collection.json         SVG contract, variant rules, registered lots
    drawings.json           concept -> drawn variants (with their lot) and generated variants
    svg/                    canonical masters (written by the importer, never by hand)
    provenance/<lot>.json   per-file delivery and master fingerprints, revision history
    manifest.json           generated index of masters (committed, drift-checked)
packages/
  core/                     @pictarel/core: contract, loaders, validators, generators, CLI
  svg/                      @pictarel/svg: native SVG distribution (built, not committed)
  react/ vue/ svelte/       framework components, generated from the same nodes
site/                       portal: catalog, icon pages, playground, developer docs (Astro, static)
tools/consumers/            packed-package tests in real React, Next.js, Vue, Nuxt, Svelte, SvelteKit projects
tools/audit/                private-resource scan
tools/bootstrap/            reproducible one-time import of the reviewed design archive
docs/                       architecture, SVG contract, icon guide, decisions
```

## Quick start

Node.js 22 or later. There is nothing to install: the toolchain has no dependencies.

```sh
npm run check              # full repository check, as in CI
npm test                   # unit, property and pipeline tests
npm run validate -- --strict   # strict verdict for every lot of every collection
npm run build              # writes packages/<pkg>/dist for svg, react, vue, svelte
```

## Using the icons

```tsx
import { ShareIcon } from '@pictarel/react'      // or '@pictarel/vue', '@pictarel/svelte'

<ShareIcon />                       // decorative, aria-hidden
<ShareIcon title="Share" accent="#e11d48" size={20} />
```

Install with `npm install @pictarel/react` (or `@pictarel/vue`, `@pictarel/svelte`, `@pictarel/svg`). See [docs/frameworks.md](docs/frameworks.md) for the API, accessibility rules, supported versions and measured bundle sizes.

The CLI is `node packages/core/bin/pictarel.mjs <command>`; run it with `--help` for every command.

## Using the SVG distribution

`packages/svg/dist` contains, for each active collection:

- `registre/svg/<name>.svg`: one SVG per icon (masters and generated mirrors)
- `registre/sprite.svg`: a symbol sprite, ids `pictarel-registre-<name>`
- `registre/icons.json`: metadata for search and documentation (labels, keywords, synonyms, family, accent, variants, fingerprints)
- `registre/nodes.json`: the node representation that framework packages will render

Icons inherit `currentColor`. To show the accent, color the marked layers:

```css
.icon [data-kz-tone="accent"] { color: var(--icon-accent, currentColor); }
```

The `data-kz-tone` attribute keeps its historical name so existing masters, fingerprints and integrations stay valid. See [ADR 0003](docs/decisions/0003-accent-attribute.md).

## Documentation

- [Architecture](docs/architecture.md)
- [SVG contract](docs/svg-contract.md)
- [Creating and validating icons](docs/icon-guide.md)
- [Catalog and metadata](docs/catalog.md)
- [Framework distributions](docs/frameworks.md): [React](packages/react/README.md), [Vue](packages/vue/README.md), [Svelte](packages/svelte/README.md), [SVG](packages/svg/README.md)
- [Portal](docs/portal.md): build, review locally, architecture, measurements
- [Consuming Pictarel](docs/consumers.md)
- [Licensing](docs/licensing.md), [provenance](docs/provenance.md)
- [Contributing](CONTRIBUTING.md), [Security](SECURITY.md), [Code of conduct](CODE_OF_CONDUCT.md), [Changelog](CHANGELOG.md)

## Provenance

Every master carries a provenance record, its SHA-256 checked on every pull request; the earliest masters keep their original records and revision history unchanged. See [docs/provenance.md](docs/provenance.md).
