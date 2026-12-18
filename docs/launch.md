# Launch procedure: Pictarel 0.1.0

The complete, ordered path from the validated release candidate (0.1.0-rc.3) to the four packages on npm and the portal on the production server. Every step names who acts and how its result is checked. Nothing here has been run: publishing and deploying need the owners' explicit authorization, step by step.

Who acts:

- **Owner**: needs the owners' identity or two-factor authentication (npm, GitHub settings, legal decisions, server root access if not delegated).
- **Maintainer**: pull requests and workflow dispatches in this repository, after the owners' go-ahead for that step.
- **CI**: GitHub Actions, GitHub-hosted runners.

Conditions that apply throughout: no long-lived token is created anywhere (npm or GitHub); npm publishing goes through trusted publishing (OIDC) except the one-time bootstrap of step 3; the production server's other applications are never modified.

## Operational checklist

What each side does, in order. **Owner** lines need the owners' identity, two-factor authentication or approval; **Maintainer** lines are done without the owners once the step is authorized.

| # | Owner | Maintainer |
|---|---|---|
| 0 | Legal conditions of `docs/legal/status.json` (rights to license, tools, MIT scope and notice, name policy contact, DCO); subdomain; npm two-factor (account and organization); npm 11.15+ locally; GitHub environments `npm` and `portal-production`, secret scanning, tag ruleset | Keeps the license pull request (#11) and the gates up to date |
| 1 | Answers in the license pull request; GO to merge; `DCO_REQUIRED=true` | Records the dates in #11, CI and independent verification, merges |
| 2 | | Release rehearsal on `main`; reports version, gate, sums |
| 3 | `bootstrap.ps1 check`, `verify`, `npm login`, `publish` (two-factor), `status`, `logout` | Gives the run id and the sums to compare |
| 4 | GO for 0.1.0; `npm login`, `bootstrap.ps1 trust -SameDay`, `logout`; approves the `npm` environment; disallows tokens per package | 0.1.0 pull request, merge; dispatches Release with `publish`; registry checks; tag and GitHub release |
| 5 | GO for the server; DNS record; deploy key secrets and variables in GitHub (or delegates them); approves `portal-production` | `setup-server.sh preflight`, `user`, `http`, `cert`, `https` (with root delegated for this step); `build` then `deploy`; `verify` |
| 6 | | Install check from the registry, `npm audit signatures`, checklist dated |

## 0. Decisions and settings before anything moves

Owner, in any order. Each item is a line of [launch-checklist.md](launch-checklist.md).

1. **Rights**: validate the conditions of [legal/status.json](legal/status.json), based on the maintainers' records (rights to license the earlier masters and the catalog, generation tools and their terms, MIT scope and the notice `Copyright (c) 2026 Pictarel`, name policy contact, DCO); adopt MIT for code and drawings, the DCO, and the name and logo policy. The adoption pull request is prepared and waits for these answers (see step 1).
2. **npm account**: two-factor authentication on the account that owns the organization `pictarel`, preferably a security key or passkey; in the organization settings, require two-factor authentication for every member. Local npm 11.15.0 or later on the machine used for step 3 (`npm --version`).
3. **GitHub, repository settings**:
   - environment `npm`: required reviewer the owner, deployment branches `main` only, no secret;
   - environment `portal-production`: required reviewer the owner, deployment branches `main` only;
   - secret scanning and push protection on; tag ruleset on `v*` (no update, no deletion); all in place since 2026-12-18;
   - with a single maintainer, leave "Prevent self-review" off on both environments, or nobody can approve.
4. **Portal host name**: decided on 2026-12-17 (a subdomain of the company domain, kept in `PORTAL_SITE`); its DNS record as in [hosting.md](hosting.md#host-name-dns-and-domain-changes): `A`, DNS only.

Check: `gh api repos/pictarel/icons/environments --jq '.environments[].name'` lists `npm` and `portal-production`.

## 1. Adopt the license and cut the bootstrap candidate

Maintainer, after the decisions of step 0.1.

1. Complete the prepared adoption pull request with the owners' validation date for each condition of `docs/legal/status.json`, the adoption dates and the name policy contact: `LICENSE` (notice `Copyright (c) 2026 Pictarel`) at the root and in each published package, `NOTICE`, `TRADEMARKS.md`, `license: "MIT"`, `private` removed from the four published packages (`@pictarel/core` stays private), package READMEs without "not published", version **0.1.0-rc.4**, CHANGELOG.
2. Green CI and independent verification (four tarballs identical on three machines), merge.
3. Order for the DCO: the commits of this pull request predate the rule, so `DCO_REQUIRED` is set to `true` once its checks are green and just before the merge, never earlier. Every later pull request needs signed-off commits (`git commit -s`).

Check: `node tools/release/rehearse.mjs --out <dir> --require-publishable` passes on `main` (the publication gate is open).

## 2. Release candidate rehearsal on `main`

Maintainer: Actions, **Release**, run on `main` with `publish` unchecked.

Check:

- `release-manifest.json`: version `0.1.0-rc.4`, `publishable: true`, `dist_tag: next`;
- `SHA256SUMS` equal to the ones the independent verification printed for the merge commit;
- the build provenance attestation job ran (public repository).

## 3. Bootstrap the four packages

npm attaches a trusted publisher only to a package that exists, so each package's first version is published once by an owner. The bootstrap version is the pre-release **0.1.0-rc.4** under the dist-tag `next`; 0.1.0 then goes out through trusted publishing with provenance.

`next` keeps the pre-release away from a plain `npm install`. npm does not document what the registry does with `latest` on a package's very first version published under another tag: if it sets `latest` to 0.1.0-rc.4, that lasts until step 4, whose publication moves `latest` to 0.1.0 (the workflow checks it). Step 4 follows the same day.

Owner, on a trusted Windows machine, in PowerShell (Windows PowerShell 5.1 or PowerShell 7), in one sitting. [`tools/release/bootstrap.ps1`](../tools/release/bootstrap.ps1) runs the checks; only `publish` and `trust` change anything, and only after `npm login`.

```powershell
# Once: npm 11.15.0 or later (npm trust). npm 12 needs Node 22.22.2+ or 24.15.0+; npm 11 is enough.
node --version; npm --version
npm install --global npm@11          # from an administrator prompt if Node.js is installed in Program Files

# Repository checkout at the release commit, and the candidate built by CI (run id of step 2)
cd <checkout of pictarel/icons>
gh run download <run id> --repo pictarel/icons --name release-candidate --dir .\release-candidate
                                    # or: Actions, the Release run, artifact release-candidate, unzipped here

.\tools\release\bootstrap.ps1 check                              # versions, registry, no saved npm credential
.\tools\release\bootstrap.ps1 verify -Dir .\release-candidate    # SHA256SUMS, manifest, gate open, integrity
#   compare the printed SHA-256 sums with the Release run and the independent verification

npm login                                                        # browser, two-factor: a session, no stored token
npm whoami
.\tools\release\bootstrap.ps1 publish -Dir .\release-candidate   # four npm publish --access public --tag next,
                                                                 # two-factor per publication, integrity checked
.\tools\release\bootstrap.ps1 status -Dir .\release-candidate    # dist-tags, integrity, access, collaborators
.\tools\release\bootstrap.ps1 logout                             # ends the session, checks .npmrc is clean
```

If PowerShell refuses to run the script (execution policy), run it for this session only: `powershell -ExecutionPolicy Bypass -File .\tools\release\bootstrap.ps1 check`. The script calls `npm.cmd`, never the `npm.ps1` shim.

The same, by hand, for one package (what the script does):

```powershell
(Get-FileHash -Algorithm SHA256 .\release-candidate\tarballs\pictarel-svg-0.1.0-rc.4.tgz).Hash.ToLower()
npm publish .\release-candidate\tarballs\pictarel-svg-0.1.0-rc.4.tgz --access public --tag next
npm view @pictarel/svg@0.1.0-rc.4 dist.integrity    # sha512- and the base64 SHA-512 printed by verify
npm view @pictarel/svg dist-tags
npm access get status @pictarel/svg                  # public
npm access list collaborators @pictarel/svg
```

`publish` refuses a version without a pre-release suffix and the tag `latest`; if interrupted, run it again: a version already on the registry with the same bytes is skipped, with other bytes it stops.

Do not configure trusted publishers yet if step 4 cannot follow within two days.

Check: `status` shows `next: 0.1.0-rc.4` for the four packages, access `public`, integrity equal to the local tarball. What this version lacks: a provenance attestation (published from a workstation, not from CI). It is a pre-release; 0.1.0 has one.

## 4. Trusted publishers, then 0.1.0

Same day, or within two days: a new trusted publisher expires if no publication succeeds through it within two days.

1. Maintainer: pull request for **0.1.0**: the five versions, `npm run manifest`, CHANGELOG `## [0.1.0]`, README and portal texts that still say "not on npm", "pre-release" or "license to be decided" (`README.md`, package READMEs, `site/src/content/docs/*/index.md`, the framework pages, `site/src/lib/i18n.mjs` `unpublished` and `legal`, "Review edition" and "Proposed collection" together in both languages), launch checklist. (The font notices are already served at `/notices/`, read from the installed font packages at build time.) Green CI and independent verification, merge.
2. Owner, in PowerShell, once the 0.1.0 pull request is merged and the publication can follow the same day:

   ```powershell
   npm login
   .\tools\release\bootstrap.ps1 trust -SameDay     # four trusted publishers, then npm trust list for each
   .\tools\release\bootstrap.ps1 logout
   ```

   For each package the script runs `npm trust github @pictarel/<pkg> --file release.yml --repository pictarel/icons --environment npm --allow-publish --yes`. In npm 11.15 and later (checked with 11.21.3 and 12.2.3), `--file` is required and at least one permission flag is required: without `--allow-publish` the command fails with "At least one permission flag is required". `--allow-stage-publish` is not given: staged publishing is not used. Equivalent on npmjs.com: each package, Settings, Trusted publishing, GitHub Actions: organization `pictarel`, repository `icons`, workflow `release.yml`, environment `npm`.
3. Maintainer: Actions, **Release**, run on `main` with `publish` **checked**. Owner: approve the `npm` environment.

The workflow checks the gate, rebuilds and compares the tarballs byte for byte, publishes svg, react, vue, svelte (resumable if interrupted), then verifies on the registry: integrity equal to the candidate, provenance attestation present, `latest` pointing at 0.1.0.

Check: `npm view @pictarel/svg@0.1.0 dist.attestations.provenance` names `https://slsa.dev/provenance/v1`; the npm page of each package shows "Built and signed on GitHub Actions".

4. Owner: on npmjs.com, each package, Settings, Publishing access: **Require two-factor authentication and disallow tokens**. Trusted publishing keeps working.
5. Maintainer: tag `v0.1.0` on the release commit, GitHub release from `RELEASE_NOTES.md` with the tarballs and `SHA256SUMS`.

## 5. Portal on the production server

Owner, or the maintainer with root access delegated for this step only. [`tools/deploy/setup-server.sh`](../tools/deploy/setup-server.sh) runs the setup of [hosting.md](hosting.md#server-setup) step by step, on the server's existing nginx and certbot (webroot snippet, shared TLS options, renewal timer, logrotate); it writes only Pictarel's own files and checks every nginx change with `nginx -t` before the reload, restoring Pictarel's previous files if the check fails. On the server, as root, from a checkout of the release commit:

```sh
H=<host>                                          # the confirmed subdomain
tools/deploy/setup-server.sh preflight "$H"       # read only: nginx, certbot, sshd, space, conflicts, DNS
tools/deploy/setup-server.sh user "$H" pictarel-ci.pub   # public half of a key generated off the server
tools/deploy/setup-server.sh http "$H"            # port 80 alone: ACME webroot and redirect
tools/deploy/setup-server.sh cert "$H" [account] # certbot certonly --webroot, like the other sites; the ACME account id when the server has several
tools/deploy/setup-server.sh https "$H"           # full virtual host in place of the port 80 one
```

Done on 2026-12-17 up to `https` ([hosting.md](hosting.md#setup-record)); `user` waits for the environment below.

Then:

1. GitHub (owner): environment `portal-production` secrets `PORTAL_DEPLOY_KEY` (private half) and `PORTAL_KNOWN_HOSTS` (`ssh-keyscan` line, checked against `ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub` on the server); variables `PORTAL_SITE` (`https://<host>`), `PORTAL_DEPLOY_HOST`, `PORTAL_DEPLOY_USER` (`pictarel`). The private key is then deleted from the machine that generated it.
2. Maintainer: **Portal on own server** with `build`; inspect the artifact. Then with `deploy`; owner approves `portal-production`.
3. On the server: `tools/deploy/setup-server.sh verify "$H"` (key location owned by root at every level and not writable by `pictarel`, restricted key, release script identical to the repository, virtual host enabled, security headers served).

Check (the workflow does the first three and rolls back by itself if one fails):

- the server reports the commit as live (`current`); `https://<host>/release.json` names it;
- security headers present (CSP, HSTS, `X-Content-Type-Options`, `Referrer-Policy`);
- by hand: `/`, `/fr/`, `/notices/`, one icon page, one master under `/svg/`, the 404 page; certificate valid and renewed by the existing timer (`certbot renew --dry-run --cert-name <host>`).

## 6. After the launch

- Install check from the registry in a fresh directory: `npm install @pictarel/react@0.1.0 react react-dom`, then `npm audit signatures` (registry signatures and provenance verified).
- Branch ruleset unchanged; the `npm` environment keeps its reviewer.
- Launch checklist: every line checked, with the date.

## Rolling back

- **npm**: versions are immutable. Point `latest` back (`npm dist-tag add @pictarel/<pkg>@<good> latest`), deprecate the bad version (`npm deprecate`), publish a fix. Both commands need an owner session with two-factor. Unpublishing is limited by npm's policy and is not part of the plan.
- **Portal**: **Portal on own server** with `rollback` (to the previous release, or to a commit id); or on the server, `pictarel-release rollback`. One atomic switch, no rebuild.
- **Server configuration**: `tools/deploy/setup-server.sh remove <host>` takes Pictarel's file out of `sites-enabled`, checks with `nginx -t` and reloads. Nothing else on the server depends on it.

Sources for the npm rules used here, read on 2026-12-17: [trusted publishers](https://docs.npmjs.com/trusted-publishers), [`npm trust`](https://docs.npmjs.com/cli/v11/commands/npm-trust), [staged publishing](https://docs.npmjs.com/staged-publishing).
