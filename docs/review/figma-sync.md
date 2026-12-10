# Figma workshop synchronization

The SVG masters in this repository are canonical. The Figma workshop (private) mirrors them for design work; when the two differ, the repository wins.

## 2026-12-10: pre-release refinements

After the eight refinements were imported and CI passed on the branch, the canonical components of the workshop were updated in place:

| Icon | Component kept | Previous master | New master |
|---|---|---|---|
| mail-opened | `1:94` | `405cbf9f3b63...` | `4fab7c2ba86c...` |
| book-docs | `1:436` | `f66142677340...` | `dc2d4bd5c658...` |
| mail-envelope | `1:526` | `e6ec3653754f...` | `a743a9e2f097...` |
| shipment | `11:592` | `e05417d6c818...` | `28fd5be66ec8...` |
| ring-topology | `33:5169` | `6d1c4b70074d...` | `dc65b8daf944...` |
| binary-heap | `33:5329` | `aea5761d164e...` | `b8446ae5e375...` |
| trie | `33:5340` | `6e612653912f...` | `3c8b8f493dce...` |
| trophy | `42:5088` | `0eb249106809...` | `977cd71d8691...` |

- Only the vector layers of each component were replaced, with the layers of the approved proposal (ink and accent layers still bound to the local variables). The component nodes, their identifiers and their instances are unchanged: the 6 instances of shipment and the 1 instance of mail-envelope now show the new drawing.
- The previous geometry is kept in the section "Historique · géométries remplacées le 2026-12-10 (hors catalogue)", as plain frames: no component and no instance, so nothing there appears in the assets panel or duplicates the active catalog.
- The proposals in the review section are renamed "... · proposition intégrée le 2026-12-10" and left in place as the record of the review.
- The workshop stays private. Fingerprints are the SHA-256 of the master files (first 12 hexadecimal digits shown).
