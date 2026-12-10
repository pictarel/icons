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
- **Releases** are read-only once received, never edited in place. A release is refused if its checksum differs, if it contains a link, a special file, an absolute path or `..`, if `index.html` or `404.html` is missing, or if its `release.json` names another commit.
- **Virtual host**: its own server block, logs and certificate; other projects on the server are untouched. Only GET and HEAD are answered.
- **CI side**: the `portal-production` environment holds the key and requires a reviewer; the job runs only on `main`; the host key is pinned (`StrictHostKeyChecking yes`).

## HTTPS, compression, cache, headers

- **HTTPS**: certificate from the server's existing ACME client (nginx) or Caddy's automatic HTTPS. HTTP redirects to HTTPS; HSTS one year.
- **Compression**: precompressed in CI (Brotli 11, gzip 9), served with `brotli_static`/`gzip_static` (nginx) or `precompressed br gzip` (Caddy). Nothing is compressed per request.
- **Cache**:

  | Path | Cache-Control | Why |
  |---|---|---|
  | `/_assets/*` | `public, max-age=31536000, immutable` | file names carry a content hash |
  | `*.svg`, `*.json`, `*.xml`, `*.txt`, `*.woff2` | `public, max-age=3600, must-revalidate` | stable names (masters, sprite, metadata) |
  | pages | `no-cache` | a release or a rollback is visible at once |
  | `/release.json` | `no-store` | deployment and monitoring marker |

- **Security headers**: every page already carries its CSP in a `<meta>` element (scripts and styles by hash, enforced by `audit-build.mjs`). The server adds what a `<meta>` cannot: `Content-Security-Policy: frame-ancestors 'none'; base-uri 'none'; object-src 'none'; form-action 'none'` (both policies apply), plus `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` and `Cross-Origin-Opener-Policy: same-origin`. `Cross-Origin-Resource-Policy` is not set, so masters can still be embedded from other sites.

## Logs and monitoring

- **Access log**: JSON, one file per virtual host; the client address is truncated (last IPv4 octet, last 80 bits of IPv6). Proposed retention 14 days (Caddy `roll_keep_for`, or the existing logrotate rule for nginx). No cookie is set; there is no analytics script.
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

## Server setup (owner action, once)

Nothing below has been done; each step changes the production server and needs the owners' go-ahead.

1. DNS: an `A`/`AAAA` (or `CNAME`) record for the chosen subdomain.
2. `useradd --system --create-home --shell /bin/bash pictarel`; `install -d -o pictarel -g pictarel -m 755 /srv/pictarel`.
3. `install -o root -g root -m 755 tools/deploy/pictarel-release.sh /usr/local/bin/pictarel-release`.
4. Generate the deploy key pair off the server; put the public key in `~pictarel/.ssh/authorized_keys` with `restrict,command="/usr/local/bin/pictarel-release"`.
5. Web server: copy `tools/deploy/nginx/pictarel.conf` to the sites directory and `pictarel-headers.conf` to `/etc/nginx/snippets/` (or the Caddy block), replace `portal.example.org`, obtain the certificate with the existing ACME client, `nginx -t` then reload.
6. GitHub: environment `portal-production` (required reviewers, branch `main` only) with secrets `PORTAL_DEPLOY_KEY` (private key) and `PORTAL_KNOWN_HOSTS` (the server's `ssh-keyscan` line, checked against the server's fingerprint); repository variables `PORTAL_SITE` (`https://<host>`), `PORTAL_DEPLOY_HOST`, `PORTAL_DEPLOY_USER` (`pictarel`).
7. Dry run: dispatch `portal-server.yml` with `build` and inspect the artifact. Then a first `deploy` once publication is authorized.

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
