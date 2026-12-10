# Launch checklist

Four lists, kept apart on purpose: what machines verify, what needs a legal decision, what only the owners can do in GitHub and npm, and the explicit authorizations. A public release needs every line of all four.

State on 2026-12-10, release candidate **0.1.0-rc.1**. Target first public version: **0.1.0** (validated by the owners).

## 1. Technical controls (automated)

| Control | Where | State |
|---|---|---|
| Repository check: catalog, policy, contract, provenance, manifests, locks, package policy | `pictarel check`, CI | passing |
| Strict validation of the 47 lots | `pictarel validate --strict`, CI | passing |
| Unit, property and pipeline tests, including hostile SVG mutations and path traversal | `npm test`, CI | passing |
| Reproducible distribution build, compared with the committed locks | CI | passing |
| Consumer suite: packed tarballs in React, React 18, Next.js, Vue, Nuxt, Svelte, SvelteKit, four bundlers; publint, Are the Types Wrong | CI, `npm run consumers` | passing |
| Release rehearsal: exact tarball contents, identical bytes twice, no private resource, checksums | CI `release-rehearsal`, `release.yml` | passing; publication gate closed (expected) |
| Portal: build and audit for `/icons/` and `/` (CSP on every page, no third-party request, masters identical, links and sitemap resolve) | CI `portal-build` | passing |
| Portal in Chromium, Firefox, WebKit, desktop and mobile, axe WCAG 2.2 AA | CI `portal-browsers` | passing |
| Private-resource scan of tracked files | CI | passing |
| DCO sign-off | CI `dco` | reports; enforced when `DCO_REQUIRED=true` |
| Resemblance measurement against nine open icon libraries | `tools/review/resemblance.mjs` | run; cases listed for review ([review/resemblance.md](review/resemblance.md)) |

Not automated and still open: a screen reader pass (VoiceOver, NVDA) and real devices; the art review of the 44 optical-area warnings and of the resemblance cases (Astra, dossier delivered 2026-12-10). Masters stay unchanged until that review is delivered and imported. Known CI limitation: Firefox on GitHub-hosted runners (issue #5).

## 2. Legal decisions

From [legal/rights-chain.md](legal/rights-chain.md):

- [ ] Rights holder named by the owners; written chain of title from *Kadryza Icons*.
- [ ] Generation tools listed per lot, their terms checked for open-source redistribution.
- [ ] License confirmed by counsel: MIT for code, drawings and metadata (preferred), or MIT plus CC0 for drawings.
- [ ] Resemblance cases cleared, or the drawings revised by Astra (masters change only through `pictarel import`).
- [ ] Trademark search for "Pictarel"; name policy approved ([legal/TRADEMARKS.draft.md](legal/TRADEMARKS.draft.md)).
- [ ] DCO adopted ([legal/DCO.md](legal/DCO.md)).
- [ ] Portal font notices shipped with the site ([legal/NOTICE.draft](legal/NOTICE.draft)).

## 3. Owner actions (GitHub and npm settings)

Today: private repository, organization on the free plan. Branch protection and rulesets are not available on a private repository on this plan (the API answers 403); they become available when the repository is public. Do not work around this: until then, CI and review are the safeguards.

At or right after the switch to public:

- [ ] **Ruleset on `main`**: pull request required, 1 approval, dismiss stale approvals, require review from code owners, status checks required: `Verify (Node 22)`, `Verify (Node 24)`, `Consumers (...)`, `Release rehearsal (...)`, `Portal build and audit (...)`, `Portal in chromium`, `Portal in firefox`, `Portal in webkit`; block force pushes and deletion; linear history.
- [ ] **Ruleset on tags `v*`**: only maintainers may create; no deletion, no update.
- [ ] **Merge methods**: squash only; delete head branches automatically.
- [ ] **Actions**: allow GitHub-owned actions only (every workflow uses `actions/*`); require actions pinned to a full SHA; default workflow token read-only (already); "Allow GitHub Actions to create and approve pull requests" off (already); fork pull request workflows require approval for first-time contributors.
- [ ] **Environment `npm`**: required reviewers (the maintainers), deployment branch `main` only, no secrets.
- [ ] **Environment `github-pages`**: deployment branch `main` only.
- [ ] **Security**: private vulnerability reporting on (Security tab), Dependabot alerts and security updates on, secret scanning and push protection on (free for public repositories).
- [ ] **CODEOWNERS**: replace the single owner with a maintainers team before accepting external contributions.
- [ ] **Repository variable** `DCO_REQUIRED=true` once the DCO is adopted.
- [ ] **npm**: create the organization `pictarel` (establishes the scope), require two-factor authentication for every member; first publication of each package and trusted publisher configuration as in [release.md](release.md#trusted-publishing-conditions); then disallow token publishing in each package's settings.
- [ ] **Pages**: enable GitHub Pages with "GitHub Actions" as source. A custom domain only once bought and verified; the build supports it (`PICTAREL_SITE`, `PICTAREL_BASE=/`).

## 4. Authorizations

Each is an explicit owner decision, recorded in the pull request or issue that acts on it:

- [ ] Adopt the license (moves `docs/legal/LICENSE.draft` to `LICENSE`, sets `license`, removes `private`, in one reviewed change).
- [ ] Make the repository public.
- [ ] Publish 0.1.0 to npm (`release.yml` with `publish` checked).
- [ ] Deploy the portal (`pages.yml` with `deploy` checked).
- [ ] Make the Figma workshop public (outside this repository).
