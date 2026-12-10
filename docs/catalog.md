# Catalog and metadata

## Concepts

One file per family, `catalog/concepts/<family>.json`, concepts sorted by identifier.

| Field | Required | Content |
|---|---|---|
| `id` | yes | permanent identifier |
| `labels.en`, `labels.fr` | yes | display labels |
| `meaning`, `usage` | yes | what the icon means and where it is used, in `en` and `fr` (both required by `pictarel check`) |
| `keywords`, `synonyms` | yes | search terms, `en` and `fr` |
| `related` | yes | at least one neighbour; a concept, or a drawn variant (`status-info--filled`) when the neighbour is visual |
| `subcategory` | no | finer grouping inside the family |
| `relationships` | no | typed links: `compare` (a concept to compare with, meaningful), `visual-neighbour` (the drawings look alike, the meanings do not). A target typed only `visual-neighbour` is never presented as a related concept: `icons.json` lists it under `lookalikes`, apart from `related` |

Unknown fields are refused, so private or tool-specific data cannot slip into the catalog.

## Policy (`catalog/policy.json`)

- `reserved`: identifiers archived before Pictarel. They are not produced; a generic concept under one of these names needs a catalog decision first.
- `reactivations`: identifiers brought back for generic use, with date and scope. `share` and `cloud-connected` were reactivated on 2026-12-06 for general-purpose interfaces; this reactivates no archived product-specific concept.
- `homonyms`: label collisions accepted on purpose, with a reason. None is recorded today: the French *Fondu enchaîné* once named both the audio crossfade and the video cross-dissolve, now *Fondu enchaîné audio* and *Fondu enchaîné vidéo*.
- `close_pairs`: concepts whose silhouettes are close. They stay distinct concepts; the guidance tells integrators to keep functional labels when both appear together. Today: `book-docs` / `book-open`, `shipment` / `truck`.

## Families

37 families in `catalog/families.json`, each with English and French labels. The family is the primary category of a concept.

## Generated metadata

- `collections/<id>/manifest.json`: every master with concept, variant, family, lot, bytes, SHA-256, layer counts.
- `packages/svg/dist/<collection>/icons.json`: everything a search index or a documentation portal needs.
- `packages/svg/dist/families.json`, `packages/svg/dist/index.json`: families with counts, collections with counts.
