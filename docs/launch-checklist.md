# Launch checklist

Eight lists, kept apart on purpose: what machines guarantee, what the art review decided, what still needs a legal decision, what only the owners can set in GitHub, npm and on the production server, the manual actions, and the explicit authorizations. A public release needs every line of every list. The art validation does not settle any legal question: license, rights holder, DCO, trademark policy and npm scope stay open until their own decisions.

State on 2026-12-10, release candidate **0.1.0-rc.3**. Target first public version: **0.1.0** (validated by the owners). Nothing is released: the packages are `private` and `UNLICENSED`, the portal is not deployed, the publication gates are closed. The GitHub repository itself has been public since its creation (2026-12-06), history included; visibility is not a release gate any more.

## 1. Technical guarantees met

Each line is enforced in CI on every pull request; "passing" means green on the release candidate revision.

| Guarantee | Where | State |
|---|---|---|
| Catalog, policy, contract, provenance, manifests, locks, package policy consistent | `pictarel check`, CI | passing |
| 47 lots strictly complete | `pictarel validate --strict`, CI | passing |
| 1 250 masters, 1 240 concepts, 10 extra drawn variants, 2 generated mirrors, 1 252 distributable icons | `npm test` (repository tests) | passing |
| Every master has one provenance entry with a matching SHA-256; replaced masters keep their history in `revisions` | `pictarel check` | passing |
| Optical-area warnings: exactly the 41 accepted exceptions, each bound to the reviewed drawing's SHA-256; a new warning, a changed drawing or a stale entry fails | `pictarel check`, `npm test` | passing |
| Unit, property and pipeline tests, including hostile SVG mutations and path traversal | `npm test`, CI | passing |
| SVG, React, Vue and Svelte distributions rebuilt identically and equal to the committed locks | CI | passing |
| Consumer suite: packed tarballs in React, React 18, Next.js, Vue, Nuxt, Svelte, SvelteKit; four bundlers and tree-shaking; publint, Are the Types Wrong | CI `consumers` | passing |
| Release rehearsal: exact tarball contents, identical bytes twice, no private resource, checksums | CI `release-rehearsal` | passing; publication gate closed (expected) |
| Four tarballs identical across machines, architectures and systems (Linux x86_64, Linux arm64, macOS arm64) | `verification.yml` | passing ([release.md](release.md#exercised-so-far)) |
| Resemblance measured before and after the refinements in one environment, and again on rc.3 (masters unchanged, counts identical); no icon entered review | `verification.yml`, `tools/review/resemblance-compare.mjs` | done ([review/resemblance.md](review/resemblance.md)) |
| Portal built and audited at `/icons/` and `/`: CSP on every page, no third-party request, masters identical to the distribution, links and sitemap resolve | CI `portal-build` | passing |
| Portal in Chromium, Firefox, WebKit, desktop and mobile, axe WCAG 2.2 AA | CI `portal-browsers` | passing |
| No private resource in tracked files | CI private-resource scan | passing |
| Deploy script refuses links, traversal, oversized archives, extra or malformed arguments, client locales; one operation at a time | `tools/deploy/test/deploy.test.mjs` (Linux) | passing |

Not automated and still open: a screen reader pass (VoiceOver, NVDA) and real devices. Known CI limitation: Firefox on GitHub-hosted runners is slow on the catalog page (issue #5); the `test.slow()` there is a mitigation, not a fix.

## 2. Approved art decisions

Recorded on 2026-12-10, after the pre-release art review (Astra), approved by the owners.

- Eight drawings replaced: binary-heap, trie, ring-topology (optical area), mail-opened, mail-envelope, trophy (distance from common open-source drawings), book-docs, shipment (meaning). Imported through `pictarel import`; see the provenance `revisions`.
- 41 optical-area exceptions accepted, with an individual justification each ([../collections/registre/reviews/optical-area.json](../collections/registre/reviews/optical-area.json)). A future change of one of these drawings requires a new art review.
- 22 resemblance cases reviewed: 19 kept with a justification (including git-commit), 3 redrawn ([review/resemblance.md](review/resemblance.md)). Measured again on the release candidate: 2 near-identical and 17 marked cases remain, all kept by the review; the three redrawn ones are now distinct. This is a design review, not a legal opinion on originality.
- Editorial wording for close pairs, homonyms, mirrors and sensitive families: English applied in rc.2; French decided by the owners and applied in rc.3 (flag-golive Mise en service / Go-live, signature-hmac Code d’authentification HMAC / Message authentication code (HMAC), biometric-iris Reconnaissance de l’iris, redo Rétablir, refresh-sync-ccw label kept distinct) ([i18n-review.md](i18n-review.md)).
- Portal adjustments, art direction unchanged ([portal.md](portal.md)).

## 3. Remaining legal decisions

From [legal/rights-chain.md](legal/rights-chain.md). None of these is settled by the art review.

- [x] Copyright notice chosen by the owners: `Copyright (c) 2026 Pictarel` (the project's name, not a legal entity; no civil identity in the repository or the packages).
- [ ] Rights to license confirmed by the owners, including what comes from *Kadryza Icons* ([legal/provenance.md](legal/provenance.md)); validated in [legal/status.json](legal/status.json).
- [ ] Generation tools listed per lot, their terms checked for open-source redistribution.
- [ ] License confirmed by counsel: MIT for code, drawings and metadata (preferred), or MIT plus CC0 for drawings.
- [ ] Resemblance: counsel's view on the cases kept, if the owners want one.
- [ ] Trademark search for "Pictarel"; name policy approved ([../TRADEMARKS.md](../TRADEMARKS.md)).
- [ ] DCO adopted ([legal/DCO.md](legal/DCO.md)).
- [x] Portal font notices shipped with the site: `/notices/` and `/fr/notices/`, the SIL Open Font License 1.1 text of each served font read from its installed package at build time, linked from every page footer.

## 4. GitHub settings

State read on 2026-12-10: public repository; no branch protection on `main`; one ruleset (`picspx`) exists but is disabled; secret scanning, push protection and Dependabot security updates are off. All of these are available now at no cost: they can be set immediately, before any release.

- [ ] **Ruleset on `main`** (the existing `picspx` can be completed: it already restricts deletion and blocks force pushes, but targets no branch and is disabled): target the default branch, enforcement Active; pull request required, 0 approvals and no code-owner review while there is a single maintainer (GitHub does not let authors approve their own pull request), raised to 1 with code-owner review when a second maintainer joins; required checks `Verify (Node 22)`, `Verify (Node 24)`, `Consumers (...)`, `Release rehearsal (...)`, `Portal build and audit (...)` (not the `Portal in <engine>` matrix jobs: when the portal is untouched they are skipped under an unexpanded name and a required check would never report; they run after the portal build and must be green before merging by discipline); block force pushes and deletion; linear history.
- [ ] **Ruleset on tags `v*`**: only maintainers may create; no deletion, no update.
- [ ] **Merge methods**: squash only; delete head branches automatically.
- [ ] **Actions**: GitHub-owned actions only; actions pinned to a full SHA; default token read-only (already); "Allow GitHub Actions to create and approve pull requests" off (already); approval for first-time contributors' fork workflows.
- [ ] **Environment `npm`**: required reviewers (the maintainers), deployment branch `main` only, no secrets.
- [ ] **Environment `github-pages`**: deployment branch `main` only.
- [ ] **Security**: private vulnerability reporting, Dependabot alerts and security updates, secret scanning and push protection.
- [ ] **CODEOWNERS**: a maintainers team instead of the single owner, before external contributions.
- [ ] **Repository variable** `DCO_REQUIRED=true` once the DCO is adopted.
- [x] **Environment `portal-production`** (owners, 2026-12-17): required reviewer, deployment branch `main` only; secrets `PORTAL_DEPLOY_KEY`, `PORTAL_KNOWN_HOSTS`; repository variable `PORTAL_SITE`, environment variables `PORTAL_DEPLOY_HOST`, `PORTAL_DEPLOY_USER` ([hosting.md](hosting.md#server-setup-owner-action-once)).
- [ ] **Pages** (alternative only, not required): GitHub Pages with "GitHub Actions" as source, if the owners want the fallback ready.

## 5. Production server (portal hosting)

From [hosting.md](hosting.md). Each line changes the production server: owner action, after the go-ahead. Nothing is installed today.

- [x] Read-only inspection of the server (2026-12-10): nginx, certbot, logrotate, SSH daemon and isolation checked; configuration adjusted to it ([hosting.md](hosting.md#result-of-the-inspection-2026-12-10-read-only)). Nothing changed on the server.
- [x] Host name chosen by the owners (a subdomain of the company domain, in `PORTAL_SITE`); DNS record created by them (`A`, DNS only), checked on 2026-12-17.
- [x] System user `pictarel` and `/srv/pictarel`; `pictarel-release` installed in `/usr/local/bin` (2026-12-17, [hosting.md](hosting.md#setup-record)).
- [x] Deploy key installed with `restrict,command="/usr/local/bin/pictarel-release"`, in a location owned by root at every level (home, `.ssh`, `authorized_keys`), checked with `namei -l`, so the deployment user cannot modify or replace it; its host key fingerprint checked before it goes into `PORTAL_KNOWN_HOSTS`.
- [x] Virtual host from `tools/deploy/nginx/` (the server runs nginx), certificate with certbot in webroot mode like the other sites, configuration test passed, reload: `setup-server.sh preflight`, `http`, `cert`, `https` on 2026-12-17, owner authorized ([hosting.md](hosting.md#setup-record)). Renewal dry run passed; the other sites' nginx files unchanged.
- [ ] Log retention: the existing nginx logrotate rule applies (52 days, compressed) unless the owners want shorter; the existing monitoring probing `/release.json`, `/`, `/fr/` and the certificate expiry.
- [x] `portal-server.yml` dispatched with `build` (no server change): artifact inspected, origin and audit correct (2026-12-17).

## 6. npm settings

- [x] npm account of the owners and organization `pictarel` (free plan, public packages) created by the owners; scope `@pictarel` theirs (stated on 2026-12-17). No account or token is created on their behalf.
- [ ] Two-factor authentication on that account (security key or passkey preferred), and required for every member of the organization.
- [ ] npm 11.15.0 or later on the machine used for the bootstrap ([launch.md](launch.md#3-bootstrap-the-four-packages)).
- [ ] Bootstrap: the first version of each package (0.1.0-rc.4, dist-tag `next`) published once by an owner from the CI-built, checksum-verified tarballs; npm attaches trusted publishers only to existing packages.
- [ ] Trusted publisher for each package (organization `pictarel`, repository `icons`, workflow `release.yml`, environment `npm`), configured the day 0.1.0 is published: a configuration expires if unused for two days ([release.md](release.md#trusted-publishing-conditions)). No token in the repository or its secrets.
- [ ] After 0.1.0 is published through trusted publishing: "Require two-factor authentication and disallow tokens" in each package's Publishing access.

## 7. Owner manual actions

- [ ] Screen reader pass and real devices on the portal (issue to open with the results).
- [x] French wording decided by the owners and applied in 0.1.0-rc.3 ([i18n-review.md](i18n-review.md)).
- [x] Figma workshop: the eight canonical components synchronized with the validated masters on 2026-12-10, previous geometry kept in a history section ([review/figma-sync.md](review/figma-sync.md)). GitHub stays canonical; the workshop stays private until the publication decision.
- [ ] Portal copy: on publication, change "Review edition" and "Proposed collection" together, in both languages.

## 8. Final publication authorizations

Each is an explicit owner decision, recorded in the pull request or issue that acts on it:

- [ ] Adopt the license: the prepared change ([pull request 11](https://github.com/pictarel/icons/pull/11): MIT, DCO, name policy, packages public, 0.1.0-rc.4) is completed with the owners' validation dates and merged; the publication gate stays closed while a condition of `docs/legal/status.json` has no date.
- [ ] Publish 0.1.0 to npm (`release.yml` with `publish` checked).
- [ ] Deploy the portal on the production server (`portal-server.yml` with `deploy`, on `main`).
- [ ] Make the Figma workshop public (outside this repository).

## Launch procedure

The ordered, verifiable procedure (who acts, commands, checks, rollback) is [launch.md](launch.md): decisions and settings, license adoption and the 0.1.0-rc.4 bootstrap candidate, rehearsal on `main`, bootstrap of the four packages by an owner, trusted publishers and 0.1.0 through `release.yml` with provenance, the portal on the production server, checks after the launch.
