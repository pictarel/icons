# Launch checklist

Eight lists, kept apart on purpose: what machines guarantee, what the art review decided, what still needs a legal decision, what only the owners can set in GitHub, npm and on the production server, the manual actions, and the explicit authorizations. A public release needs every line of every list. The art validation does not settle any legal question: license, rights holder, DCO, trademark policy and npm scope stay open until their own decisions.

State on 2026-12-19: version **0.1.0** of the four packages is on npm, published by `release.yml` through trusted publishing with provenance, and tagged `v0.1.0`. The portal is online since the same day. The repository has been public since its creation (2026-12-06), history included.

## Where the launch stands

A box is ticked only when the state was read from the service or the repository. "Not readable" means that only the account owner can see it.

| Condition | State on 2026-12-18 | Who acts |
|---|---|---|
| Technical guarantees (section 1) | met | |
| Art decisions (section 2) | met | |
| Production server, certificate, deploy account (section 5) | met | |
| `main` ruleset, `portal-production` environment (section 4) | met | |
| MIT scope and copyright notice | met: decided on 2026-12-18 | |
| Tools used and their terms | met: confirmed by the owners on 2026-12-18 | |
| Rights to license the earlier masters and the catalog | met: owners' statement of 2026-12-18 | |
| Name policy contact | met: GitHub issues, provisional | |
| DCO | met: adopted and enforced (`DCO_REQUIRED`) from the merge of pull request 11 | |
| Required reviewer on the `npm` environment, no administrator bypass | met on 2026-12-18 | |
| Ruleset on tags `v*` | met on 2026-12-18 | |
| Secret scanning and push protection | met on 2026-12-18 | |
| npm two-factor authentication, account and organization | **not readable**: to confirm | owner |
| npm 11.15.0 or later on the bootstrap machine | met: 11.21.3 | |
| Bootstrap (0.1.0-rc.4), then 0.1.0 on npm | met on 2026-12-19: registry tarballs identical to the CI candidates, provenance present, `latest` is 0.1.0 | |
| Tokens disallowed on each npm package | **not readable**: to do, then confirm | owner |
| Portal on the production server | met: deployed on 2026-12-19, content types corrected the same day (pull request 20) | |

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

## 3. Legal conditions

The publication gate reads [legal/status.json](legal/status.json); these five conditions are the only legal ones that block a publication. The supporting evidence is in the maintainers' records.

- [x] MIT for code, drawings and metadata, notice `Copyright (c) 2026 Pictarel` (owners, 2026-12-18).
- [x] Rights to license what the project distributes, the earlier masters and the catalog included: owners' statement of 2026-12-18.
- [x] Tools used and their terms: established and confirmed by the owners on 2026-12-18.
- [x] Name and logo policy ([../TRADEMARKS.md](../TRADEMARKS.md)): adopted, with GitHub issues as the provisional contact.
- [x] DCO ([legal/DCO.md](legal/DCO.md)): adopted; enforced from the merge of pull request 11.

Already done: font notices on the portal (`/notices/`, `/fr/notices/`), each font's SIL Open Font License 1.1 text read from its installed package at build time.

Optional, at the owners' initiative, never a condition of the launch: an opinion of counsel on the license or on the resemblance cases kept by the art review; a trademark search and registration for "Pictarel".

## 4. GitHub settings

State read on 2026-12-18 through the GitHub API with an administrator account. "Required" lines block the launch; the others are recommended.

Required:

- [x] **Ruleset on `main`** (`picspx`): active on the default branch, no bypass; pull request required, five required checks, no force push, no deletion. Approvals stay at 0 while there is a single maintainer; raise to 1 with code-owner review when a second one joins.
- [x] **Environment `portal-production`**: required reviewer, deployment branch `main` only, no administrator bypass; secrets `PORTAL_DEPLOY_KEY`, `PORTAL_KNOWN_HOSTS`; repository variable `PORTAL_SITE`, environment variables `PORTAL_DEPLOY_HOST`, `PORTAL_DEPLOY_USER` ([hosting.md](hosting.md#server-setup-owner-action-once)).
- [x] **Environment `npm`** (2026-12-18): required reviewer, deployment branch `main` only, no administrator bypass, no secret.
- [x] **Ruleset on tags `v*`** (`release-tags`, 2026-12-18): no deletion, no update, no force push, no bypass. Creating a tag needs write access, which only the maintainer has.
- [x] **Secret scanning and push protection** (2026-12-18): on; no open alert.
- [x] **Repository variable** `DCO_REQUIRED=true`: set just before the merge of pull request 11.

Recommended:

- [x] **Actions**: every action used is GitHub-owned and pinned to a full SHA; default token read-only; Actions cannot approve pull requests; approval required for first-time contributors' workflows.
- [x] **Two-factor authentication**: no member of the GitHub organization without it. The organization does not require it yet of future members.
- [ ] **Merge methods**: squash only, head branches deleted automatically. Today the three methods are allowed and branches are kept.
- [ ] **Environment `github-pages`** (alternative only): does not exist; deployment branch `main` only if it is ever created.
- [x] **Private vulnerability reporting** (2026-12-18): on, as [SECURITY.md](../SECURITY.md) relies on it.
- [ ] **Security**: Dependabot alerts and security updates: off.
- [ ] **CODEOWNERS**: a maintainers team instead of the single owner, before external contributions.
- [ ] **Pages** (alternative only, not required): GitHub Pages with "GitHub Actions" as source, if the owners want the fallback ready.

## 5. Production server (portal hosting)

From [hosting.md](hosting.md). Set up on 2026-12-17 with the owners' authorization; first release deployed on 2026-12-19.

- [x] Read-only inspection of the server (2026-12-10): nginx, certbot, logrotate, SSH daemon and isolation checked; configuration adjusted to it ([hosting.md](hosting.md#result-of-the-inspection-2026-12-10-read-only)). Nothing changed on the server.
- [x] Host name chosen by the owners (a subdomain of the company domain, in `PORTAL_SITE`); DNS record created by them (`A`, DNS only), checked on 2026-12-17.
- [x] System user `pictarel` and `/srv/pictarel`; `pictarel-release` installed in `/usr/local/bin` (2026-12-17, [hosting.md](hosting.md#setup-record)).
- [x] Deploy key installed with `restrict,command="/usr/local/bin/pictarel-release"`, in a location owned by root at every level (home, `.ssh`, `authorized_keys`), checked with `namei -l`, so the deployment user cannot modify or replace it; its host key fingerprint checked before it goes into `PORTAL_KNOWN_HOSTS`.
- [x] Virtual host from `tools/deploy/nginx/` (the server runs nginx), certificate with certbot in webroot mode like the other sites, configuration test passed, reload: `setup-server.sh preflight`, `http`, `cert`, `https` on 2026-12-17, owner authorized ([hosting.md](hosting.md#setup-record)). Renewal dry run passed; the other sites' nginx files unchanged.
- [ ] Log retention: the existing nginx logrotate rule applies (52 days, compressed) unless the owners want shorter; the existing monitoring probing `/release.json`, `/`, `/fr/` and the certificate expiry.
- [x] `portal-server.yml` dispatched with `build` (no server change): artifact inspected, origin and audit correct (2026-12-17).

## 6. npm settings

- [x] npm account of the owners and organization `pictarel` (free plan, public packages) created by the owners; scope `@pictarel` theirs (stated by them on 2026-12-17; not readable without their session). No account or token is created on their behalf.
- [ ] Two-factor authentication on that account (security key or passkey preferred), and required for every member of the organization. Not readable from outside: to be confirmed by the owners.
- [x] npm 11.15.0 or later on the machine used for the bootstrap: 11.21.3 on 2026-12-18.
- [x] Bootstrap: 0.1.0-rc.4 of each package published once by an owner (2026-12-18) from the CI-built, checksum-verified tarballs; registry tarballs identical to the candidate.
- [x] Trusted publisher for each package (organization `pictarel`, repository `icons`, workflow `release.yml`, environment `npm`): configured by an owner and used for 0.1.0 on 2026-12-19 ([release.md](release.md#trusted-publishing-conditions)). No token in the repository or its secrets.
- [ ] After 0.1.0 is published through trusted publishing: "Require two-factor authentication and disallow tokens" in each package's Publishing access.

## 7. Owner manual actions

- [ ] Screen reader pass and real devices on the portal (issue to open with the results).
- [x] French wording decided by the owners and applied in 0.1.0-rc.3 ([i18n-review.md](i18n-review.md)).
- [x] Figma workshop: the eight canonical components synchronized with the validated masters on 2026-12-10, previous geometry kept in a history section ([review/figma-sync.md](review/figma-sync.md)). GitHub stays canonical; the workshop stays private until the publication decision.
- [x] Portal copy: "Review edition" and "Proposed collection" replaced together in both languages, in the 0.1.0 pull request.

## 8. Final publication authorizations

Each is an explicit owner decision, recorded in the pull request or issue that acts on it:

- [x] Adopt the license: [pull request 11](https://github.com/pictarel/icons/pull/11) (MIT, DCO, name policy, packages public, 0.1.0-rc.4), merge authorized by the owners on 2026-12-18.
- [x] Bootstrap 0.1.0-rc.4 on npm: decided and started by the owners on 2026-12-18.
- [x] Publish 0.1.0 to npm: authorized by the owners, published on 2026-12-19 ([run](https://github.com/pictarel/icons/actions/runs/50415534494)), tag and GitHub release `v0.1.0`.
- [x] Deploy the portal on the production server: authorized by the owners, done on 2026-12-19 ([run](https://github.com/pictarel/icons/actions/runs/50419367414)).
- [ ] Make the Figma workshop public (outside this repository).

## Launch procedure

The ordered, verifiable procedure (who acts, commands, checks, rollback) is [launch.md](launch.md): decisions and settings, license adoption and the 0.1.0-rc.4 bootstrap candidate, rehearsal on `main`, bootstrap of the four packages by an owner, trusted publishers and 0.1.0 through `release.yml` with provenance, the portal on the production server, checks after the launch.
