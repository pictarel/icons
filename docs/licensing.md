# Licensing recommendation

Status: **proposed, not adopted**. Until a decision is recorded, the repository and its packages are `UNLICENSED` and the repository stays private. This page is an engineering analysis, not legal advice; it must be reviewed by counsel before the repository is made public.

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

## Decision needed

1. Adopt MIT for code, drawings and metadata (recommended), or MIT for code plus CC0 for drawings.
2. Confirm the copyright holder line (proposed: `Copyright (c) 2026 Kadryza and Pictarel contributors`).
3. Approve the trademark notice and the DCO policy.

Once decided: add `LICENSE`, set `license` in every `package.json`, record the decision in `docs/decisions/0002-license.md`.

## Sources

- Supreme Court docket 25-449, *Thaler v. Perlmutter*: https://www.supremecourt.gov/docket/docketfiles/html/public/25-449.html
- U.S. Copyright Office, Copyright and Artificial Intelligence, Part 2 (January 2025): https://blogs.loc.gov/copyright/2025/02/inside-the-copyright-offices-report-copyright-and-artificial-intelligence-part-2-copyrightability/
- Lucide license (ISC): https://lucide.dev/license
