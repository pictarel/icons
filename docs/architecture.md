# Architecture

Pictarel is a monorepo with a single canonical source and generated distributions. It keeps four notions apart so that a new graphic collection or a new distribution does not reshape the public data.

| Notion | Meaning | Where |
|---|---|---|
| Concept | A semantic need, independent of any style: identifier, labels, meaning, usage, keywords, synonyms, related concepts | `catalog/concepts/<family>.json` |
| Collection | A graphic style with its own SVG contract, variant rules and lots | `collections/<id>/collection.json` |
| Drawing | A master SVG of a concept in a collection: the default drawing or a drawn variant (`--filled`, `--signal`) | `collections/<id>/drawings.json`, `collections/<id>/svg/` |
| Generated variant | Computed at build time, never drawn: accent mode, bold weight, mirror, pulse | `drawings.json` (`generated`) |
| Distribution | A package built from concepts and drawings, never edited by hand | `packages/*` |

## Repository layout

```text
catalog/                    semantic concepts, collection-agnostic
  families.json             37 families, English and French labels
  concepts/<family>.json    one file per family, concepts sorted by id
  policy.json               reserved identifiers, reactivations, homonyms, close pairs
collections/
  registre/                 the first collection, and the only active one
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
tools/release/, deploy/     release rehearsal and publication gate, portal deployment
tools/audit/                private-resource scan
tools/readme/               artwork of the README, generated from the masters into docs/art/
tools/bootstrap/            reproducible one-time import of the reviewed design archive
docs/                       this document, SVG contract, icon guide, policies, decisions
```

Registre holds 1 240 concepts in 37 families: 1 250 master drawings (4 filled and 6 signal variants included) from 47 registered lots, and 2 generated mirrors. 1 057 concepts have the optional accent. *Facette* and *Courant* are working names reserved for later collections; none is in production.

## Identifiers

- A concept identifier is lowercase English words separated by hyphens (`refresh-sync`). It is permanent: renaming or merging a concept is a breaking change and requires a catalog decision.
- A drawing file is `<concept>.svg` or `<concept>--<variant>.svg`.
- A generated mirror has its own identifier (`redo` mirrors `undo`) that must not collide with a concept or a master.
- Reserved identifiers (`catalog/policy.json`) can never become active concepts without an explicit decision.

## Data flow

```text
delivery folder --validate--> verdict (partial or strict, per registered lot)
                --import----> collections/<id>/svg/*.svg + provenance/<lot>.json
catalog/ + collections/ --check--> errors / warnings, per-lot verdicts
                        --manifest--> collections/<id>/manifest.json + packages/<pkg>/dist.sha256
                        --build-----> packages/{svg,react,vue,svelte}/dist/
```

## Core (`@pictarel/core`)

Plain ES modules, no dependencies, Node.js 22 or later.

| Module | Role |
|---|---|
| `contract.mjs` | Strict SVG parser and normalizer, parameterized by the collection contract; canonical master serializer |
| `path.mjs` | Path parsing, absolute coordinates, mirroring, deterministic serialization, bounds |
| `registry.mjs` | Loads the catalog and every collection |
| `rules.mjs` | Variant rules shared by the repository check and the delivery validator |
| `verify.mjs` | Catalog, policy, collection, master and provenance verification; per-lot verdicts |
| `delivery.mjs` | Delivery validation against a registered lot (partial or strict) |
| `import.mjs` | Strict import of a delivery: canonical masters and per-file provenance with revisions |
| `build.mjs` | Deterministic generators: manifest, SVG distribution, sprite, metadata, nodes |
| `check.mjs` | Full repository check, including reproducibility and the distribution lock |

### Guarantees

1. **Canonical masters.** A master is exactly what the normalizer writes. Re-normalizing it gives the same bytes. Hand edits fail the check.
2. **Contract.** Every master passes the collection contract and the variant rules (accent marking, strokes-only variants).
3. **Provenance.** Every master has exactly one provenance entry in its lot, and its SHA-256 matches. Replaced drawings keep their previous entry in `revisions`.
4. **Completeness.** Every lot registered in `collection.json` is complete; a complete collection draws every concept.
5. **Catalog integrity.** Unique identifiers, existing families and relations, no reserved identifier, no unacknowledged label collision, close pairs explicitly documented.
6. **Determinism.** Generators sort their output and use no clock or environment. Two builds give the same bytes; each `packages/<pkg>/dist.sha256` records them, so any generator change shows up as a reviewed diff.
7. **No implicit acceptance.** A delivery for an unregistered lot is a usage error (exit code 2), never a pass.

## Multiple collections

A collection is a directory under `collections/` with its own contract. The normalizer receives that contract as data (stroke width, caps, joins, accent attribute, size limit), so a future collection with a different stroke or cap style needs no code change. A collection may be `active`, `reserved` or `archived`; only active collections are built. `coverage: "complete"` requires a drawing for every concept; a partial collection may omit some.

The public distribution is keyed by collection (`registre/...`), so adding a collection adds a directory without changing existing paths.

## Distributions

Four distributions, published on npm: `@pictarel/svg` (per-icon SVG files, a symbol sprite, `icons.json` metadata and `nodes.json`) and the framework packages `@pictarel/react`, `@pictarel/vue` and `@pictarel/svelte`. Each node is `{ d, paint: 'fill' | 'stroke', tone?: 'accent', evenodd?: true }`; the collection contract in the same file gives the stroke width and the bold weight.

The framework packages are generated by the core from the same normalized nodes as `nodes.json`, one target module per framework (`packages/core/src/targets/`), with the same determinism and lock-file discipline. See [frameworks.md](frameworks.md) and [ADR 0004](decisions/0004-framework-packages.md).

## Why not more infrastructure

The repository is the database: concepts, drawings and provenance are reviewed text files, and git gives history and atomicity. There is no service, no queue and no build dependency. The previous importer used a process lock and a publication journal to protect concurrent multi-application deployments; here an interrupted import leaves a visible diff that fails `check` until it is completed or reverted.
