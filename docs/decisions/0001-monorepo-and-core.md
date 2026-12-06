# 0001. Monorepo, zero-dependency core, git as the database

Status: accepted (phase 1, December 2026)

## Context

The library already had a proven toolchain (normalizer, delivery validator, importer, per-application generators) living inside a product repository and tied to its applications. Pictarel must stand alone, accept external contributions and grow new collections and distributions over several years.

## Decision

- One repository holds the catalog, the collections, the core and the distributions.
- The core is plain Node.js ES modules with **no dependencies**: smaller supply-chain surface, no install step in CI, identical behaviour on every machine. The geometry and normalization code is ported from the earlier library and verified equivalent on all 1 250 masters.
- Concepts are separated from drawings so that collections are additive.
- Masters, provenance and catalog are reviewed text files; git provides history and atomicity. The process lock and publication journal of the earlier importer are not carried over: they protected concurrent multi-application deployments that do not exist here.
- Generated distributions are not committed; their fingerprints are (`packages/svg/dist.sha256`), so generator drift is visible and reviewed.
- Per-application targets of the earlier library stay with the applications: Pictarel publishes distributions, applications choose their icons.

## Consequences

- Adding a framework package means adding a generator in the core and a package directory, plus its lock file.
- TypeScript types for the public data will be generated with the first framework package, not maintained by hand now.
