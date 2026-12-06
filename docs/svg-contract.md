# SVG contract

The contract is enforced by `packages/core/src/contract.mjs`. Its parameters live in each `collections/<id>/collection.json`; this page describes Registre.

## Geometry and style (Registre)

| Rule | Value |
|---|---|
| viewBox | `0 0 24 24`; `width` and `height` absent or `24` |
| Live area | 2 to 22; optical overshoot tolerated from 1 to 23 (warning beyond, refusal outside the grid) |
| Stroke | `1.75`, `stroke-linecap="square"`, `stroke-linejoin="round"` |
| Gap between independent elements | about 1.75 (reviewed visually) |
| Anchor radius | 0.4 to 0.7 (reviewed visually) |
| Paint | `currentColor`; a path is either filled or stroked, never both |
| Accent | optional, `data-kz-tone="accent"` on the layers that take the accent color; at least one layer stays primary |
| Size | canonical master at most 2 048 bytes |
| Arcs | a closed circle is two half arcs (a single almost-closed arc renders badly on some engines) |

## Accepted input

The normalizer accepts design-tool exports and hand-written SVG within a strict subset:

- elements: `svg` (root only), `g`, `path`, `rect`, `circle`, `ellipse`, `line`, `polyline`, `polygon`
- attributes on an allow-list (geometry, paint, stroke, `id`, `data-name`, the accent attribute)
- a group whose `id` starts with `accent-` marks its children as accent

Everything else is refused with a message naming the cause: DOCTYPE, entities, CDATA, text content, `script`, `style`, `foreignObject`, `use`, `image`, nested `svg`, event handlers (`on*`), links (`href`, `xlink:href`), `style` and `class` attributes, transforms, opacity, `url()`, `javascript:` and `data:` values, duplicate attributes, unbalanced tags.

## Canonical master

The importer writes each master from its normalized geometry:

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none">
  <path d="M4 12H17" stroke="currentColor" stroke-width="1.75" stroke-linecap="square" stroke-linejoin="round"/>
  <path data-kz-tone="accent" d="M19 10.5A1.5 1.5 0 1 0 19 13.5A1.5 1.5 0 1 0 19 10.5Z" fill="currentColor"/>
</svg>
```

Absolute coordinates, rounded to 0.001, minimal separators, fixed attribute order, no identifiers, LF line endings. Fingerprints are SHA-256 of these exact bytes.

## Variant rules

| Variant | Kind | Rule |
|---|---|---|
| default | drawn | accent layer required when the concept declares an accent mode, forbidden otherwise |
| `--filled` | drawn | no accent layer |
| `--signal` | drawn | strokes only, no accent; rendered at 14 to 16 px with the 2.25 weight |
| accent | generated | colors the marked layers |
| bold | generated | 2.25 stroke, strokes-only glyphs |
| mirror | generated | exact horizontal mirror, own identifier |
| pulse | generated | CSS animation of the accent layer, disabled with `prefers-reduced-motion` |

Sizes, themes and mirrors are never new masters.
