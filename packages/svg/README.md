# @pictarel/svg

The native distribution of Pictarel: one SVG file per icon, a symbol sprite, the search metadata and the node representation every framework package is generated from. Works with plain HTML and CSS, any bundler that imports SVG files, and any template language.

> Version 0.x, MIT license. Paths and metadata may still change before 1.0; every break is listed in the changelog.

## Content

| Path (export) | |
|---|---|
| `@pictarel/svg/registre/<name>.svg` | one SVG per icon (1 250 masters and 2 generated mirrors) |
| `@pictarel/svg/registre/sprite.svg` | all icons as `<symbol id="pictarel-registre-<name>">` |
| `@pictarel/svg/registre/icons.json` | metadata: concept, family, labels (en, fr), keywords, synonyms, related (semantic neighbours), lookalikes (drawings that look alike), accent, bold, fingerprint |
| `@pictarel/svg/registre/nodes.json` | normalized layers per icon and the rendering contract |
| `@pictarel/svg/families.json`, `index.json` | families and collections |

## HTML and CSS

```html
<!-- inline, or copied by your build -->
<img src="/icons/share.svg" alt="Share" width="24" height="24">

<!-- sprite: the icon inherits the text color -->
<svg width="24" height="24" aria-hidden="true"><use href="/icons/sprite.svg#pictarel-registre-share"/></svg>
```

Icons paint with `currentColor`. Accent layers carry `data-kz-tone="accent"`; when the SVG is inline (or used from the sprite, same document), color them with CSS:

```css
.toolbar [data-kz-tone="accent"] { color: var(--brand, currentColor); }
```

An `<img>` cannot inherit colors from the page: use inline SVG or the sprite when the icon must follow the text color.

## JavaScript

`nodes.json` and `icons.json` are plain JSON: build tools, design-tool plugins and documentation sites read them directly. The SVG files are the canonical masters of the collection, byte for byte.
