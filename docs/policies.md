# Compatibility, deprecation and support

Pictarel follows [Semantic Versioning](https://semver.org/). Before 1.0.0, a minor version may break the public surface; every break is listed under **Changed** or **Removed** in the [changelog](../CHANGELOG.md) with the migration. From 1.0.0, breaks wait for a major version.

## Public surface

What applications may rely on, and what a version number protects:

| Surface | Examples |
|---|---|
| Icon identifiers | `check`, `book-open`, `refresh-sync-ccw`; file names `registre/<id>.svg` |
| Package names, entry points and subpaths | `@pictarel/react`, `@pictarel/react/registre/check`, `@pictarel/svg/registre/icons.json` |
| Component names and props | `Check`, `size`, `color`, `accent`, `bold`, `title` |
| Metadata schemas | `pictarel.icons/1`, `pictarel.nodes/1` (field names and meaning) |
| The SVG contract of a master | 24 grid, `currentColor`, `data-kz-tone="accent"` on accent layers ([ADR 0003](decisions/0003-accent-attribute.md)) |

Not public: `@pictarel/core` (the toolchain, not published), generated file layout inside `dist/` beyond the exported subpaths, the portal's URLs and data files, test fixtures.

## What is not a breaking change

- A drawing refined within the contract (same identifier, same meaning). It is listed under **Changed** with the reason; the provenance keeps the previous fingerprint.
- New icons, new variants, new metadata fields, new keywords, better meanings.
- A wider peer dependency range.

## Identifiers are permanent

Identifiers are never renamed or reused for another meaning ([catalog policy](catalog.md)). When a concept is superseded:

1. the old identifier stays available, marked **deprecated** in the changelog and in the catalog with its replacement;
2. it keeps working for at least **one minor version before 1.0** and **one major version after**;
3. it is then removed, never recycled: the identifier moves to the reserved list (`catalog/policy.json`).

Component names follow their identifier and the same schedule. Props and subpaths are deprecated the same way: kept, documented, then removed in the announced version.

## Supported versions

| Item | Supported |
|---|---|
| Pictarel releases | the latest minor version; security fixes are not backported before 1.0 |
| Node.js (tooling, SSR) | maintained LTS lines: 22 and 24 (CI) |
| React | 18.2 and later, 19 |
| Vue | 3.3 and later (Nuxt 3 and 4 through the same package) |
| Svelte | 5 (SvelteKit 2) |

The consumer suite (`tools/consumers/`) is the evidence for this table; a framework version leaves the table when its fixture is removed, which is announced in the changelog.

## Release identity

All distribution packages share one version and are released together. Pre-releases use `-rc.N` and the npm dist-tag `next`; releases use `latest`. See [release.md](release.md).
