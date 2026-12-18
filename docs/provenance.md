# Provenance

Every master records where it comes from in `collections/<id>/provenance/<lot>.json`:

| Field | Meaning |
|---|---|
| `source`, `delivery_version` | the delivery that brought this drawing |
| `delivered_sha256` | SHA-256 of the file as delivered |
| `master_sha256` | SHA-256 of the canonical master in `svg/` |
| `master_bytes`, `layers`, `accent_layers` | measurements of the master |
| `revisions[]` | previous entries of drawings that were later refined |

## Sources of the 1 250 masters

Every master has exactly one provenance entry whose SHA-256 matches the file; `pictarel check` verifies it on every pull request. Current source of each master (field `source` of the provenance files):

| Source | Masters |
|---|---:|
| Lots 1 to 3: five deliveries of the earlier library (lot 1, its refinement, lot 2, lots 3a and 3b) | 143 |
| `Pictarel-Registre-1250-Review.zip`, the graphic reference of the project | 1 099 |
| `Pictarel-Registre-PreRelease-Refinement.zip`, art review of 2026-12-10 | 8 |
| **Total** | **1 250** |

Generated forms (mirrors and other derived variants listed in `drawings.json`) are not drawn: deterministic generators in `packages/core` produce them from the masters.

## How the drawings are made

Every drawing goes through the project's own method: a brief, the graphic contract ([svg-contract.md](svg-contract.md)), strict validation by `pictarel import`, selection and rejection by the art direction, optical review with accepted exceptions bound to each drawing's SHA-256, and refinement after review (`revisions[]`). Design and development tools, generative tools among them, were used to draft, compare and produce; nothing enters the repository without passing through that method. The repository makes no claim that every element is drawn entirely by hand.

The maintainers keep detailed records of the history of each part, the tools used and the rights that support the license. They are not published; they can be consulted for a rights verification through the contact of [TRADEMARKS.md](../TRADEMARKS.md).

## Third-party material

No third-party drawing is known in the collection; resemblance with major open icon libraries was measured and every close case reviewed ([review/resemblance.md](review/resemblance.md)). The distribution packages have no dependency. The portal serves three fonts under their own licenses ([NOTICE](../NOTICE)).

## Initial import

The Registre collection was bootstrapped on 2026-12-06 from the reviewed design archive `Pictarel-Registre-1250-Review.zip` (SHA-256 recorded in each provenance file) with `tools/bootstrap/from-archive.mjs`. The script verified the archive checksums, the per-lot checksums and every manifest fingerprint before writing, and checked that the result is equivalent to the archive catalog.

- Lots 1 to 3 (146 masters) keep their original provenance records, with their revision history, from the earlier library (historical name *Kadryza Icons*). The archive copies of these masters are byte-identical once line endings are normalized to LF.
- Open-source extensions OS-01 to OS-44 (1 104 masters) record the archive as their source and, where available, the autonomous lot archive and its fingerprint.

## What was deliberately not imported

Review screenshots, proof sheets, design-tool reports, working notes, tool copies and earlier catalog fields describing internal product usage stayed out of the repository. Identifiers archived for product-specific reasons are kept only as reserved names, without their former descriptions.
