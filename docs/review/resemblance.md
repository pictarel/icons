# Resemblance review

A screening of the 1,250 Registre masters against nine open icon libraries. It points the art review and counsel at the drawings worth a second look. **It does not prove originality, a high score does not prove copying, and it is not a legal opinion.**

Two measurements, same method and references: the first on 2026-12-10 (shared development machine, arm64), on the masters the art review was made on; the second on the release candidate 0.1.0-rc.2, after the eight refinements, by `.github/workflows/verification.yml` on a GitHub-hosted runner (x64), which measured the previous masters again in the same job. That re-measurement gave exactly the first run's counts and review list: the environment does not move the results. The numbers below are those of the release candidate unless a column says otherwise.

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

The measured set is fingerprinted (`registre_sha256` in the summary: SHA-256 of the masters' text joined in name order): `de345729...` before the refinements, `e68c6c8e...` for the release candidate, which is the summary committed in the repository. The before/after comparison is `tools/review/resemblance-compare.mjs`; it refuses two measurements whose method or reference versions differ.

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

| Class | Rule | Before refinements | Release candidate |
|---|---|---|---|
| Shared convention | 3 or more libraries at 0.93 or more | 86 | 86 |
| Near-identical | best 0.97 or more, fewer than 3 libraries at 0.93 | 4 | 2 |
| Marked | best 0.93 or more, ahead of the second library by 0.05 or more | 18 | 17 |
| Close | best 0.93 or more, otherwise | 121 | 120 |
| Distinct | best under 0.93 | 1,021 | 1,025 |

**Shared conventions** are the symbols themselves: chevrons, check, plus and minus, close, status marks (info, warning, error, success), sun, globe, monitor, grid layouts. Several independent libraries converge on the same pixels because the symbol leaves little room. Nothing to do.

## Cases for review

The near-identical and marked cases of the release candidate, with the decision of the art review of 2026-12-10 (Astra, approved by the owners). The review examined 22 cases: 19 kept with a justification, 3 redrawn.

| Icon | Class | Best match | Score | Art review |
|---|---|---|---|---|
| `git-commit` | near | Material `commit` | 0.982 | kept: shared convention (circle on a line) |
| `manhole-cover` | near | Tabler `oval-vertical` | 0.970 | kept: surface-level match: a filled oval against a striped cover |
| `dock-bottom` | marked | Remix `inbox-line` | 0.959 | kept: common frame, different subject |
| `infinity` | marked | Tabler `infinity` | 0.958 | kept: mathematical notation |
| `bridge` | marked | Phosphor `bridge-fill` | 0.954 | kept: same subject, distinct construction |
| `document-file` | marked | Tabler `invoice` | 0.954 | kept: document convention (folded corner) |
| `shield-off` | marked | Tabler `hexagon-off` | 0.954 | kept: disabled-state convention (slash) |
| `artboard` | marked | Remix `crop-fill` | 0.952 | kept: artboard convention (crop marks) |
| `picture-in-picture` | marked | Material `picture_in_picture_alt` | 0.951 | kept: interface convention |
| `summation` | marked | Lucide `icons/sigma` | 0.950 | kept: mathematical notation (sigma) |
| `dental-brush` | marked | Material `ink_pen` | 0.949 | kept: shared diagonal, different subject |
| `finish-line` | marked | Tabler `flag-2` | 0.947 | kept: flag convention |
| `dining-cutlery` | marked | Material `restaurant-fill` | 0.942 | kept: restaurant convention (fork and knife) |
| `copy` | marked | Tabler `copy` | 0.940 | kept: duplication convention (offset sheets) |
| `bounding-box` | marked | Tabler `player-stop` | 0.939 | kept: common square, different meaning |
| `insert-row` | marked | Remix `closed-captioning-line` | 0.936 | kept: frame detected by mistake |
| `eye-hide` | marked | Tabler `eye-off` | 0.935 | kept: visibility convention (eye and slash) |
| `org-chart` | marked | Tabler `sitemap` | 0.931 | kept: hierarchy convention |
| `user-profile` | marked | Bootstrap `icons/person` | 0.930 | kept: person convention (head and shoulders) |

The three redrawn cases, measured again in the same job:

| Icon | Before | Release candidate | Art review |
|---|---|---|---|
| `mail-envelope` | near 0.979 (Phosphor `envelope-simple`) | distinct 0.922 | redrawn: trapezoid flap with a flat bottom |
| `mail-opened` | marked 0.963 (Phosphor `envelope-open`) | distinct 0.897 | redrawn: letter rising from a V pocket, no cross bracing |
| `trophy` | near 0.971 (Material `trophy`) | distinct 0.856 | redrawn: low flared cup, angular handles, small pedestal |

The other refinements: `book-docs` went from close 0.946 (Tabler `book`) to distinct 0.872; `binary-heap`, `trie`, `ring-topology` and `shipment` stay distinct (0.793, 0.809, 0.876, 0.856). No icon entered review; no other icon's measurement changed.

If the original delivery notes say a reference was used for any drawing, that drawing should be reviewed whatever its score. A kept case is an art decision; whether it raises a legal question is for counsel.

## Limits

- A raster comparison at 32 px sees silhouettes, not construction details (corner radii, stroke ends, node placement); two drawings can score high with different paths, and a traced drawing could score lower if it was resized or re-stroked.
- Only nine libraries, free and published on npm, were compared; resemblance to logos, commercial sets or icons from products was not measured.
- Each icon is compared with the 6 coarse candidates per library; a close match ranked lower by the density filter can be missed.
- The thresholds come from this run's distribution; rerunning with other libraries changes the tail.

Legal context: [legal/rights-chain.md](../legal/rights-chain.md). Art review dossier generator: `tools/review/design-review.mjs` ([its instructions](../../tools/review/DESIGN-REVIEW.md)).
