# Collections

A collection is a graphic style. Each directory holds:

| File | Role |
|---|---|
| `collection.json` | identity, status (`active`, `reserved`, `archived`), coverage, SVG contract, variant rules, registered lots |
| `drawings.json` | for each concept: drawn variants with their lot, generated variants |
| `svg/` | canonical masters, written by `pictarel import` |
| `provenance/<lot>.json` | per-file fingerprints and revision history |
| `manifest.json` | generated index (`npm run manifest`) |

## Active

- **registre**: precise line icons, 1.75 stroke, square caps, round joins, solid anchors, optional accent.

## Adding a collection

1. Create `collections/<id>/collection.json` with its own `contract` (stroke width, caps, joins, accent attribute, size limit) and `status: "reserved"` while it is designed.
2. Declare `drawings.json`, using existing concept identifiers. A partial collection uses `coverage: "partial"`.
3. Register its lots, validate and import deliveries as for Registre.
4. Switch to `status: "active"` to include it in distributions, under `<id>/...` paths.

No code change is needed for a different stroke, cap or join style. *Facette* and *Courant* are reserved working names for future directions; none is in production.
