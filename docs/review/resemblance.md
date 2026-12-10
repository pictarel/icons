# Resemblance review

A screening of the 1,250 Registre masters against nine open icon libraries, run on 2026-12-10. It points the art review and counsel at the drawings worth a second look. **It does not prove originality, and a high score does not prove copying.** No drawing was changed.

Machine-readable summary (names and scores only, no third-party drawing): [`collections/registre/reviews/resemblance.json`](../../collections/registre/reviews/resemblance.json).

## Method

1. Each Registre master and each reference icon is rendered by Chromium as an image at 32 x 32 px, in black; a pixel with alpha 128 or more is ink.
2. Ink is dilated by 1 px, so a stroke drawn half a pixel away still overlaps.
3. For each Registre icon and each library, a coarse 8 x 8 density comparison keeps the 6 closest candidates; each is scored with the Dice coefficient of the two dilated images, best of the nine 1 px shifts.
4. Each icon keeps its best match per library.

Reproduce, on a machine that can run Chromium (outside the repository for the reference packages):

```sh
mkdir refs && cd refs && npm pack lucide-static@1.89.0 @tabler/icons@3.56.0 @phosphor-icons/core@2.1.1 \
  heroicons@2.2.0 feather-icons@4.29.2 remixicon@4.9.1 bootstrap-icons@1.13.2 iconoir@7.12.2 \
  @material-symbols/svg-400@0.50.0   # then extract each tarball to refs/<package name>/
tools/dev/heavy.sh node tools/review/resemblance.mjs --refs refs --out resemblance-raw.json
node tools/review/resemblance-report.mjs resemblance-raw.json --out summary.json
```

The measured set is fingerprinted (`registre_sha256` in the summary: SHA-256 of the masters' text joined in name order); it matches the masters of this release candidate.

| Library | Version | License | Icons compared |
|---|---|---|---|
| Lucide (`lucide-static`) | 1.89.0 | ISC | 2,506 |
| Tabler (`@tabler/icons`, outline and filled) | 3.56.0 | MIT | 6,916 |
| Phosphor (`@phosphor-icons/core`, regular and fill) | 2.1.1 | MIT | 3,024 |
| Heroicons (24 outline and solid) | 2.2.0 | MIT | 648 |
| Feather | 4.29.2 | MIT | 287 |
| Remix Icon | 4.9.1 | Apache-2.0 | 3,229 |
| Bootstrap Icons | 1.13.2 | MIT | 2,078 |
| Iconoir (regular and solid) | 7.12.2 | MIT | 1,671 |
| Material Symbols (outlined, weight 400) | 0.50.0 | Apache-2.0 | 7,892 |

28,251 reference icons, all rendered. Not compared: commercial sets (Font Awesome Pro, Streamline, Nucleo...), brand logos, and anything not published as SVG files in these packages.

## Reading the scores

Thin strokes on a 32 px grid overlap a lot by construction: the best score per library has a median of 0.83 and a 90th percentile of 0.91. Only the upper tail carries information, so the thresholds were set from this distribution:

| Class | Rule | Icons |
|---|---|---|
| Shared convention | 3 or more libraries at 0.93 or more | 86 |
| Near-identical | best 0.97 or more, fewer than 3 libraries at 0.93 | 4 |
| Marked | best 0.93 or more, ahead of the second library by 0.05 or more | 18 |
| Close | best 0.93 or more, otherwise | 121 |
| Distinct | best under 0.93 | 1,021 |

**Shared conventions** are the symbols themselves: chevrons, check, plus and minus, close, status marks (info, warning, error, success), sun, globe, monitor, grid layouts. Several independent libraries converge on the same pixels because the symbol leaves little room. Nothing to do.

## Cases for review

The 22 near-identical and marked cases. First reading made from the side-by-side renders in the design review dossier; it is a pointer for the art director and counsel, not a decision.

| Icon | Best match | Score | First reading |
|---|---|---|---|
| `git-commit` | Material `commit`, Phosphor `git-commit` | 0.982 | universal symbol (circle on a line); two libraries agree |
| `mail-envelope` | Phosphor `envelope-simple` | 0.979 | universal envelope; same construction, look at proportions |
| `trophy` | Material `trophy` | 0.971 | common cup silhouette; compare handles and base |
| `manhole-cover` | Tabler `oval-vertical` (filled) | 0.970 | false positive: filled oval against a striped outline |
| `mail-opened` | Phosphor `envelope-open` | 0.963 | **closest construction in the set** (open flap, inner lines): review first |
| `dock-bottom` | Remix `inbox-line` | 0.959 | different subject, shared rectangle |
| `infinity` | Tabler `infinity` | 0.958 | mathematical sign |
| `bridge` | Phosphor `bridge-fill` | 0.954 | same subject, different construction |
| `document-file` | Tabler `invoice` | 0.954 | generic document outline |
| `shield-off` | Tabler `hexagon-off` | 0.954 | different shape, shared slash |
| `artboard` | Remix `crop-fill` | 0.952 | shared crop marks convention |
| `picture-in-picture` | Material `picture_in_picture_alt` | 0.951 | interface convention |
| `summation` | Lucide `sigma` | 0.950 | letter form |
| `dental-brush` | Material `ink_pen` | 0.949 | different subject, shared diagonal |
| `finish-line` | Tabler `flag-2` (filled) | 0.947 | flag convention |
| `dining-cutlery` | Material `restaurant` (fill) | 0.942 | common fork and knife |
| `copy` | Tabler `copy` | 0.940 | interface convention (two offset sheets) |
| `bounding-box` | Tabler `player-stop` | 0.939 | square; different meaning |
| `insert-row` | Remix `closed-captioning-line` | 0.936 | different subject, shared frame |
| `eye-hide` | Tabler `eye-off` | 0.935 | interface convention (eye and slash) |
| `org-chart` | Tabler `sitemap` (filled) | 0.931 | tree convention, different boxes |
| `user-profile` | Bootstrap `person` | 0.930 | head and shoulders convention |

Suggested priority: `mail-opened`, then `mail-envelope`, `trophy` and `git-commit`. If the original delivery notes say a reference was used for any drawing, that drawing should be reviewed whatever its score.

## Limits

- A raster comparison at 32 px sees silhouettes, not construction details (corner radii, stroke ends, node placement); two drawings can score high with different paths, and a traced drawing could score lower if it was resized or re-stroked.
- Only nine libraries, free and published on npm, were compared; resemblance to logos, commercial sets or icons from products was not measured.
- Each icon is compared with the 6 coarse candidates per library; a close match ranked lower by the density filter can be missed.
- The thresholds come from this run's distribution; rerunning with other libraries changes the tail.

Legal context: [legal/rights-chain.md](../legal/rights-chain.md). Art review dossier generator: `tools/review/design-review.mjs` ([its instructions](../../tools/review/DESIGN-REVIEW.md)).
