# Infrastructure and costs

Pictarel costs nothing to run today and should stay that way: no paid service, no hosted runner of its own.

## Where work runs

| Work | Runs on | Why |
|---|---|---|
| CI on pull requests and `main` (`ci.yml`) | GitHub-hosted runners (`ubuntu-latest`) | isolated per job, no shared state with other projects, nothing to maintain |
| Release (`release.yml`), portal deployment (`portal-server.yml`) and Pages (`pages.yml`) | GitHub-hosted runners | OIDC identity and attestations come from GitHub's runners; a self-hosted runner would widen the trust boundary of a publication |
| The public portal | the project's own production server, separate from the CI/CD machine ([hosting.md](hosting.md)) | static files behind the existing reverse proxy; no Node.js process, no database |
| Interactive reproduction of a CI failure, heavy local checks (portal build, browsers, consumer suite, resemblance review) | the shared development machine, through `tools/dev/heavy.sh` | the maintainers' workstation is too small for browser and framework installs |
| Editing, `npm test`, `pictarel check` | any workstation | light, no dependency |

Pictarel does **not** use the self-hosted runners of the shared development machine and should not: that machine already serves the runners of other projects, and its saturation is what made Pictarel's earlier browser runs there unreliable. Moving Pictarel's CI onto it would make both worse.

## Minutes

Measured on the run that merged phase 3 (2026-12-10): Verify 2 × 45 s, Consumers 4 min, Portal 6 min 40 s, about 12 runner-minutes per full run. The current layout (portal built once, one browser engine per runner) trades about 2 extra minutes of setup for runs that do not depend on three browsers sharing four vCPUs.

- **Public repository**: standard GitHub-hosted runners (Linux x64 and arm64, macOS, Windows) cost nothing. `verification.yml` uses that to rebuild the release on three independent machines.
- **Test selection** (`changes` job): a pull request that touches only documentation outside the portal skips the consumer suite; one that does not touch the portal, catalog or packages skips the browsers. Pushes to `main` and workflow changes run everything.
- **Caches**: npm downloads for the portal are cached by `actions/setup-node` from `site/package-lock.json`. Browsers are installed per engine (one per job), not all three.
- **Concurrency**: a new push cancels the running CI of the same branch; releases never cancel each other.
- **Public repository**: standard GitHub-hosted runners are free for public repositories; the minute budget stops being a constraint.

## The shared development machine

`tools/dev/heavy.sh <command>` waits until the load is below the core count (15 min at most), then runs the command in a transient systemd user scope capped at 200 % CPU and 8 GB, at low CPU and I/O priority. It constrains only Pictarel's command and changes nothing else on the machine.

Observed on 2026-12-10: four cores, 23 GB of memory, eight ephemeral self-hosted runners of other projects. Eight runners on four cores is over-subscribed whenever several projects run CI together; reducing the number of concurrent runners, or giving them CPU quotas, is a decision for those projects, outside Pictarel's scope.

## Timeouts

Timeouts are not the fix for saturation. The portal's browser tests run with Playwright's default timeouts; the earlier global raise to 60 s was removed when the jobs were split by engine.

One measured exception: Firefox on GitHub-hosted runners spends 15 to 20 s on the catalog page (1,252 tiles) before answering, on every run since phase 3 and also when it has the runner to itself. The same build loads in 0.5 to 1.2 s in Firefox on the shared development machine, and Chromium and WebKit are fast on the same runners. The tests that open the catalog are marked slow for Firefox on CI only. The cause is not identified; it is tracked in issue #5, and the longer budget is a mitigation, not a resolution.

## Production server: observations to follow

Recorded during the read-only inspection of 2026-12-10 ([hosting.md](hosting.md#result-of-the-inspection-2026-12-10-read-only)). They concern the server and its other applications, not Pictarel; nothing was changed, and any change is the owners' decision.

- **Load**: load average 24 on 8 CPU at inspection time (2 days of uptime), from other services. Pictarel's share once live is a static site served by nginx; worth watching before the launch, with the server's existing dashboards.
- **Permissions of other applications**: several static roots and service directories are world-readable (`755`), one is root-only (`750`). Any local account with a shell could read the world-readable ones. Pictarel adds no such account (its key has no shell), but tightening those modes is a matter for each application's owners.
- **Brotli**: nginx has no `ngx_brotli`; adding it would serve the `.br` files Pictarel already ships. Optional.
- **Log retention**: the shared nginx rule keeps 52 days of logs for every site; Pictarel's addresses are truncated, the other sites' may not be.
