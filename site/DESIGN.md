# Portal design contract

One idea carries the whole portal: **icons drawn in two inks**. Every page is a two-color print. The first ink draws; the second marks the part that acts, floods a field, and is chosen by the visitor from a deck of swatches. The tokens live in `src/styles/global.css`; components use the tokens, never raw colors.

## Inks

The list, the labels and the default live in `src/lib/inks.mjs`; the unit tests hold the values and the stylesheet together.

| Ink | Hex | Ink text on it | Accent on white |
|---|---|---|---|
| Emerald (default) | #00a06a | 5.4:1 | 3.4:1 |
| Cobalt | #3f7ef7 | 4.8:1 | 3.8:1 |
| Violet | #9b6cf0 | 5.1:1 | 3.6:1 |
| Raspberry | #ee4377 | 5.0:1 | 3.7:1 |
| Vermilion | #f04e23 | 5.1:1 | 3.6:1 |
| One ink | none | - | - |

- **Text never takes the second ink.** Text is printed in `--ink` on paper, or in `--on-field` on a field. The second ink underlines, fills or paints an accent layer.
- A new ink passes 4.5:1 under the ink text and 3:1 on the four papers below, or it is not added.
- "One ink" prints everything in the text color: the library stays legible without its second plate.

## Surfaces

| Token | Light | Dark | Use |
|---|---|---|---|
| `--paper` | #ffffff | #141514 | page, sticky toolbar |
| `--stock` | #f2f4f1 | #1f2120 | code, quiet hover, figures |
| `--ink` | #141514 | #f1f3ef | text, icons, strong rules, pressed controls |
| `--quiet` | #5a5f5b | #a6aca7 | secondary text |
| `--line` | #d9ddd8 | #343836 | 1 px separators |
| `--spot` | the ink | the ink | accent layers, link underline |
| `--field`, `--on-field`, `--knock` | the ink, #141514, #ffffff | same | flooded region, its text, its accent layers |

No gradient, no shadow, no card. Regions are separated by a rule, a field or white space. Strong rules are 1.5 px in `--ink`, quiet ones 1 px in `--line`. Radius 4 px on controls, 0 on fields. **Field** means "chosen" (page, family, ink); **ring** (2 px in `--ink`) means "you are here" (selected icon, family in view).

## Type

- Special Gothic, variable weight, for everything that is read: titles 700 at -0.036em, text 400, controls 600. Titles go from 28 to 104 px; body text is 16 to 18 px; nothing is under 13 px except the labels of the strips on phones.
- Fragment Mono for identifiers and code only.
- Two stand-in faces (Arial, Roboto) carry the measured widths of Special Gothic, and the font is preloaded: nothing moves when it arrives. Widths of text blocks are in `em`, never `ch`, for the same reason.
- No small uppercase label above titles, no decorative numbering. Names in the two languages stand at the same rank, one under the other or in two columns.

## Layout

- Everything hangs from a 32 px gutter (18 px on phones), at any width. Header 60 px, scrolls away; the 68 px toolbar of the catalog stays.
- Cover (`Fan.astro`): the field with the title, then six strips; the chosen strip is pulled out of the deck. Height 39 % of the viewport, 300 to 440 px, so the first icons are always in the first screen.
- Catalog: family rail 236 px, wall of 68 px tiles with 32 px icons and no border, inspector 372 px. Rail and inspector stay in view and scroll on their own. The copy action is in the first screen at 1440 × 900. Under 1 180 px the rail becomes a scrolling row; under 760 px a tile opens the icon page.
- Every other page opens on a band (`Band.astro`): the field, the title, one icon. The icon page shows its drawing whole; the others let it bleed.
- Documentation: navigation 204 px, running text about 80 characters in a 790 px column that code and tables fill, "on this page" 220 px.

## Iconography

Only Pictarel's own Registre glyphs, rendered from the canonical layers by `Icon.astro` or `svgElement`: never a hand-written path, never another library. Drawings shown on a grid fill it exactly: its lines are the 24 units of the drawing (`.grid24`). Accent layers take `--spot` on paper and `--knock` on a field; the previews of the icon page (`.pi-raw`) render exactly what a package renders.

## Controls

No native select, date, search, radio or checkbox: the variant picker is a listbox button, names and bold are switches, sizes a segmented group, colors swatch buttons with a validated hex field, the search a text field with its own clear button. Steps (contribution page) carry semantic icons, not numbers. The code to copy always says what the page shows, chosen ink included.

## Motion

One movement, **registration**: the first plate is in place, the second slides into register. It plays on the cover, on each selected icon and, following the scroll, on the three plates of the home page. Choosing an ink wipes the field from the strips to the left while the accents of the wall change along the same diagonal. The drawing followed from the catalog to its page morphs between the two (cross-document view transition). Curve `cubic-bezier(0.16, 1, 0.3, 1)`, 160 to 720 ms, transforms, clips, opacity and color only.

No library: CSS and the Web Animations API. Browsers without scroll timelines or view transitions show the final state. `prefers-reduced-motion` removes every movement. Scroll-linked animations are written with longhands: the CSS minifier folds `animation-timeline` into the shorthand, which browsers reject.
