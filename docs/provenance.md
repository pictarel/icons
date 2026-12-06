# Provenance

Every master records where it comes from in `collections/<id>/provenance/<lot>.json`:

| Field | Meaning |
|---|---|
| `source`, `delivery_version` | the delivery that brought this drawing |
| `delivered_sha256` | SHA-256 of the file as delivered |
| `master_sha256` | SHA-256 of the canonical master in `svg/` |
| `master_bytes`, `layers`, `accent_layers` | measurements of the master |
| `revisions[]` | previous entries of drawings that were later refined |

## Initial import

The Registre collection was bootstrapped on 2026-12-06 from the reviewed design archive `Pictarel-Registre-1250-Review.zip` (SHA-256 recorded in each provenance file) with `tools/bootstrap/from-archive.mjs`. The script verified the archive checksums, the per-lot checksums and every manifest fingerprint before writing, and checked that the result is equivalent to the archive catalog.

- Lots 1 to 3 (146 masters) keep their original provenance records, with their revision history, from the earlier library (historical name *Kadryza Icons*). The archive copies of these masters are byte-identical once line endings are normalized to LF.
- Open-source extensions OS-01 to OS-44 (1 104 masters) record the archive as their source and, where available, the autonomous lot archive and its fingerprint.

## What was deliberately not imported

Review screenshots, proof sheets, design-tool reports, working notes, tool copies and earlier catalog fields describing internal product usage stayed out of the repository. Identifiers archived for product-specific reasons are kept only as reserved names, without their former descriptions.
