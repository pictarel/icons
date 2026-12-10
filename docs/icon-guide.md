# Creating and validating icons

## 1. Start from the concept

Meaning and need come before shape. Before drawing, the concept must exist in `catalog/concepts/<family>.json`:

```json
{
  "id": "share",
  "labels": { "en": "Share", "fr": "Partager" },
  "meaning": { "en": "Open the sharing options of an item.", "fr": "Ouvrir les options de partage d'un élément." },
  "usage": { "en": "Open the sharing options of an item.", "fr": "Ouvrir les options de partage d'un élément." },
  "keywords": { "en": ["share", "distribute"], "fr": ["partager", "diffuser"] },
  "synonyms": { "en": ["share", "distribute"], "fr": ["partager", "diffuser"] },
  "related": ["send-dispatch"]
}
```

- The identifier is final: lowercase English words separated by hyphens.
- Labels, meaning and usage are required in English and French; English is added alongside French, never instead of it (see [i18n-review.md](i18n-review.md)).
- At least one related concept: the nearest neighbour the drawing will be compared with.
- Labels must not collide with another concept in the same language, unless the homonym is recorded in `catalog/policy.json` with a reason.
- Reserved identifiers in `catalog/policy.json` cannot be used.

Then declare the drawing in `collections/registre/drawings.json`, with the lot it belongs to, and register the lot in `collection.json` if it is new.

## 2. Draw

Follow the [SVG contract](svg-contract.md). In a design tool, name accent layers `accent-<role>`. Keep masters static: no transforms, no effects.

Review every candidate at 16, 20, 24 and 32 px, on light and dark backgrounds, next to its neighbours at the same scale. For compact signals, also review 14 px at the 2.25 weight. An essential difference must stay visible in monochrome. An internal review is not a usability study: recognition without a label still needs testing with users.

## 3. Validate the delivery

```sh
# during production: judges present files, lists missing ones
node packages/core/bin/pictarel.mjs validate <folder> --lot os-45
# complete lot: anything missing, refused or out of scope fails
node packages/core/bin/pictarel.mjs validate <folder> --lot os-45 --strict --report report.json
```

`OK`, `REVIEW` (warning, such as an overshoot of the optical area) or `REFUSED` per file, then a verdict. Exit codes: 0 conforming, 1 refused, 2 usage error (for example an unregistered lot).

## 4. Import

```sh
node packages/core/bin/pictarel.mjs import <folder> --lot os-45 --source <archive name> --delivery-version <version>
npm run manifest
npm run check
npm test
```

The import refuses anything short of a strict pass. It writes canonical masters and `provenance/<lot>.json`. Re-importing a lot with a refined drawing keeps the previous entry in `revisions`.

Never edit a master by hand: the check compares each master with its canonical form and with its recorded fingerprint.

## 5. Open a pull request

CI runs the full check, the strict validation of every lot, the tests and a reproducible build. Maintainers review the meaning, the drawing and the neighbours, not only the green checks.
