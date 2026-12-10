# English catalog: review notes

The catalog is bilingual. Every concept carries `labels`, `meaning`, `usage`, `keywords`
and `synonyms` in English and French; `pictarel check` refuses a concept that misses one
locale (`packages/core/src/verify.mjs`). French texts were written first and are the
reference: they were never replaced or reworded. English labels, meanings and usages were
written from the French text, in US English, in the same imperative register.

`usage` repeats `meaning` in both languages today. The two fields stay separate so that a
later review can give usage notes their own wording.

## Conventions

- US spelling (color, center, favorite, theater). Concept identifiers are permanent and keep
  their historical spelling (`theatre-masks`, `cheque`).
- Labels name the object or the action as an interface would show it; meanings start with a
  verb, like the French.
- Acronyms keep their usual case: API, DNS, USB, QR code, AC/DC, IV, AND/OR/XOR gates.

## Points for a human review

Terms below are correct translations of the French, but the English word carries a nuance
that a domain reviewer should confirm. None of them changes the meaning of a drawing.

| Concept | English label | Question |
|---|---|---|
| `cheque` | Cheque | British spelling kept on purpose: "Check" would collide with the `check` (confirm) label. |
| `football` | Soccer ball | US label for association football; British readers expect "Football". |
| `rail-sleeper` | Railroad tie | US term; "Sleeper" is the British term used by the identifier. |
| `credit-card` | Bank card | French "carte bancaire" covers debit and credit cards; the identifier says credit. |
| `deposit` | Down payment | French "acompte" (advance on an order), not a bank deposit. |
| `depreciation` | Depreciation | French "amortissement" also covers amortization of intangible assets. |
| `payment` | Payment received | French "encaissement": the receiving side of a payment. |
| `review-scale` | Arbitration | French "arbitrage": a decision between options, not legal arbitration. |
| `signature-hmac` | HMAC signature | **Resolved (phase 4)**: "Cryptographic signature", then "Integrity signature", both read as a public-key signature. "HMAC signature" is the term used by webhook providers and names the shared-key mechanism; the English meaning says it is not a public-key digital signature. **Open for the owners**: the French label "Signature cryptographique" has the same ambiguity; proposed "Signature HMAC" (French labels are only changed by an owner decision). |
| `single-sign-on` | Single sign-on | French label says "connexion fédérée"; federation and SSO overlap but are not identical. |
| `session-closed-door` | Account closure | The meaning covers both a closed account and an ended session. |
| `hash-reference` | Identifier | Generic label for a readable object identifier (short hash). |
| `flag-golive` | Milestone flag | Distinct from `milestone` (Project milestone); both mark milestones. |
| `tap-and-die` | Thread tapping | French "taraudage" names internal threading only. |
| `caliper` | Vernier caliper | French "pied à coulisse" also covers dial and digital calipers. |
| `hydropower` | Hydroelectric dam | **Resolved (phase 4)**: was "Dam". The drawing shows a dam wall, the water and two penstocks (accent); "Hydroelectric dam" names both the drawing and the concept. French "Barrage" unchanged. |
| `fire` | Flame | French label "flamme"; the meaning is a fire on an incident map. |
| `iv-drip` | IV bag | Medical term to confirm with a clinical reviewer (bag vs drip set). |
| `audio-crossfade`, `cross-dissolve` | Audio crossfade, Cross dissolve | Both are "fondu enchaîné" in French (acknowledged homonym); English keeps two terms. |

## Phase 4 review

Re-read on 2026-12-10. Two labels were inaccurate and are corrected above (`signature-hmac`, `hydropower`), with an open French proposal for `signature-hmac`. The other rows are deliberate conventions and stay open only for a domain reviewer:

- spelling and regional terms (`cheque`, `football`, `rail-sleeper`): the catalog writes US English, except where a US term would collide with another label;
- French terms wider or narrower than the English one (`credit-card`, `deposit`, `depreciation`, `payment`, `review-scale`, `single-sign-on`, `tap-and-die`, `caliper`, `iv-drip`): the English follows the meaning written in French;
- graphic, not linguistic, ambiguities (`flag-golive` and `milestone`, the close pairs `book-docs`/`book-open` and `shipment`/`truck`, the homonym `audio-crossfade`/`cross-dissolve`) go to the art review dossier, where the drawings can be compared.

The generated mirrors `redo` and `refresh-sync-ccw` have labels of their own in both languages (`collections/registre/drawings.json`), approved in principle by the owners on 2026-12-10. They follow their source's wording ("Undo" and "Redo"; "Annuler la dernière modification" and "Rétablir la dernière modification"); the rendered direction was checked (`refresh-sync` turns clockwise, its mirror counterclockwise). Identifiers, geometry and generated status are unchanged.

## Checks

- `npm test`: every concept has non-empty English and French labels, meanings, usages,
  keywords and synonyms; no English meaning is a copy of the French one; no em dash.
- `pictarel check`: bilingual completeness, unknown locales refused, label collisions per
  locale refused unless recorded in `catalog/policy.json`.
