# Security policy

## Scope

Pictarel ships SVG files and components that applications embed in their pages, a build toolchain, a static documentation portal and a release chain. Relevant issues include:

- an SVG or generated output that can carry active content (script, event handler, external reference, style injection),
- a way to make the validator or the importer accept content outside the [SVG contract](docs/svg-contract.md), or write outside the collection,
- a generator that produces non-deterministic or tampered output without the check failing,
- active content or a third-party request reaching the portal build,
- a path by which a pull request could obtain publishing rights or alter a release,
- anything in the repository that should not be public (credentials, personal data, internal endpoints).

## Reporting

Please do not open a public issue. Report privately through GitHub's private vulnerability reporting on this repository (Security tab, "Report a vulnerability"), which the maintainers enable when the repository opens. Include the affected file or command, a minimal reproduction and the impact.

No other contact address is published yet; one will be added here if the project gets a dedicated security contact.

We aim to acknowledge reports within 5 working days and to agree on a disclosure date with the reporter. Fixes are released as described in [docs/release.md](docs/release.md#fixes), then disclosed in a GitHub security advisory.

## Trust model

Everything a pull request brings is untrusted until validated: SVG files, catalog and collection JSON, manifests, documentation.

- Drawings enter only through `pictarel import`, after strict validation of the whole lot; provenance records the delivered and canonical SHA-256 of each file.
- Generated files (manifests, locks, distributions) are recomputed by CI and must match what the pull request commits; a tampered manifest or lock fails the check.
- CI runs pull requests with a read-only token, no secret and no OIDC identity. Publishing happens only in `release.yml`, started by hand on `main`, behind the `npm` environment and the publication gate.

## Defences in place

- **SVG**: strict allow-list parser: no DOCTYPE, entity, CDATA, processing instruction other than a leading XML declaration, character reference in attributes, script, style, foreign element, link, transform or `url()` value. Masters are re-serialized from geometry alone. A property test applies thousands of hostile mutations to real masters: each is refused or normalized to the canonical grammar.
- **Import**: file names and lot identifiers are validated against strict patterns before any write; symbolic links and special files are refused; writes go through temporary files renamed into place.
- **Generators**: identifiers are validated at load; generated code embeds data through `JSON.stringify` only; every distribution SVG is re-validated by the tests.
- **Fingerprints**: SHA-256 for every master and every distribution file, checked in CI; release tarballs are rebuilt and compared byte for byte before publication.
- **Portal**: a Content Security Policy on every page (`default-src 'none'`, scripts by hash or from the site only); repository Markdown is reduced to inert markup; the build audit refuses third-party requests, inline handlers, script URLs, embedding elements, private names, and masters that differ from the distribution.
- **Supply chain**: no runtime dependency in any package; portal build tools pinned to exact versions with a lockfile; GitHub Actions pinned by commit SHA; least-privilege permissions per job; npm trusted publishing (no stored npm token) prepared; build provenance attestations once the repository is public.

## Supported versions

Pre-release: only `main` and the latest release candidate are supported. See [docs/policies.md](docs/policies.md).
