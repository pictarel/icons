# Contributing to Pictarel

Thank you for helping. Pictarel values meaning and consistency over volume: a new icon must answer a real need, fit the collection and stay distinct from its neighbours.

> The repository is private and the license is not yet adopted. External contributions open with the public release.

## Ways to contribute

- **Request a concept**: open an issue with the need, where it appears, the closest existing concepts and why they do not fit.
- **Improve metadata**: labels, English meanings and usage, keywords, synonyms, relations.
- **Draw**: follow [Creating and validating icons](docs/icon-guide.md) and the [SVG contract](docs/svg-contract.md).
- **Tooling**: the core has no dependencies; keep it that way unless a decision record says otherwise.

## Workflow

1. Discuss new concepts in an issue first. Identifiers are permanent.
2. Branch from `main`, keep pull requests focused (one lot, one feature).
3. Run locally:

   ```sh
   npm run check
   npm test
   ```

4. Drawings enter only through `pictarel import`, never by copying files into `svg/`. Regenerate derived files with `npm run manifest` and commit them.
5. Fill in the pull request checklist.

## Review and CI

Every pull request runs, with a read-only token, no secret and no publishing right:

- the zero-dependency and no-publishing policy, and a scan for private resources,
- the full repository check (catalog, policy, contract, variant rules, provenance, manifests, distribution locks, package metadata),
- strict validation of every lot,
- unit, property and pipeline tests, including hostile SVG inputs,
- a reproducible build compared with every `packages/<pkg>/dist.sha256`,
- the release rehearsal (exact package contents, identical tarballs when packed twice),
- when packages change: the consumer suite in real React, Next.js, Vue, Nuxt, Svelte and SvelteKit projects,
- when the portal, catalog or docs change: the portal build, its security audit, and the journeys in Chromium, Firefox and WebKit,
- the DCO sign-off report.

Everything a pull request brings (SVG, JSON, Markdown) is treated as untrusted until these checks pass; see [SECURITY.md](SECURITY.md). Green checks are necessary, not sufficient: maintainers also review the meaning, the drawing at small sizes and its neighbours. Changes to `catalog/`, `collections/`, `packages/core/`, `tools/` and `.github/` require a maintainer review (`CODEOWNERS`).

Compatibility and deprecation rules: [docs/policies.md](docs/policies.md). Releases: [docs/release.md](docs/release.md).

## Commit messages

Conventional style: `feat(registre): add OS-45 lot`, `fix(core): ...`, `docs: ...`.

## Sign-off (proposed)

External contributions will require a Developer Certificate of Origin sign-off (`git commit -s`), including for drawings. See [docs/legal/DCO.md](docs/legal/DCO.md). CI already reports missing sign-offs; it refuses them once the DCO is adopted.

## Distribution packages

`packages/react`, `packages/vue`, `packages/svelte` and `packages/svg` are generated: edit the generators in `packages/core/src/targets/`, never `dist/`. After a change, run `npm run manifest` and review the `dist.sha256` diffs, then `npm run consumers` on a machine that can install the frameworks (CI, or a shared dev machine through `tools/dev/heavy.sh`). See [docs/frameworks.md](docs/frameworks.md).

## Conduct

Participation is governed by the [Code of Conduct](CODE_OF_CONDUCT.md).
