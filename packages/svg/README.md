# @pictarel/svg

Native SVG distribution of Pictarel. Private: not published yet.

Build it with `npm run build` at the repository root. Output in `dist/`:

| Path | Content |
|---|---|
| `registre/svg/<name>.svg` | one SVG per icon: masters and generated mirrors |
| `registre/sprite.svg` | symbol sprite, ids `pictarel-registre-<name>` |
| `registre/icons.json` | metadata: labels, keywords, synonyms, family, related, accent, bold, fingerprints |
| `registre/nodes.json` | node representation for framework packages, with the collection contract |
| `families.json`, `index.json` | families and collections with counts |

`dist/` is not committed. `dist.sha256` records the SHA-256 of every file; CI rebuilds twice and compares with it.
