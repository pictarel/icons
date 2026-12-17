# Licensing recommendation

Status: **proposed, not adopted**. Until a decision is recorded, the repository and its packages are `UNLICENSED` (the repository is publicly visible, which grants no license) and nothing is published. This page is an engineering analysis, not legal advice; it must be reviewed by counsel before the license is adopted.

## Recommendation

| Asset | Recommended license | Why |
|---|---|---|
| Code (`packages/core`, `tools`, CI) | **MIT** | Standard for JavaScript tooling, maximal reuse, no attribution burden at runtime |
| Icon drawings (SVG masters and generated outputs) | **MIT** (same file) | Matches the ecosystem: Tabler and Phosphor are MIT, Lucide is ISC. Users can embed icons in any product without per-icon credit |
| Catalog metadata (labels, keywords, meanings) | **MIT** (same file) | Keeps a single, simple license for the whole package |
| Name and logo "Pictarel" | **not licensed** (trademark notice) | MIT grants no trademark rights; a short `TRADEMARKS.md` should say that forks must use another name |

Alternatives considered:

- **CC BY 4.0 for drawings**: attribution in every product that shows an icon is impractical, and most icon users would not comply; it also splits the license between code and assets.
- **CC0 / public domain dedication for drawings**: simplest for users and honest about uncertain authorship (see below), but it removes the warranty disclaimer that MIT provides and gives up any attribution. A reasonable fallback if counsel finds that too little of the artwork is protectable for MIT to mean much.
- **Apache 2.0**: an explicit patent grant brings little to icons and adds a NOTICE mechanism.

## AI-assisted drawings: what is known

- In the United States, the Supreme Court denied review in *Thaler v. Perlmutter* on 2 March 2026, leaving in place the rule that a work generated autonomously by an AI system has no copyright protection.
- The U.S. Copyright Office (Copyright and Artificial Intelligence, Part 2, January 2025) holds that AI-assisted works can be protected to the extent of the human contribution (selection, arrangement, modification, sufficient control over expressive elements), decided case by case.
- Other jurisdictions (EU member states, among others) also require human authorship; their application to AI-assisted design is still being settled. This was not verified jurisdiction by jurisdiction.

Consequences for Pictarel:

1. A license only conveys the rights that exist. Parts of the artwork that are not protectable are free to use whatever the license says. MIT remains useful: it grants whatever rights exist, disclaims warranties and states the project's intent clearly.
2. **Document human authorship.** Keep the record of human decisions: catalog curation, briefs, review decisions, refinements, the contract and the normalizer. The provenance records and review decisions already capture part of this.
3. **Check the generation tools' terms.** Confirm that the terms of every tool used to produce drawings assign output rights to the project and allow open-source redistribution.
4. **Check third-party resemblance.** Before going public, run a similarity review of the masters against major open icon sets and brand marks. Internal comparisons so far cover Pictarel against itself only.
5. **Contributor terms.** Adopt a Developer Certificate of Origin (`Signed-off-by`) for contributions, including a statement that contributed drawings do not reproduce third-party work.

## Direction given (December 2026)

The project owners stated a preference for **MIT for code and drawings**, a **separate policy for the name and logo**, and the **DCO** for contributions. The corresponding documents are in place, waiting for the holder's name and the owners' formal adoption:

- [LICENSE](../LICENSE) (and a copy in each published package): MIT text with the notice `Copyright (c) 2026 Pictarel`: the project's name, not a legal entity, chosen by the owners on 2026-12-17 so that no civil identity appears in the repository or the packages;
- [TRADEMARKS.md](../TRADEMARKS.md): name and logo policy, date and contact to fill;
- [legal/DCO.md](legal/DCO.md): sign-off rule and the DCO 1.1 text.

## Rights chain

What is verified from the repository, what the owners must state and what counsel must confirm is recorded in [legal/rights-chain.md](legal/rights-chain.md); third-party material shipped with the portal is listed in [NOTICE](../NOTICE); the resemblance measurement against open icon libraries is in [review/resemblance.md](review/resemblance.md). Where each part comes from, and which contributions are human, AI-assisted or third-party, is recorded in [legal/provenance.md](legal/provenance.md). Pictarel and Kadryza are names, not legal entities; the notice names the project and transfers no right.

## Reservations on redistribution rights

These points must be cleared before any license is applied; the license can only pass on rights the licensor holds.

1. **Chain of title.** The drawings were produced for Kadryza Icons. The future licensor must hold the rights, or a written assignment or license from whoever holds them, including the right to sublicense under MIT.
2. **AI-assisted creation.** Protection exists only for the human contribution (see above). MIT still states intent and disclaims warranties; it does not create rights in unprotectable parts.
3. **Generation tool terms.** The terms of every tool used to produce drawings must allow open-source redistribution of the output. Not verified yet.
4. **Third-party resemblance.** No similarity review against major icon sets, fonts and brand marks has been run yet. Brand-like glyphs (payment, social, operators) deserve particular care.
5. **Contributed metadata.** Labels and meanings written for Kadryza must not contain product-confidential wording; the Phase 1 audit removed internal fields, and the remaining text is generic.
6. **Name.** No trademark search for "Pictarel" was made; the name policy is only a statement of intent until then.
7. **Jurisdictions.** Only United States sources were reviewed.

## Decision needed

1. Adopt MIT for code, drawings and metadata (preferred), or MIT for code plus CC0 for drawings.
2. Name the copyright holder (one line in `LICENSE`, copied to the four packages) and confirm the chain of title (reservation 1).
3. Approve the trademark policy and the DCO, and decide when the DCO check is enforced.

Once decided: replace the placeholder in `LICENSE` and the four package copies (the repository check requires them identical; the publication gate refuses a placeholder), fill `TRADEMARKS.md`, date `docs/decisions/0002-license.md`, and set the repository variable `DCO_REQUIRED` to `true`. Packages are already MIT and public in that change: the check accepts only all-private-UNLICENSED or all-public-MIT.

## Sources

- Supreme Court docket 25-449, *Thaler v. Perlmutter*: https://www.supremecourt.gov/docket/docketfiles/html/public/25-449.html
- U.S. Copyright Office, Copyright and Artificial Intelligence, Part 2 (January 2025): https://blogs.loc.gov/copyright/2025/02/inside-the-copyright-offices-report-copyright-and-artificial-intelligence-part-2-copyrightability/
- Lucide license (ISC): https://lucide.dev/license
