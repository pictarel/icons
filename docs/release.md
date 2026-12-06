# Release prerequisites

Nothing is published. This page lists what must be true before the first public release, so the decision can be taken with the facts in hand.

## npm scope `@pictarel`

Checked on 2026-12-06, without an npm account:

| Check | Result | Meaning |
|---|---|---|
| `GET registry.npmjs.org/@pictarel%2f{svg,react,vue,svelte,icons}` | 404 | no package with these names exists |
| `GET registry.npmjs.org/pictarel` | 404 | the unscoped name is free too |
| `GET registry.npmjs.org/-/org/pictarel/package` | 404 | no public package listed for an org named `pictarel` |
| `www.npmjs.com/~pictarel`, `/org/pictarel` | 403 to automated clients | inconclusive |

**The absence of packages does not prove the scope is free.** A scope belongs to an npm user or organization named `pictarel`; one may exist with no public package, or be reserved by npm. Availability is only established by creating the organization `pictarel` on npmjs.com (free for public packages), which needs the owners' npm account and is not authorized yet. Until then, the scope is "no package found, availability unverified".

If the scope is taken, the fallback is to keep the package names and change the scope (for example `@pictarel-icons/react`); the generators do not hard-code the scope outside `package.json` files and `packages.mjs`.

## Before publishing

1. License adopted (see [licensing.md](licensing.md)), `LICENSE` added, `license` set in every package (the check refuses anything but `UNLICENSED` until then).
2. npm organization created by the owners, two-factor authentication required for publishing.
3. Publishing from CI with npm trusted publishing (OIDC) and provenance, in a separate workflow triggered by a tag, with an environment that requires approval. Not configured today, on purpose.
4. `private: true` removed and `publishConfig` added in the same reviewed change, together with the version bump; the repository check must be updated in that change to allow it.
5. Consumer suite green on the release commit; tarball contents reviewed from its report.
6. Repository visibility, GitHub Pages and the domain decided separately.
