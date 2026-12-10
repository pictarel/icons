---
title: SVG
description: One SVG file per icon, a symbol sprite and JSON metadata, for HTML, CSS and any toolchain.
order: 1
---

`@pictarel/svg` is the native distribution: the canonical masters byte for byte, a sprite, and the metadata the framework packages and this portal are generated from.

> **Pre-release, not on npm.** Download single files from the catalog ("Download master") or build the package from the repository with `npm run build`.

```sh
# future command, not available yet
npm install @pictarel/svg
```

## Content

| Export | Content |
|---|---|
| `@pictarel/svg/registre/<name>.svg` | one SVG per icon: 1 250 masters and 2 generated mirrors |
| `@pictarel/svg/registre/sprite.svg` | every icon as `<symbol id="pictarel-registre-<name>">` |
| `@pictarel/svg/registre/icons.json` | names, families, English and French labels, meanings, usage, keywords, related concepts, accent and bold flags, SHA-256 |
| `@pictarel/svg/registre/nodes.json` | normalized layers and the rendering contract |
| `@pictarel/svg/families.json`, `index.json` | families and collections |

## In HTML

```html
<!-- as an image: fixed colors, the page cannot recolor it -->
<img src="/icons/share.svg" alt="Share" width="24" height="24">

<!-- from the sprite: follows the text color -->
<svg width="24" height="24" aria-hidden="true"><use href="/icons/sprite.svg#pictarel-registre-share"/></svg>
```

Inline SVG and the sprite inherit `color` from the text. An `<img>` cannot: use it only where the default rendering is what you want.

## Accent layers

Layers marked `data-kz-tone="accent"` carry the functional accent of a drawing. They paint with `currentColor` like the rest; recolor them with CSS when the SVG is inline or comes from the sprite:

```css
.toolbar [data-kz-tone="accent"] { color: var(--brand, currentColor); }
```

## The master format

```xml
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none">
  <path data-kz-tone="accent" d="…" stroke="currentColor" stroke-width="1.75" stroke-linecap="square" stroke-linejoin="round"/>
</svg>
```

Masters contain only `svg` and `path` elements, numeric geometry and `currentColor` paint: no script, no style, no external reference, no embedded raster. The [graphic conventions](../../guide/) give the complete contract.

## Customized SVG

The playground of each icon page exports a customized SVG (size, colors, bold). It is generated from the same layers but it is **not the master**: keep the master as your source of truth and regenerate custom files when the collection changes.
