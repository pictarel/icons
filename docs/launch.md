# Launch procedure: Pictarel 0.1.0

The complete, ordered path from the validated release candidate (0.1.0-rc.3) to the four packages on npm and the portal on the production server. Every step names who acts and how its result is checked. Nothing here has been run: publishing and deploying need the owners' explicit authorization, step by step.

Who acts:

- **Owner**: needs the owners' identity or two-factor authentication (npm, GitHub settings, legal decisions, server root access if not delegated).
- **Maintainer**: pull requests and workflow dispatches in this repository, after the owners' go-ahead for that step.
- **CI**: GitHub Actions, GitHub-hosted runners.

Conditions that apply throughout: no long-lived token is created anywhere (npm or GitHub); npm publishing goes through trusted publishing (OIDC) except the one-time bootstrap of step 3; the production server's other applications are never modified.

## 0. Decisions and settings before anything moves

Owner, in any order. Each item is a line of [launch-checklist.md](launch-checklist.md).

1. **Rights**: name the rights holder; confirm the chain of title from *Kadryza Icons* ([legal/rights-chain.md](legal/rights-chain.md)); adopt MIT for code and drawings, the DCO, and the name and logo policy. The adoption pull request is prepared and waits for these answers (see step 1).
2. **npm account**: two-factor authentication on the account that owns the organization `pictarel`, preferably a security key or passkey; in the organization settings, require two-factor authentication for every member. Local npm 11.15.0 or later on the machine used for step 3 (`npm --version`).
3. **GitHub, repository settings**:
   - environment `npm`: required reviewer the owner, deployment branches `main` only, no secret;
   - environment `portal-production`: required reviewer the owner, deployment branches `main` only;
   - secret scanning and push protection on; tag ruleset on `v*` (creation by maintainers only, no update, no deletion);
   - with a single maintainer, leave "Prevent self-review" off on both environments, or nobody can approve.
4. **Portal host name**: the subdomain chosen; its DNS record pointing at the production server.

Check: `gh api repos/pictarel/icons/environments --jq '.environments[].name'` lists `npm` and `portal-production`.

## 1. Adopt the license and cut the bootstrap candidate

Maintainer, after the decisions of step 0.1.

1. Complete the prepared adoption pull request with the rights holder's name: `LICENSE` at the root and in each published package, `NOTICE`, `TRADEMARKS.md`, `license: "MIT"`, `private` removed from the four published packages (`@pictarel/core` stays private), package READMEs without "not published", version **0.1.0-rc.4**, CHANGELOG.
2. Green CI and independent verification (four tarballs identical on three machines), merge.
3. Owner: set the repository variable `DCO_REQUIRED` to `true`.

Check: `node tools/release/rehearse.mjs --out <dir> --require-publishable` passes on `main` (the publication gate is open).

## 2. Release candidate rehearsal on `main`

Maintainer: Actions, **Release**, run on `main` with `publish` unchecked.

Check:

- `release-manifest.json`: version `0.1.0-rc.4`, `publishable: true`, `dist_tag: next`;
- `SHA256SUMS` equal to the ones the independent verification printed for the merge commit;
- the build provenance attestation job ran (public repository).

## 3. Bootstrap the four packages

npm attaches a trusted publisher only to a package that exists, so each package's first version is published once by an owner. The bootstrap version is the pre-release **0.1.0-rc.4** under the dist-tag `next`: 0.1.0 itself then goes out through trusted publishing with provenance, and `latest` never points at a version published by hand.

Owner, on a trusted machine, in one sitting:

```sh
gh run download <run id of step 2> -n release-candidate -D pictarel-rc4
cd pictarel-rc4 && sha256sum -c SHA256SUMS          # the bytes CI built
npm --version                                         # 11.15.0 or later
npm login                                             # browser, two-factor; a session, not a stored token
npm whoami
for pkg in svg react vue svelte; do
  npm publish tarballs/pictarel-$pkg-0.1.0-rc.4.tgz --access public --tag next
done                                                  # two-factor prompt per publication
for pkg in svg react vue svelte; do
  npm view @pictarel/$pkg@0.1.0-rc.4 dist.integrity
done                                                  # compare with sha512 of each tarball
```

Do not configure trusted publishers yet if step 4 cannot follow within two days.

Check: `npm view @pictarel/svg dist-tags` shows `next: 0.1.0-rc.4` and no `latest`; `npm view @pictarel/svg@0.1.0-rc.4 dist.integrity` equals `sha512-` plus the base64 SHA-512 of the tarball.

What this version lacks: a provenance attestation (published from a laptop, not from CI). It is a pre-release; 0.1.0 has one.

## 4. Trusted publishers, then 0.1.0

Same day, or within two days: a new trusted publisher expires if no publication succeeds through it within two days.

1. Maintainer: pull request for **0.1.0**: the five versions, `npm run manifest`, CHANGELOG `## [0.1.0]`, README and portal texts that still say "not on npm", "pre-release" or "license to be decided" (`README.md`, package READMEs, `site/src/content/docs/*/index.md`, the framework pages, `site/src/lib/i18n.mjs` `unpublished` and `legal`, "Review edition" and "Proposed collection" together in both languages), the font notices of [NOTICE](../NOTICE) with the SIL Open Font License text reachable from the portal, launch checklist. Green CI and independent verification, merge.
2. Owner, still logged in (or `npm login` again):

   ```sh
   for pkg in svg react vue svelte; do
     npm trust github @pictarel/$pkg --file release.yml --repo pictarel/icons --env npm --allow-publish --yes
   done
   for pkg in svg react vue svelte; do npm trust list @pictarel/$pkg; done
   npm logout                                         # ends the session
   ```

   Equivalent on npmjs.com: each package, Settings, Trusted publishing, GitHub Actions: organization `pictarel`, repository `icons`, workflow `release.yml`, environment `npm`.
3. Maintainer: Actions, **Release**, run on `main` with `publish` **checked**. Owner: approve the `npm` environment.

The workflow checks the gate, rebuilds and compares the tarballs byte for byte, publishes svg, react, vue, svelte (resumable if interrupted), then verifies on the registry: integrity equal to the candidate, provenance attestation present, `latest` pointing at 0.1.0.

Check: `npm view @pictarel/svg@0.1.0 dist.attestations.provenance` names `https://slsa.dev/provenance/v1`; the npm page of each package shows "Built and signed on GitHub Actions".

4. Owner: on npmjs.com, each package, Settings, Publishing access: **Require two-factor authentication and disallow tokens**. Trusted publishing keeps working.
5. Maintainer: tag `v0.1.0` on the release commit, GitHub release from `RELEASE_NOTES.md` with the tarballs and `SHA256SUMS`.

## 5. Portal on the production server

Owner, or the maintainer with root access delegated for this step only. Follow [hosting.md](hosting.md), server setup, which reuses the server's nginx, certbot (webroot snippet and shared TLS options) and logrotate, and touches no other site:

1. Read-only inspection again ([hosting.md](hosting.md#read-only-inspection-before-setup)): nothing changed since 2026-12-10 that the configuration depends on.
2. User `pictarel` with a root-owned home, `/srv/pictarel`, `pictarel-release` in `/usr/local/bin`, deploy key with `restrict,command=...` in a root-owned `authorized_keys` (`namei -l` check).
3. nginx: port 80 block alone, `nginx -t`, reload; `certbot certonly --webroot -w /var/www/certbot -d <host>`; full file, `nginx -t`, reload. A failing `nginx -t` leaves the running configuration untouched.
4. GitHub: environment `portal-production` secrets `PORTAL_DEPLOY_KEY`, `PORTAL_KNOWN_HOSTS` (checked against the server's host key fingerprint); variables `PORTAL_SITE`, `PORTAL_DEPLOY_HOST`, `PORTAL_DEPLOY_USER`.
5. Maintainer: **Portal on own server** with `build`; inspect the artifact. Then with `deploy`; owner approves `portal-production`.

Check (the workflow does the first three and rolls back by itself if one fails):

- the server reports the commit as live (`current`); `https://<host>/release.json` names it;
- security headers present (CSP, HSTS, `X-Content-Type-Options`, `Referrer-Policy`);
- by hand: `/`, `/fr/`, one icon page, one master under `/svg/`, the 404 page; certificate valid and renewed by the existing timer (`certbot renew --dry-run`).

## 6. After the launch

- Install check from the registry in a fresh directory: `npm install @pictarel/react@0.1.0 react react-dom`, then `npm audit signatures` (registry signatures and provenance verified).
- Branch ruleset unchanged; the `npm` environment keeps its reviewer.
- Launch checklist: every line checked, with the date.

## Rolling back

- **npm**: versions are immutable. Point `latest` back (`npm dist-tag add @pictarel/<pkg>@<good> latest`), deprecate the bad version (`npm deprecate`), publish a fix. Both commands need an owner session with two-factor. Unpublishing is limited by npm's policy and is not part of the plan.
- **Portal**: **Portal on own server** with `rollback` (to the previous release, or to a commit id); or on the server, `pictarel-release rollback`. One atomic switch, no rebuild.
- **Server configuration**: remove Pictarel's file from `sites-enabled`, `nginx -t`, reload. Nothing else on the server depends on it.

Sources for the npm rules used here, read on 2026-12-17: [trusted publishers](https://docs.npmjs.com/trusted-publishers), [`npm trust`](https://docs.npmjs.com/cli/v11/commands/npm-trust), [staged publishing](https://docs.npmjs.com/staged-publishing).
