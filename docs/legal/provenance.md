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
| 2026-12-18 | Decisions: public identity Pictarel; `Copyright (c) 2026 Pictarel`; MIT for the code, drawings and metadata on which the project holds the necessary rights; DCO for outside contributions; separate policy for the name and logo. Tools declared: Astra (ChatGPT, OpenAI) for the art direction, Claude Code (Anthropic) for the engineering | Owner |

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
| **Drawings** (masters) | Briefs, the graphic contract, lot registration, strict validation, selection and rejection, the 2026-12-10 art review and its refinements, the accepted optical exceptions (`collections/registre/reviews/`, `revisions[]`): Verified as records. Who drew each lot, and how much of each drawing is a human expression: **Owner** | Art direction with **Astra**, an assistant built on ChatGPT (OpenAI): **Owner** (declared 2026-12-18). Which lots it produced or assisted (the review archive, the Kadryza Icons lots, the refinements), and under which ChatGPT plan: **Owner**, not recorded in the repository | None known. Resemblance with open icon libraries was measured and reviewed ([../review/resemblance.md](../review/resemblance.md)); only names and scores of the references enter the repository: Verified |
| **Semantic catalog** (concepts, French labels, meanings, usage, keywords) | Concepts and French text come from Kadryza Icons; French wording changes are owner decisions (`docs/i18n-review.md`): Verified as records | English meanings and usage notes (phase 2) were written with **Claude Code** (Anthropic) and reviewed by the owner: **Owner** (declared 2026-12-18) | None |
| **Code, tooling, CI, portal, documentation** | Directed, reviewed and accepted by the owner; every commit is made under the maintainer's public identity: Verified (git history) | Written with **Claude Code** (Anthropic) under the owner's direction: **Owner** (declared 2026-12-18); the plan (and so the terms) under which it was used: **Owner** | Build-time dependencies of the portal (`site/package.json`) are not distributed in the packages. The npm packages have no dependency: Verified (`pictarel check`, release rehearsal) |
| **Portal fonts** | None | None | Inter, Instrument Serif, IBM Plex Mono, SIL Open Font License 1.1, served with their license text at `/notices/` ([NOTICE](../../NOTICE)): Verified |
| **Name and logo** | The name Pictarel; no official logo exists yet (the portal sets the name in type): Verified | None recorded | None |

What follows from this table, as stated in [../licensing.md](../licensing.md): a license passes on only the rights that exist. Where part of a drawing or a text has no protectable human authorship, MIT grants nothing on that part, and anyone may already use it; MIT still states the project's intent and disclaims warranties. The weight of the human record as authorship is a **Counsel** question.

## 5. What the repository does not contain

- No assignment, licence or other transfer of rights from the holder of Kadryza Icons to anyone. If the people who hold the rights in Kadryza Icons are the same people who run Pictarel, they can say so; if not, a written licence with the right to sublicense under MIT is needed. **Owner**, then **Counsel**.
- No record, per lot, of the tool and plan used to make each drawing; the tools themselves are declared by the owners (section 7). **Owner**.
- No legal entity behind the name Pictarel, and no trademark registration or search. **Verified** (absence); any future change is an **Owner** decision.
- No contributor other than the maintainer so far: every commit is the maintainer's (`git log --format=%an | sort -u`). **Verified** on 2026-12-17. From the adoption of the DCO, outside contributions carry a sign-off ([DCO.md](DCO.md)).

## 6. Conditions before publication

The publication gate stays closed until every condition of [status.json](status.json) carries a validation date; `tools/release/rehearse.mjs` reports every undated condition as a blocker, and the publish job requires a candidate without blockers. State on 2026-12-18:

| Condition | State | What is still needed |
|---|---|---|
| `license-scope` | **validated 2026-12-18** (owners' decision: MIT for code, drawings and metadata on which the project holds the rights, notice `Copyright (c) 2026 Pictarel`) | nothing |
| `rights-to-license` | open | the owners' written statement that the people who run Pictarel hold the rights in what comes from Kadryza Icons, or a licence from whoever holds them (section 5) |
| `generation-tools` | open | the plans under which Astra (ChatGPT) and Claude Code were used, which lots each tool produced or assisted, and whether any other tool was used (section 7) |
| `name-policy` | open | the permission contact created and verified, then written in `TRADEMARKS.md` |
| `dco` | open | the repository variable `DCO_REQUIRED` set to `true` (the check then applies to every commit, the maintainer's included) |

## 7. Tools and their terms

Terms read on 2026-12-18 from the providers' sites (effective dates as published). Summaries, not legal advice; the quoted documents prevail.

| Tool | Role | Kind | Terms and date | What they say about output |
|---|---|---|---|---|
| **Astra** on ChatGPT (OpenAI) | art direction of the drawings | Owner | consumer [Terms of Use](https://openai.com/policies/row-terms-of-use/) (effective 2026-01-01; [EU version](https://openai.com/policies/eu-terms-of-use/), updated 2026-01-16); business plans: [Services Agreement](https://openai.com/policies/services-agreement/) (effective 2026-01-01) | the user owns the output and OpenAI assigns its rights in it, "if any", to the extent permitted by law; output may not be unique, and the assignment does not cover other users' similar output; no warranty of non-infringement (consumer and business); forbidden: representing output as human-generated when it was not, using output to develop models that compete with OpenAI |
| **Claude Code** (Anthropic) | engineering: code, tooling, CI, portal, documentation, English catalog text | Owner | [which terms apply](https://code.claude.com/docs/en/legal-and-compliance): [Consumer Terms](https://www.anthropic.com/legal/consumer-terms) (effective 2025-10-08) for Free, Pro, Max and Ultra plans; [Commercial Terms](https://www.anthropic.com/legal/commercial-terms) (effective 2025-06-17) for Team, Enterprise and API | Anthropic assigns its rights in outputs, "if any", to the user; no warranty of non-infringement; the Commercial Terms add an indemnity for intellectual property claims on outputs of paid use, with exclusions (modified outputs, combinations), the Consumer Terms do not; no restriction found on distributing outputs |
| **Figma** | review workshop of the drawings (not public) | Verified that a workshop exists ([../launch-checklist.md](../launch-checklist.md)); its role in the drawings: **Owner** | [Terms of Service](https://www.figma.com/legal/tos/) (effective 2026-12-07), [AI Terms](https://www.figma.com/legal/ai-terms/) (effective 2026-10-30) | the customer keeps all rights in its content, AI input and output included; AI output may not be unique; no warranty of non-infringement |
| Other tools | | **Owner** | | whether any other generative or design tool was used, for any lot, is to be stated |

What this establishes, and what it does not:

- **Verified** (from the published terms): none of these providers claims rights in the output; each assigns or leaves to the user whatever rights exist; none guarantees that output is free of third-party rights. The resemblance review ([../review/resemblance.md](../review/resemblance.md)) is the project's own check on that point.
- **Consistent with OpenAI's terms**: this record states openly which parts are AI-assisted; nothing in the repository presents them as purely human work.
- **Counsel**: whether OpenAI's restriction on using output to develop competing models, which binds the user, has any consequence once the drawings are published under MIT (MIT itself places no such limit on recipients); how much of each drawing and text is protectable human authorship; whether the consumer or business terms applied, which depends on the plans used (**Owner**).

