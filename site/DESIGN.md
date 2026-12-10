# Portal design contract

Source: the art direction in Figma, "Catalogue · bureau" (light) and "Catalogue · bureau sombre" (dark). Values below are the tokens of `src/styles/global.css`; components must use the tokens, never raw colors.

## Surfaces and ink

| Token | Light | Dark | Use |
|---|---|---|---|
| `--surface` | #f8f9f3 | #101e1c | page |
| `--card` | #ffffff | #142622 | tiles, panels, fields |
| `--ink` | #142e29 | #edf4e8 | text, icons |
| `--muted` | #50655d | #b4c6b8 | secondary text, inactive navigation |
| `--rule` | #d3dbce | #344941 | 1 px borders and grids |
| `--chip` | #e9eee2 | #233831 | quiet buttons, hover |
| `--accent` | #0d7567 | #69e5c4 | single accent: selection border, eyebrows, links, accent layers |
| `--primary` / `--on-primary` | #142e29 / #f4f7ec | #dcf694 / #142e29 | primary button, selected family |
| `--hero` | #113c34 | #12392f | Registre band; rule #32584b, title #f4f7ec, figures #cdded0, eyebrow lime #dcf694 |

No gradients. Shadows only on the floating listbox. Borders are 1 px; radius 5 px (controls, tiles), 6 px (panels), 8 px (hero).

## Type

- Display: Instrument Serif 104 px (64 px on mobile), letter-spacing -0.03em, the word "Registre" only.
- Interface: Inter 400 and 600; page titles 32 px, section titles 23 px, body 15 px, navigation 14 px.
- Mono: IBM Plex Mono for identifiers, eyebrows (11 to 12 px, uppercase, tracked), code and figures; figures use tabular numerals.

## Layout

- Max width 1 344 px, gutters 48 px (18 px under 760 px), header 70 px, sticky.
- Catalog: family rail 192 px, tiles 140 px minimum (151 × 103 in the comp), inspector 336 px. Under 1 180 px the rail becomes a scrolling chip row; under 760 px the inspector gives way to the icon page.
- Documentation: navigation 208 px, prose 72 characters, "on this page" 208 px.

## Iconography

Only Pictarel's own Registre glyphs, rendered from the canonical layers by `Icon.astro` or `svgElement`: never a hand-written path, never another library. Interface icons 16 px in buttons, 19 to 22 px in fields and toggles. Accent layers take `--accent` in the interface; previews of the playground render exactly what a package renders.

## Controls

No native select, date, search, radio or checkbox: the variant picker is a listbox button, the bold control a switch, sizes a segmented group, colors swatch buttons with a validated hex field, the search a text field with its own clear button. Steps (contribution page) carry semantic icons, not numbers.

## Motion

Color and border transitions of 150 ms, the listbox chevron rotation, the switch knob. Nothing animates on load; `prefers-reduced-motion` removes transitions.
