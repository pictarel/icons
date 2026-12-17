# Provenance: from Kadryza Icons to Pictarel

Status: **factual record, nothing adopted by it.** This page states where each part of Pictarel comes from, what kind of contribution produced it, and what the repository can and cannot prove. It is an engineering record, not legal advice. It names no legal holder, records no assignment of rights and claims no trademark registration, because none of them exists in the repository.

Each statement has one of three kinds:

- **Verified**: checked from the repository by a reproducible command or file.
- **Owner**: known only to the project owners; to be stated by them in writing.
- **Counsel**: needs a legal opinion.

## 1. Names

| Name | What it is | Kind |
|---|---|---|
| **Pictarel** | The name of an independent open-source project: this repository, the GitHub organization `pictarel`, the npm scope `@pictarel` and the portal. It is **not a registered legal entity** (company, association or foundation) and **not a registered trademark**: no registration and no trademark search has been made. | Owner (stated on 2026-12-17); Verified that the repository holds no registration |
| **Copyright (c) 2026 Pictarel** | The copyright notice of `LICENSE`. It names the project, as many open-source projects do; it does not name a person or a company, and it transfers no right by itself. The rights stay with whoever holds them under the law (sections 4 and 5). | Owner (wording chosen on 2026-12-17); Counsel for its effect |
| **Kadryza Icons** | Historical name of the earlier icon library, made for Kadryza products, from which the first Pictarel drawings and the semantic catalog come. | Verified (provenance records, catalog history) |
| **Kadryza** | A product name. The repository does not show which person or legal entity, if any, holds rights in Kadryza Icons. | Owner |
| **Registre** | The first drawing style (collection) of Pictarel. | Verified |

The owners do not publish their civil identity in the repository or the packages. Nothing in this repository should be read as naming them.

## 2. Timeline

| Date | Event | Kind |
|---|---|---|
| before 2026-12 | Kadryza Icons 1.2.0: the catalog and the first Registre lots, delivered as `Kadryza-Icons-Registre-Lot-01.zip`, `...-Lot-01-Refinement.zip`, `...-Lot-02.zip`, `...-Lot-03a.zip`, `...-Lot-03b.zip` | Verified (`collections/registre/provenance/lot-{1,2,3}.json`) |
| 2026-12-06 | Repository `pictarel/icons` created, public from the start | Verified (GitHub) |
| 2026-12 (phase 1) | Archive `Pictarel-Registre-1250-Review.zip` declared the graphic reference of the project; imported as lots OS-01 to OS-44, its SHA-256 recorded | Verified (record), Owner (the declaration) |
| 2026-12-10 | Art review: eight drawings refined, delivered as `Pictarel-Registre-PreRelease-Refinement.zip`; French wording decided by the owners | Verified (`revisions[]`, provenance, `docs/i18n-review.md`) |
| 2026-12-17 | Name Pictarel kept as the public identity; copyright notice `Copyright (c) 2026 Pictarel`; preference for MIT, the DCO and a separate name policy | Owner |

## 3. Where the 1 250 masters come from

Every master has exactly one provenance entry whose SHA-256 matches the file (`pictarel check`, on every pull request). Current source of each master:

| Source archive | Masters | Kind |
|---|---:|---|
| `Kadryza-Icons-Registre-Lot-01.zip` | 58 | Verified |
| `Kadryza-Icons-Registre-Lot-01-Refinement.zip` | 5 | Verified |
| `Kadryza-Icons-Registre-Lot-02.zip` | 66 | Verified |
| `Kadryza-Icons-Registre-Lot-03a.zip` | 7 | Verified |
| `Kadryza-Icons-Registre-Lot-03b.zip` | 7 | Verified |
| `Pictarel-Registre-1250-Review.zip` | 1 099 | Verified |
| `Pictarel-Registre-PreRelease-Refinement.zip` (art review of 2026-12-10) | 8 | Verified |
| **Total** | **1 250** | Verified |

Command: `node -e` over `collections/registre/provenance/*.json`, field `source` of each entry (the counts above were taken on 2026-12-17). Generated variants (mirrors and other derived forms listed in `drawings.json`) are not drawn: deterministic generators in `packages/core` produce them from the masters.

## 4. Kinds of contribution

| Part | Human contribution on record | Assistance by generative or AI tools | Third-party material |
|---|---|---|---|
| **Drawings** (masters) | Briefs, the graphic contract, lot registration, strict validation, selection and rejection, the 2026-12-10 art review and its refinements, the accepted optical exceptions (`collections/registre/reviews/`, `revisions[]`): Verified as records. Who drew each lot, and how much of each drawing is a human expression: **Owner** | The drawings are treated as AI-assisted by the licensing analysis ([../licensing.md](../licensing.md)). Which tools produced or assisted each lot, and when: **Owner**, not recorded in the repository | None known. Resemblance with open icon libraries was measured and reviewed ([../review/resemblance.md](../review/resemblance.md)); only names and scores of the references enter the repository: Verified |
| **Semantic catalog** (concepts, French labels, meanings, usage, keywords) | Concepts and French text come from Kadryza Icons; French wording changes are owner decisions (`docs/i18n-review.md`): Verified as records | English meanings and usage notes (phase 2) were written with an AI coding assistant and reviewed by the owner: Owner to confirm the extent | None |
| **Code, tooling, CI, portal, documentation** | Directed, reviewed and accepted by the owner; every commit is made under the maintainer's public identity: Verified (git history) | Written with an AI coding assistant under the owner's direction: Owner to confirm the extent | Build-time dependencies of the portal (`site/package.json`) are not distributed in the packages. The npm packages have no dependency: Verified (`pictarel check`, release rehearsal) |
| **Portal fonts** | None | None | Inter, Instrument Serif, IBM Plex Mono, SIL Open Font License 1.1, served with their license text at `/notices/` ([NOTICE](../../NOTICE)): Verified |
| **Name and logo** | The name Pictarel; no official logo exists yet (the portal sets the name in type): Verified | None recorded | None |

What follows from this table, as stated in [../licensing.md](../licensing.md): a license passes on only the rights that exist. Where part of a drawing or a text has no protectable human authorship, MIT grants nothing on that part, and anyone may already use it; MIT still states the project's intent and disclaims warranties. The weight of the human record as authorship is a **Counsel** question.

## 5. What the repository does not contain

- No assignment, licence or other transfer of rights from the holder of Kadryza Icons to anyone. If the people who hold the rights in Kadryza Icons are the same people who run Pictarel, they can say so; if not, a written licence with the right to sublicense under MIT is needed. **Owner**, then **Counsel**.
- No list of the tools used to make the drawings, and no copy of their terms. **Owner**.
- No legal entity behind the name Pictarel, and no trademark registration or search. **Verified** (absence); any future change is an **Owner** decision.
- No contributor other than the maintainer so far: every commit is the maintainer's (`git log --format=%an | sort -u`). **Verified** on 2026-12-17. From the adoption of the DCO, outside contributions carry a sign-off ([DCO.md](DCO.md)).

## 6. Conditions before publication

The publication gate stays closed until the owners validate, each with a date, the conditions listed in [status.json](status.json): rights to license (section 5), generation tools and their terms, scope of MIT and the copyright notice, name policy with its contact, DCO. `tools/release/rehearse.mjs` reports every unvalidated condition as a blocker; the publish job requires a candidate without blockers.
