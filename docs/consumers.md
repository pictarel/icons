# Consuming Pictarel

Pictarel is meant to be the single canonical source of its icons. Applications consume **versioned distributions**; they never keep a drawing source of their own.

## Principles

1. **One source.** Drawings, concepts and provenance live only in this repository. An application that needs a new icon asks for a concept here; it does not draw one locally.
2. **Versioned outputs.** Applications pin a released version of a distribution (an npm package, or a tagged release artifact before packages are published).
3. **Only what is used.** Framework packages export one binding per icon so bundlers drop the rest. Applications that vendor generated files keep a list of the icons they use and regenerate from a pinned Pictarel version.
4. **Stable identifiers.** Concept identifiers do not change within a major version. Removing or renaming one is a major release with a migration note.
5. **Drift is detectable.** A vendored file records the Pictarel version and the SHA-256 of each master it was generated from, so a consumer CI can verify it against the release.

## Versioning

Semantic versioning applies to the public surface: identifiers, the node format (`nodes.json`), distribution paths and metadata schemas.

| Change | Version |
|---|---|
| New concept, new collection, new metadata field | minor |
| Refined drawing, same identifier and meaning | minor, listed in the changelog with old and new fingerprints |
| Metadata correction | patch |
| Removed or renamed identifier, changed node format or path | major |

## Migrating an application that vendors generated icons

Applications that already embed generated icon files can move in steps, without a flag day:

1. **Freeze.** Keep the vendored files as they are; record the icons each application uses.
2. **Verify.** Compare the vendored icons with the Pictarel masters (identifier and SHA-256). The masters carried over from the earlier library are byte-identical, so this step is expected to report no difference.
3. **Regenerate from Pictarel.** Point the existing per-application generation at a pinned Pictarel release instead of the old in-repository source, and commit the regenerated files. The diff should be limited to headers and provenance fields.
4. **Retire the old source.** Remove the duplicated drawings from the application repository, keep a CI check that regenerates and compares.
5. **Adopt packages** (`@pictarel/react`, `@pictarel/vue`, `@pictarel/svelte`) once they are published, application by application.

Deployment stays unchanged throughout: applications still ship generated files versioned with them, with no runtime dependency on this repository.
