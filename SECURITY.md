# Security policy

## Scope

Pictarel ships SVG files that applications embed in their pages, and a build toolchain. Relevant issues include:

- an SVG or generated output that can carry active content (script, event handler, external reference, style injection),
- a way to make the validator accept content outside the [SVG contract](docs/svg-contract.md),
- a generator that produces non-deterministic or tampered output without the check failing,
- anything in the repository that should not be public (credentials, personal data, internal endpoints).

## Reporting

Please do not open a public issue. Report privately through GitHub's private vulnerability reporting on this repository (Security tab, "Report a vulnerability"). Include the affected file or command, a minimal reproduction and the impact.

We aim to acknowledge reports within 5 working days and to agree on a disclosure date with the reporter.

## Defences in place

- Strict allow-list parser: no DOCTYPE, entities, CDATA, scripts, styles, foreign elements, links, transforms or `url()` values; masters are re-serialized from geometry alone.
- Every distribution SVG is re-validated by the tests.
- SHA-256 fingerprints for every master and every distribution file, checked in CI.
- No runtime or build dependencies; GitHub Actions pinned by commit SHA; read-only CI token; no publishing workflow.

## Supported versions

Pre-release: only `main` is supported.
