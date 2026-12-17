# Rights chain and redistribution: what is verified, what must be decided

Status: **preparation for the license decision, nothing adopted.** Publication stays closed until the owners validate the conditions of [status.json](status.json). The factual provenance record is [provenance.md](provenance.md). This is an engineering record, not legal advice. It separates three kinds of statements:

- **Verified**: checked from the repository by a reproducible command.
- **Owner**: facts only the project owners know; to be stated in writing by them.
- **Counsel**: questions that need a legal opinion.

The [LICENSE](../../LICENSE) notice is `Copyright (c) 2026 Pictarel`: the project's name, chosen by the owners on 2026-12-17, not a legal entity and not a civil identity. No legal entity is assumed: "Kadryza" and "Pictarel" are product names in this repository, not registered companies as far as the repository shows.

## 1. Origin of the drawings

| Statement | Kind | Evidence |
|---|---|---|
| 1 250 masters, each with exactly one provenance entry whose SHA-256 matches the file | Verified | `pictarel check` (CI, every pull request) |
| 146 masters (lots 1 to 3) come from five deliveries of the earlier library, historical name *Kadryza Icons* 1.2.0: `Kadryza-Icons-Registre-Lot-01.zip` (59 files), `...-Lot-01-Refinement.zip` (5), `...-Lot-02.zip` (68), `...-Lot-03a.zip` (7), `...-Lot-03b.zip` (7) | Verified | `collections/registre/provenance/lot-{1,2,3}.json`, `source` of each entry |
| 1 104 masters (lots OS-01 to OS-44) come from the reviewed archive `Pictarel-Registre-1250-Review.zip`, whose SHA-256 is recorded | Verified | `provenance/os-*.json` |
| The archive was declared the official graphic reference of the project | Owner | instruction of the owners, phase 1 |
| Who drew, briefed, selected and refined each lot; which parts are human decisions | Owner | not recorded in the repository |
| Which tools (design tools, generative tools) produced or assisted each lot | Owner | not recorded in the repository |
| The terms of those tools allow redistribution of the output under an open-source license | Owner, then Counsel | terms to be collected per tool and per period of use |
| The holder of the Kadryza Icons drawings transferred, or licensed with the right to sublicense, the rights to whoever will license Pictarel | Owner, then Counsel | written assignment or license; none is in the repository |

## 2. AI-assisted creation

The facts and sources are in [../licensing.md](../licensing.md). Consequences for the release:

1. A license passes on only the rights that exist. Where a drawing has no protectable human authorship, anyone may use it whatever the license says. MIT still states the project's intent and disclaims warranties.
2. The human record that exists in the repository: the semantic catalog (1 240 concepts, bilingual meanings and usage notes), the graphic contract and its normalizer, lot registration and strict validation, review decisions (`collections/registre/reviews/`), refinements kept in `revisions[]`. This record is **Verified** as existing; its weight as authorship is a **Counsel** question.
3. The owners should write down, per lot, the human contribution (brief, selection, correction, rejection). **Owner.**

## 3. External references and third-party resources

| Item | Kind | Status |
|---|---|---|
| Packages (`@pictarel/svg`, `react`, `vue`, `svelte`) contain only generated files from the masters and the catalog, plus `package.json` and `README.md` | Verified | release rehearsal: exact tarball contents, private-resource and product-name scan (`tools/release/rehearse.mjs`) |
| No third-party code is bundled in the packages (zero runtime dependency) | Verified | `pictarel check` package policy, CI dependency policy |
| The portal ships three font families from Fontsource: Inter, Instrument Serif, IBM Plex Mono, all under the SIL Open Font License 1.1 | Verified (package metadata) | listed in [NOTICE](../../NOTICE); the license text of each font is served at `/notices/` |
| Resemblance with major open icon sets | Verified by method, judged by people | [../review/resemblance.md](../review/resemblance.md): measured similarities, cases for art and legal review |
| Brand-like glyphs (payment schemes, social networks, operators) | Counsel | listed in the resemblance review when they occur |

## 4. Name and logo

- No official logo exists in the authorized resources. The portal uses the wordmark "Pictarel" set in type and a catalog glyph as favicon; neither is presented as a logo. **Verified** (portal sources).
- No trademark search was made for "Pictarel". **Counsel**, before any public use of the name as a brand.
- The domain `pictarel.com` is not assumed to belong to the project; the portal works on the GitHub Pages address and on any future custom domain. **Verified** (build audited for both).
- Policy draft: [TRADEMARKS.md](../../TRADEMARKS.md). **Owner** decision.

## 5. Contributions

- The DCO 1.1 is prepared ([DCO.md](DCO.md)) with a working check, `tools/governance/dco.mjs`, run by CI on pull requests. It **reports** missing sign-offs and **fails only when the repository variable `DCO_REQUIRED` is `true`**, which the owners set when they adopt the rule. **Verified** (tests).
- Contributed drawings are untrusted until validated: they enter only through `pictarel import` after strict validation, with provenance. See [../../SECURITY.md](../../SECURITY.md) and [../../CONTRIBUTING.md](../../CONTRIBUTING.md).
- Whether the DCO alone is enough for drawings, or a contributor license agreement is wanted, is an **Owner** and **Counsel** question; the recommendation is the DCO alone, which keeps contribution simple.

## 6. Decisions needed before the license is applied

1. **Owner**: confirm that the project holds the rights needed to license what it distributes, including what comes from *Kadryza Icons* (section 1, [provenance.md](provenance.md) section 5).
2. **Owner**: list the tools used per lot and confirm their terms (sections 1 and 2).
3. **Counsel**: confirm MIT for code, drawings and metadata, or MIT for code and CC0 for drawings.
4. **Owner**: approve the name policy; **Counsel**: trademark search.
5. **Owner**: adopt the DCO and set `DCO_REQUIRED=true`.
6. Then each condition of [status.json](status.json) is dated by the owners in a reviewed change; the publication gate of the release workflow opens only when all are.
