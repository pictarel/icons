# Developer Certificate of Origin

Status: **adopted on 2026-12-18** (owners' decision, for outside contributions; the check applies to every commit, the maintainer's included). Every contribution carries a sign-off from that date; CI refuses commits without one once the repository variable `DCO_REQUIRED` is `true`. The certificate below is the standard text published at <https://developercertificate.org/>, reproduced verbatim as its terms allow.

## How to sign off

Add a `Signed-off-by` trailer with the name you are known by in the project and the e-mail of your commits to each commit:

```sh
git commit -s -m "feat(registre): add OS-45 lot"
```

For drawings, signing off also states that the drawing is your own work (or work you have the right to contribute), that it does not trace or reproduce a third-party icon, logo or font, and that any tool used to produce it allows open-source redistribution of its output.

## Mechanism

The `dco` job in `.github/workflows/ci.yml` runs `tools/governance/dco.mjs` on every pull request: each non-merge commit must carry a `Signed-off-by` trailer whose e-mail matches the commit author's. Today it **reports** missing sign-offs without failing. Setting the repository variable `DCO_REQUIRED` to `true` makes it **refuse** them; once branch rules are available, the `DCO` check should then be required on `main`. Commits made before that date are not affected.

A contributor who forgot can fix a branch with `git rebase --signoff main` and a force push of their own branch.

## Certificate

```text
Developer Certificate of Origin
Version 1.1

Copyright (C) 2004, 2006 The Linux Foundation and its contributors.

Everyone is permitted to copy and distribute verbatim copies of this
license document, but changing it is not allowed.


Developer's Certificate of Origin 1.1

By making a contribution to this project, I certify that:

(a) The contribution was created in whole or in part by me and I
    have the right to submit it under the open source license
    indicated in the file; or

(b) The contribution is based upon previous work that, to the best
    of my knowledge, is covered under an appropriate open source
    license and I have the right under that license to submit that
    work with modifications, whether created in whole or in part
    by me, under the same open source license (unless I am
    permitted to submit under a different license), as indicated
    in the file; or

(c) The contribution was provided directly to me by some other
    person who certified (a), (b) or (c) and I have not modified
    it.

(d) I understand and agree that this project and the contribution
    are public and that a record of the contribution (including all
    personal information I submit with it, including my sign-off) is
    maintained indefinitely and may be redistributed consistent with
    this project or the open source license(s) involved.
```
