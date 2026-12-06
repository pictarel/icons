# Bootstrap

`from-archive.mjs` performed the one-time import of the Registre collection from the reviewed design archive and the historical provenance of lots 1 to 3. It is kept so the import stays reproducible and auditable.

```sh
node tools/bootstrap/from-archive.mjs \
  --archive <extracted Pictarel-Registre-1250-Review> \
  --archive-sha256 <sha256 of the zip> \
  --legacy-provenance <folder with lot-1.json, lot-2.json, lot-3.json> \
  --check
```

`--check` writes nothing and fails if the repository differs from what the import would produce. The archive is not stored in this repository. New lots go through `pictarel import`, not through this script.
