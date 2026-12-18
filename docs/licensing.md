# Licensing

Status: **adopted on 2026-12-18** ([decision 0002](decisions/0002-license.md)). Publication of the packages waits for the conditions of [legal/status.json](legal/status.json). Not legal advice.

| What | License |
|---|---|
| Code (`packages/core`, `tools`, CI, portal) | MIT ([LICENSE](../LICENSE)) |
| Icon drawings (SVG masters and generated forms) | MIT, same file |
| Catalog metadata (labels, keywords, meanings, usage notes) | MIT, same file |
| Name and logo "Pictarel" | not licensed: [TRADEMARKS.md](../TRADEMARKS.md) |
| Fonts served by the portal | their own licenses (SIL Open Font License 1.1): [NOTICE](../NOTICE), `/notices/` on the portal |

The notice is `Copyright (c) 2026 Pictarel`: Pictarel is the name of an independent open-source project, not a registered legal entity. MIT applies to the code, drawings and metadata on which the project holds the necessary rights; a license conveys only the rights that exist, and MIT disclaims every warranty.

Each published package ships the same `LICENSE`; `pictarel check` refuses a package whose license differs, and accepts distribution packages only all private and `UNLICENSED`, or all public under MIT.

Contributions carry a Developer Certificate of Origin sign-off ([legal/DCO.md](legal/DCO.md)): the contributor certifies the right to submit the work, and that a contributed drawing does not reproduce third-party work.

Where every master comes from, and how it is verified: [provenance.md](provenance.md). Resemblance with open icon libraries, measured and reviewed: [review/resemblance.md](review/resemblance.md).
