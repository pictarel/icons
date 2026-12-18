// Import: moves a strictly validated delivery into the canonical masters of a
// collection and records its provenance.
//
// Every master and fingerprint is prepared in memory before the first write. Files
// are then written to temporary names and renamed into place; the provenance record
// is renamed last. The repository is under version control: an interrupted import
// shows up as a working-tree diff and fails `pictarel check` until it is completed or
// reverted, so no lock or journal is kept here (the earlier library's importer needed one
// for concurrent multi-application deployments, which do not exist in this repository).
//
// Provenance is per file: an unchanged drawing keeps its entry; a replaced drawing takes
// the new delivery and its previous entry moves to revisions[].
import { existsSync, mkdirSync, renameSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { checkDelivery } from './delivery.mjs'
import { json, sha256 } from './hash.mjs'
import { readJson } from './registry.mjs'

export function importDelivery(dir, registry, collectionId, lot, { source, deliveryVersion }) {
  if (!source || !deliveryVersion) throw new Error('import needs --source and --delivery-version')
  const result = checkDelivery(dir, registry, collectionId, lot, { strict: true })
  if (result.failures.length) return { ...result, written: [] }
  const { collection } = result
  const provFile = join(collection.provenanceDir, `${lot}.json`)
  const previous = existsSync(provFile) ? readJson(provFile) : null
  const before = new Map((previous?.files ?? []).map((e) => [e.file, e]))
  const files = []
  const replaced = []
  const writes = []
  for (const r of result.conforming) {
    const masterSha = sha256(r.master)
    const old = before.get(r.file)
    if (old && old.master_sha256 === masterSha) { files.push(old); continue }
    if (old) replaced.push(old)
    files.push({ file: r.file, source, delivery_version: deliveryVersion, delivered_sha256: r.delivered_sha256, master_sha256: masterSha, master_bytes: Buffer.byteLength(r.master), layers: r.layers, accent_layers: r.accent_layers })
    writes.push([join(collection.svgDir, r.file), r.master])
  }
  files.sort((a, b) => (a.file < b.file ? -1 : 1))
  const revisions = [...(previous?.revisions ?? [])]
  if (replaced.length) revisions.push({ replaced_by: { source, delivery_version: deliveryVersion }, files: replaced })
  const record = {
    schema: 'pictarel.provenance/1',
    collection: collection.id,
    lot,
    ...(previous ? Object.fromEntries(Object.entries(previous).filter(([k]) => !['schema', 'collection', 'lot', 'count', 'files', 'revisions', 'last_import'].includes(k))) : {}),
    last_import: { source, delivery_version: deliveryVersion },
    count: files.length,
    files,
    ...(revisions.length ? { revisions } : {}),
  }
  mkdirSync(collection.svgDir, { recursive: true })
  mkdirSync(collection.provenanceDir, { recursive: true })
  const tag = `.pictarel-import-${process.pid}`
  for (const [path, content] of writes) writeFileSync(`${path}${tag}`, content, { flag: 'wx' })
  writeFileSync(`${provFile}${tag}`, json(record), { flag: 'wx' })
  for (const [path] of writes) renameSync(`${path}${tag}`, path)
  renameSync(`${provFile}${tag}`, provFile)
  return { ...result, written: writes.map(([p]) => p), replaced: replaced.map((e) => e.file) }
}
