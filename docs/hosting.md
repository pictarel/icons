# Hosting the portal

Decision (owners, 2026-12-10): the portal is hosted on the project's own production server. GitHub Pages stays a working alternative, not a dependency.

The portal stays a static Astro site because that is what the product needs: every page is known at build time, the catalog changes only with a release, and nothing is personal or transactional. It needs no permanent Node.js process, no database and no server-side code; the web server sends files. This is a functional choice, not a resource constraint: production has ample capacity.

Nothing here is deployed or installed yet. Every server step below is an owner action, and every deployment is an explicit release decision.

## Overview

```
GitHub Actions (hosted runner)                         production server
--------------------------------                       -------------------------------------------
check, validate --strict, unit tests                   existing reverse proxy (nginx or Caddy)
astro build (base /, origin PORTAL_SITE)                 one virtual host, TLS from the existing ACME
audit-build.mjs (CSP, no third party,                    root /srv/pictarel/current  (symlink)
  masters identical, links, sitemap)                   /srv/pictarel/releases/<commit>/  (read-only)
precompress (.br, .gz), release.json                   /usr/local/bin/pictarel-release  (forced command)
portal.tar.gz + SHA-256  --- ssh, pinned host key ---> receive -> activate -> verify (or roll back)
```

| Piece | Where | Role |
|---|---|---|
| [`.github/workflows/portal-server.yml`](../.github/workflows/portal-server.yml) | CI | manual only; `build` (default) makes the artifact and touches no server; `deploy` and `rollback` act on production |
| [`tools/deploy/precompress.mjs`](../tools/deploy/precompress.mjs) | CI | Brotli 11 and gzip 9 siblings of text files, deterministic |
| [`tools/deploy/pictarel-release.sh`](../tools/deploy/pictarel-release.sh) | server | receive, activate, rollback, list, current; the only thing the deploy key can run |
| [`tools/deploy/nginx/`](../tools/deploy/nginx/) | server | virtual host and security headers for an existing nginx |
| [`tools/deploy/caddy/Caddyfile`](../tools/deploy/caddy/Caddyfile) | server | the same for an existing Caddy |

No new service is introduced: the existing reverse proxy, certificate client, log rotation and monitoring are reused. The release script is a short bash script using `tar`, `sha256sum` and `ln`.

## Isolation

- **Host name**: initially a subdomain of the company domain, later a Pictarel domain if one is bought. The name lives only in the repository variable `PORTAL_SITE` (and the server configuration), never in the repository: the build takes it from the environment.
- **System user** `pictarel`, no password, no sudo, owner of `/srv/pictarel` only. The web server reads the files (world-readable, not writable); it never writes there.
- **Deploy key**: an ed25519 key used only by the workflow, restricted in `~pictarel/.ssh/authorized_keys`:
  `restrict,command="/usr/local/bin/pictarel-release" ssh-ed25519 AAAA... pictarel-ci`
  `restrict` removes port, agent and X11 forwarding and the terminal; the forced command means the key can only run the five operations of the release script, whatever the client asks.
- **Fixed scope**: called through the key, the script ignores every environment variable (`PICTAREL_ROOT` and the others) and works only under `/srv/pictarel`; release ids must be 40-character commit SHAs, so no argument can name a path.
- **Releases** are read-only once received, never edited in place. A release is refused if its checksum differs, if it contains a link (symbolic or hard), a special file, an absolute path or `..`, if it would unpack to more than 1 GiB or 50 000 entries (checked from the headers before anything is written), if `index.html` or `404.html` is missing, or if its `release.json` names another commit. Unpacking happens in a fresh directory under `/srv/pictarel/incoming`, without the archive's owners or permissions, and set-id bits are cleared.
- **Arguments**: the operation is read from `SSH_ORIGINAL_COMMAND`, split on spaces only (no shell, no glob, no substitution); each operation takes an exact number of arguments, and every id must match `^[0-9a-f]{40}$` under the `C` locale, whatever locale the client sends. Nothing the client sends names a file: paths exist only as `/srv/pictarel/releases/<id>`.
- **One operation at a time**: a lock (`/srv/pictarel/.lock`) serializes receive, switch and prune.
- **Security review (2026-12-10)**: paths, archives (traversal, links, size), symbolic links (only `current`, written by the script, relative, replaced by `rename`) and arguments were reviewed against the server as inspected; each refusal is covered by `tools/deploy/test/deploy.test.mjs`. What the review relies on: the key's `restrict` and forced command, `PermitUserEnvironment` off on the server, and `authorized_keys` not writable by the `pictarel` user (setup step 4).
- **Virtual host**: its own server block, logs and certificate; other projects on the server are untouched. Only GET and HEAD are answered.
- **CI side**: the `portal-production` environment holds the key and requires a reviewer; the job runs only on `main`; the host key is pinned (`StrictHostKeyChecking yes`).

## Host name, DNS and domain changes

Decision (owners, 2026-12-17): the portal's official address is, for now, a subdomain of the company domain, until the project buys a domain of its own. The name lives only in the repository variable `PORTAL_SITE` and in the server's nginx file, never in the repository.

**DNS record** (zone managed at Cloudflare, read on 2026-12-17: no wildcard record, no CAA record, apex served directly by the production server, no IPv6 published):

| Type | Name | Content | Proxy status | TTL |
|---|---|---|---|---|
| `A` | the subdomain label | the production server's IPv4 address (the one the apex already points at) | **DNS only** | Auto |

- **DNS only**, not proxied: TLS ends on the server with Pictarel's own certificate, the HSTS header and the CSP are the server's, and no intermediary sets cookies or reads traffic on the portal.
- An `A` record rather than a `CNAME` to the apex: the portal does not follow a future move of the apex.
- No `AAAA` until the server's IPv6 is confirmed to answer on 80 and 443 (the nginx file already listens on IPv6).
- No CAA record exists, so Let's Encrypt may issue; if one is added later for the zone, it must allow `letsencrypt.org`.

**Before the virtual host exists.** The owners created the record on 2026-12-17 (checked from two public resolvers: `A` to the server, not proxied, no `AAAA`, `CNAME` or CAA). Until `setup-server.sh http`, `cert` and `https` have run, nginx answers the name with its default site, which belongs to another application: HTTP redirects to HTTPS, and HTTPS presents that application's certificate, so browsers stop with a certificate error. Nothing of Pictarel is exposed, but the name is not isolated until the setup runs; the setup steps follow the record without delay once authorized. Whether the server's default site should refuse unknown names (`return 444` and a self-signed certificate for `default_server`) is the owners' decision about the other applications, outside Pictarel's files.

**Changing the domain later** touches only deployment settings: a new DNS record, `setup-server.sh http|cert|https <new host>` (then `remove <old host>`, after a redirect period if wanted), and `PORTAL_SITE`. Nothing else depends on the host:

- the npm packages carry no portal address: `homepage` points at the package's page in the GitHub repository, and `pictarel check` refuses anything else, because published metadata is immutable;
- imports, component names, the catalog (`icons.json`, identifiers) and every public interface are independent of the host;
- the portal's own links are relative to its base path; absolute URLs (canonical, sitemap, alternates) come from `PORTAL_SITE` at build time.

## Isolation from the other applications of the parent domain

The portal shares a parent domain and a server with other applications, including a payment application. It must not be able to read, change or weaken anything of theirs, even while it uses their parent domain. What holds this, and how it is checked:

| Area | What holds it | Check |
|---|---|---|
| Cookies | The portal never reads or writes cookies, sets none in nginx, and keeps no state beyond its own origin (`localStorage` theme only, origin-scoped). Browsers still send it any cookie another application sets for the whole parent domain: the access log never records cookies or headers beyond the user agent and referrer, and no script could read them (scripts by hash only, no third party). | `audit-build.mjs` refuses `document.cookie`, `cookieStore`, `document.domain` and service workers; the CSP check; the log format in `pictarel.conf` |
| Requests to other applications | The page policy allows connections to its own origin only (`connect-src 'self'`), no form (`form-action 'none'`), no framing (`frame-ancestors 'none'`). A portal page cannot send a request to another subdomain from script or form, which matters because subdomains of one domain are the same site for `SameSite` cookies. | `audit-build.mjs` (CSP on every page, no form element) |
| HSTS | `includeSubDomains` on the portal's host covers only names under it, never its siblings or the apex. No preload. | `pictarel-headers.conf` |
| Certificate | Its own certificate for its host only (certbot webroot), never a shared or wildcard certificate. | `setup-server.sh cert` |
| Secrets | Only the portal's own deploy key (environment `portal-production`), used for nothing else. No secret, credential or configuration of another application enters the repository, the CI or the portal. | `tools/audit/private-resources.mjs` before every push; environment secrets listed in `docs/launch.md` |
| Server permissions | System user `pictarel` in its own group and no other, no password, no sudo; its key runs only `pictarel-release`; its key location belongs to root. It can write only `/srv/pictarel`. It needs nothing from the other applications and has no shell to read their world-readable files. | `setup-server.sh preflight`, `verify` |
| Server resources | Static files only: no process, no database, no port of its own. Connections per client limited in its virtual host; releases limited in size and number; logs under the existing rotation. | `pictarel.conf`, `pictarel-release.sh` |
| nginx | One file of its own; every change checked with `nginx -t` before the reload, Pictarel's files restored if the check fails; no other site's file is read for writing. | `setup-server.sh`, its tests |

Recommended on the other applications' side, outside this repository and only by their owners: session cookies host-only (no `Domain` attribute, ideally the `__Host-` prefix), so that no subdomain receives or can overwrite them; secret files not world-readable. The public headers of the apex, read on 2026-12-17, set no cookie and no HSTS.

## HTTPS, compression, cache, headers

- **HTTPS**: certificate from the server's existing ACME client (nginx) or Caddy's automatic HTTPS. HTTP redirects to HTTPS; HSTS one year.
- **Compression**: precompressed in CI (Brotli 11, gzip 9), served with `brotli_static`/`gzip_static` (nginx) or `precompressed br gzip` (Caddy). Nothing is compressed per request. On the production server as inspected, nginx has no Brotli module: gzip is served there (see the inspection result below).
- **Cache**:

  | Path | Cache-Control | Why |
  |---|---|---|
  | `/_assets/*` | `public, max-age=31536000, immutable` | file names carry a content hash |
  | `*.svg`, `*.json`, `*.xml`, `*.txt`, `*.woff2` | `public, max-age=3600, must-revalidate` | stable names (masters, sprite, metadata) |
  | pages | `no-cache` | a release or a rollback is visible at once |
  | `/release.json` | `no-store` | deployment and monitoring marker |

- **Security headers**: every page already carries its CSP in a `<meta>` element (scripts and styles by hash, enforced by `audit-build.mjs`). The server adds what a `<meta>` cannot: `Content-Security-Policy: frame-ancestors 'none'; base-uri 'none'; object-src 'none'; form-action 'none'` (both policies apply), plus `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` and `Cross-Origin-Opener-Policy: same-origin`. `Cross-Origin-Resource-Policy` is not set, so masters can still be embedded from other sites.

## Logs and monitoring

- **Access log**: JSON, one file per virtual host; the client address is truncated (last IPv4 octet, last 80 bits of IPv6). Retention: the existing nginx logrotate rule, which already covers `/var/log/nginx/*.log` (daily, 52 rotations, compressed); a second rule for the same files would conflict. Shorter retention for Pictarel alone would need its logs outside that pattern: an owner decision. No cookie is set; there is no analytics script.
- **Error log**: separate file, level `warn`.
- **Deploy log**: `/srv/pictarel/deploy.log`, one line per receive, activate, rollback and prune.
- **Monitoring**, with the existing monitoring service: an HTTPS probe of `/release.json` (expects 200 and the live commit), of `/` and of `/fr/` (200, `strict-transport-security` present); certificate expiry; the 5xx rate from the access log (a static site should have none). No agent is added.

## Read-only inspection before setup

When SSH access to the production server works again, these checks confirm the strategy fits; each is a read, nothing is changed:

- Reverse proxy and version (`nginx -v` or `caddy version`), how sites are laid out (`sites-enabled`, `conf.d` or a Caddyfile with imports), and whether `ngx_brotli` is loaded.
- Certificate client in use (certbot, acme.sh or Caddy) and how other sites get their certificates.
- Log rotation already applied to the proxy's logs, and the monitoring service in use.
- Isolation of the other applications: their directories are not readable by an unrelated user (`namei -l`, `stat`), their service users and groups, so that a new `pictarel` user in no shared group can reach none of them.
- `sshd -T` (or the configuration files): `AcceptEnv`, `PermitUserEnvironment`, `AllowUsers`/`AllowGroups`, so the deploy key's forced command and `restrict` take effect.
- Free disk space for about ten releases (about 30 MiB each, precompressed files included).

The result is recorded in this document before any change is proposed.

### Result of the inspection (2026-12-10, read only)

Nothing was changed on the server. Host names and addresses of the other services are deliberately not recorded here.

| Check | Observed | Consequence for Pictarel |
|---|---|---|
| Reverse proxy | nginx 1.30.8 active on 80 and 443, one file per site in `sites-enabled` (31 sites); Caddy 2.6.2 installed but inactive | Use `tools/deploy/nginx/pictarel.conf` as one more file in `sites-enabled`; the Caddyfile stays an alternative, not used here |
| nginx modules | `gzip_static`, HTTP/2 and HTTP/3 built in; no `ngx_brotli` loaded | `brotli_static` commented out in the configuration; the `.gz` files are served, the `.br` files are unused until the module is added (owner decision) |
| Certificates | certbot, renewed by `certbot.timer`; sites include a shared ACME snippet (webroot `/var/www/certbot`) and certbot's shared TLS options | The configuration includes the same snippet and options; the certificate is requested with certbot's webroot mode, like the other sites |
| Logs | logrotate rule for `/var/log/nginx/*.log`: daily, 52 rotations, compressed | Pictarel's two log files fall under it; no new rule |
| Monitoring | monitoring and error-tracking dashboards are served as sites of the same nginx; no host agent runs as a systemd service | An external availability check on `/release.json` is enough; nothing to install for Pictarel |
| Worker user | nginx workers run as `www-data` | Releases are made world-readable by the release script (`a+rX`); nothing to add |
| SSH daemon | password login off, root by key only, `AcceptEnv LANG LC_*`, `PermitUserEnvironment` not enabled, no `AllowUsers`/`AllowGroups` | The deploy key's `restrict` and forced command take effect; the script ignores the environment anyway |
| Other applications | several static roots and service directories are world-readable (`755`), one is root-only (`750`); `/srv/pictarel` does not exist yet | A `pictarel` user could read world-readable files of other sites with a shell. Isolation therefore rests on the deploy key having no shell (`restrict,command=...`), and on that user being in no group of another service (`useradd --system`, no supplementary group). Tightening the other applications' modes is outside Pictarel's scope |
| Resources | 8 CPU, 24 GB RAM, 120 GB free on `/`; load average 24 at inspection time | The owners confirmed that this load comes from usual temporary jobs and returns to normal: not a capacity matter. A release is about 30 MiB and serving static files costs little |


## Server setup (owner action, once)

Nothing below has been done; each step changes the production server and needs the owners' go-ahead.

[`tools/deploy/setup-server.sh`](../tools/deploy/setup-server.sh) runs steps 2 to 5 (`preflight`, `user`, `http`, `cert`, `https`, then `verify`; `remove` takes the virtual host out again), with the checks written below; its refusals are covered by `tools/deploy/test/setup-server.test.mjs`. The steps stay documented here so that each can be read, or done by hand, before it runs.

1. DNS: an `A`/`AAAA` (or `CNAME`) record for the chosen subdomain.
2. `useradd --system --user-group --no-create-home --shell /bin/bash pictarel` (no supplementary group; the home path is the default one), then `install -d -m 755 ~pictarel` owned by root (an empty home: no file the user could edit); `install -d -o pictarel -g pictarel -m 755 /srv/pictarel`. The release directory is the only place the user can write.
3. `install -o root -g root -m 755 tools/deploy/pictarel-release.sh /usr/local/bin/pictarel-release`.
4. Generate the deploy key pair off the server; put the public key in `~pictarel/.ssh/authorized_keys` with `restrict,command="/usr/local/bin/pictarel-release"`. Every level of the key's location belongs to root: the home directory `~pictarel` (`755`, step 2), `~pictarel/.ssh` (`755`) and `authorized_keys` (`644`). The deployment user can then neither edit the file, nor replace it, nor rename the directory that holds it, so it can never lift its own restrictions; sshd's `StrictModes` accepts this layout. Check with `namei -l ~pictarel/.ssh/authorized_keys` (root at every level) and `sudo -u pictarel test -w ~pictarel/.ssh/authorized_keys || echo protected`.
5. Web server (nginx, as on the production server): copy `pictarel-headers.conf` to `/etc/nginx/snippets/`; put `tools/deploy/nginx/pictarel.conf` in `sites-available` with `portal.example.org` replaced. The certificate does not exist yet, so the HTTPS block cannot load at first: enable the port 80 block alone (`map`, `log_format` and the first `server`), `nginx -t`, reload; run `certbot certonly --webroot -w /var/www/certbot -d <host>` like the other sites; then enable the full file, `nginx -t`, reload. `nginx -t` failing leaves the running configuration untouched: never reload without it.
6. GitHub: environment `portal-production` (required reviewers, branch `main` only) with secrets `PORTAL_DEPLOY_KEY` (private key) and `PORTAL_KNOWN_HOSTS` (the server's `ssh-keyscan` line, checked against the server's fingerprint); repository variables `PORTAL_SITE` (`https://<host>`), `PORTAL_DEPLOY_HOST`, `PORTAL_DEPLOY_USER` (`pictarel`).
7. Dry run: dispatch `portal-server.yml` with `build` and inspect the artifact. Then a first `deploy` once publication is authorized.

## Setup record

2026-12-17, authorized by the owners, from a checkout of `main` on the server, as root through `sudo`:

| Step | Result |
|---|---|
| `preflight` | OK: nginx 1.30.9 and `nginx -t` passing, ACME snippet and webroot, shared TLS options, certbot and its timer, `PermitUserEnvironment no`, free space, no other site answering for the name, DNS pointing at the server |
| `http` | port 80 virtual host enabled, `nginx -t`, reload |
| `cert` | two ACME accounts exist on the server; the certificate was requested with the account used by most existing renewals (`cert <host> <account>`, the step now refuses to guess). Let's Encrypt certificate for the name only, renewal in webroot mode, `certbot renew --dry-run` passed |
| `https` | full virtual host in place of the port 80 one, headers snippet, `nginx -t`, reload |
| Other sites | SHA-256 of `nginx.conf`, every file in `sites-enabled`, `snippets` and `conf.d` taken before and after: the only differences are Pictarel's two new files |
| From outside | certificate for the name, security headers present, no cookie, `POST` refused (405), HTTP redirected to HTTPS; 404 until a first release is deployed; the apex unchanged |

Then, the same day, once the owners had created the GitHub environments (`portal-production`: the owner as required reviewer, `main` only):

| Step | Result |
|---|---|
| Deploy key | ed25519 key dedicated to Pictarel, generated off the server in a temporary directory; the private half went straight into the `PORTAL_DEPLOY_KEY` secret of `portal-production`, then the local file was overwritten and removed. It exists nowhere else: not in the repository, a log, an artifact or a report |
| `user` | system user `pictarel`, own group only, password locked, no sudo; home, `.ssh` and `authorized_keys` owned by root at every level (`namei -l`); `restrict,command="/usr/local/bin/pictarel-release"`; `/srv/pictarel` the only place it can write (43 sensitive locations and every site root checked); TLS private keys and `/etc/shadow` unreadable |
| Forced command, tested with the key from outside | `list` and `current` answer; any other command, an interactive shell (no terminal), sftp, a path or a short id as release id are refused; a forwarded port carries nothing; an environment variable sent by the client changes nothing |
| `verify` | OK: key location, restricted key, release script identical to the repository, virtual host enabled, security headers served |
| GitHub | repository variable `PORTAL_SITE`; environment variables `PORTAL_DEPLOY_HOST`, `PORTAL_DEPLOY_USER`; environment secrets `PORTAL_DEPLOY_KEY`, `PORTAL_KNOWN_HOSTS` (the server's ed25519 host key, read from the server's own file and compared with what the network presents) |
| Build only | `portal-server.yml` with `build`: the site builds and passes its audit for the configured origin (after the audit fix that came with this record); nothing sent to the server |

Observed, outside Pictarel's scope (owners' decision, not changed): the payment application is served under a different registrable domain, so its cookies can never reach the portal's host; the one company-domain host it uses redirects to the apex and sets no cookie. Some environment files of that application's dashboard are world-readable (`664`) on the server: the deployment user cannot read them in practice, because its key runs only the release script, but their mode should be `600` or `640` on that application's side.

The first deployment of the portal (`portal-server.yml` with `deploy`) waits for the owners' authorization.

## Deploying

Dispatch **Portal on own server** on `main` with `deploy`. The workflow builds and audits, uploads the tarball, the server verifies and unpacks it beside the live release, then switches the `current` symlink in one `rename`. The workflow then checks that the server reports the new commit, that `https://<host>/release.json` serves it, and that the security headers are present. If any check fails, it switches back to the release that was live before.

## Rolling back

Any of these, fastest first:

- Workflow: dispatch **Portal on own server** with `rollback` (empty `rollback_to` returns to the previous release; or give a commit SHA still on the server).
- From an operator machine with the deploy key: `ssh pictarel@<host> rollback` or `ssh pictarel@<host> "rollback <commit>"`; `ssh pictarel@<host> list` shows the releases kept (the five most recent, plus the live and the previous ones).
- On the server, as `pictarel`: `pictarel-release rollback`.

A rollback is a symlink switch: no rebuild, no download, effective on the next request. Pages are served with `no-cache`, so browsers revalidate at once.

## GitHub Pages as an alternative

[`.github/workflows/pages.yml`](../.github/workflows/pages.yml) still builds and audits the portal for `https://pictarel.github.io/icons/` (or a root custom domain) and publishes only with `deploy: true`. It is kept working, so the project could move if the server were unavailable, but nothing depends on it. GitHub Pages cannot send response headers: there, the `<meta>` CSP is the only policy and `frame-ancestors` is not enforced.
