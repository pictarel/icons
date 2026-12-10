// Repository verification: the catalog, its policy, every collection, every master
// and every provenance record. Read-only; returns errors (blocking) and warnings.
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { IconError, masterSvg, normalize } from './contract.mjs'
import { lf, sha256, SHA256 } from './hash.mjs'
import { CONCEPT_ID, FILE_NAME, LOT_ID, VARIANT_ID, fileOf, readJson } from './registry.mjs'
import { drawingRuleErrors } from './rules.mjs'

const isText = (v) => typeof v === 'string' && v.trim().length > 0
const isList = (v) => Array.isArray(v) && v.every(isText)
const LOCALES = ['en', 'fr']

/**
 * Checks catalog/: families, concepts and policy.
 * related and relationships target a concept, or a drawn variant of a concept
 * (<concept>--<variant>, a visual neighbour) that some collection actually draws.
 * @param {Set<string>} drawnVariants ids of drawn variant files across collections
 */
export function verifyCatalog({ families, policy, concepts, sources, duplicates }, drawnVariants = new Set()) {
  const errors = []
  const warnings = []
  const exists = (target) => concepts.has(target) || (drawnVariants.has(target) && concepts.has(target.split('--')[0]))
  const familyIds = new Set()
  for (const fam of families.families ?? []) {
    if (!CONCEPT_ID.test(fam.id ?? '')) errors.push(`families.json: invalid family id "${fam.id}"`)
    if (familyIds.has(fam.id)) errors.push(`families.json: duplicate family ${fam.id}`)
    familyIds.add(fam.id)
    for (const loc of LOCALES) if (!isText(fam.labels?.[loc])) errors.push(`families.json: ${fam.id} has no ${loc} label`)
  }
  for (const id of duplicates) errors.push(`concept ${id}: defined more than once`)
  for (const src of sources) {
    if (!familyIds.has(src.family)) errors.push(`${src.file}: unknown family "${src.family}"`)
    if (src.file !== `catalog/concepts/${src.family}.json`) errors.push(`${src.file}: must be named after its family (${src.family}.json)`)
    const sorted = [...src.ids].sort()
    if (JSON.stringify(sorted) !== JSON.stringify(src.ids)) errors.push(`${src.file}: concepts must be sorted by id`)
  }
  for (const famId of familyIds) if (!sources.some((s) => s.family === famId)) warnings.push(`family ${famId} has no concept file`)
  for (const [id, c] of concepts) {
    const at = `concept ${id}`
    if (!CONCEPT_ID.test(id ?? '')) { errors.push(`${at}: invalid id (lowercase words separated by hyphens)`); continue }
    if (!familyIds.has(c.family)) errors.push(`${at}: unknown family ${c.family}`)
    for (const loc of LOCALES) if (!isText(c.labels?.[loc])) errors.push(`${at}: missing ${loc} label`)
    // The catalog is bilingual: every text field exists in every locale.
    for (const field of ['meaning', 'usage']) {
      for (const loc of LOCALES) if (!isText(c[field]?.[loc])) errors.push(`${at}: missing ${loc} ${field}`)
      for (const loc of Object.keys(c[field] ?? {})) if (!LOCALES.includes(loc)) errors.push(`${at}: ${field} has unknown locale ${loc}`)
    }
    for (const field of ['keywords', 'synonyms']) {
      for (const loc of LOCALES) if (!isList(c[field]?.[loc]) || !c[field][loc].length) errors.push(`${at}: ${field}.${loc} must be a non-empty list of strings`)
    }
    if (!Array.isArray(c.related) || !c.related.length) errors.push(`${at}: at least one related concept is required`)
    for (const r of c.related ?? []) {
      if (r === id) errors.push(`${at}: related to itself`)
      else if (!exists(r)) errors.push(`${at}: related concept ${r} does not exist`)
    }
    if (new Set(c.related ?? []).size !== (c.related ?? []).length) errors.push(`${at}: duplicate related concept`)
    for (const rel of c.relationships ?? []) {
      if (!isText(rel.type) || !exists(rel.target) || rel.target === id) errors.push(`${at}: relationship ${JSON.stringify(rel)} has no valid target`)
    }
    const known = new Set(['id', 'family', 'labels', 'meaning', 'usage', 'keywords', 'synonyms', 'related', 'subcategory', 'relationships'])
    for (const k of Object.keys(c)) if (!known.has(k)) errors.push(`${at}: unknown field ${k}`)
  }
  // Policy: reserved identifiers, reactivations, acknowledged homonyms, close pairs.
  const reserved = new Set()
  for (const r of policy.reserved ?? []) {
    if (!CONCEPT_ID.test(r.id ?? '') || !isText(r.reason)) errors.push(`policy: reserved entry ${JSON.stringify(r)} needs an id and a reason`)
    if (concepts.has(r.id)) errors.push(`policy: ${r.id} is reserved and cannot be an active concept`)
    reserved.add(r.id)
  }
  for (const r of policy.reactivations ?? []) {
    if (!concepts.has(r.id)) errors.push(`policy: reactivated concept ${r.id} is not in the catalog`)
    if (reserved.has(r.id)) errors.push(`policy: ${r.id} is both reserved and reactivated`)
    if (!isText(r.scope) || !isText(r.date)) errors.push(`policy: reactivation of ${r.id} needs a date and a scope`)
  }
  const acknowledged = new Set((policy.homonyms ?? []).map((h) => `${h.locale}:${h.label.toLowerCase()}`))
  for (const loc of LOCALES) {
    const byLabel = new Map()
    for (const [id, c] of concepts) {
      const key = c.labels?.[loc]?.trim().toLowerCase()
      if (!key) continue
      byLabel.set(key, [...(byLabel.get(key) ?? []), id])
    }
    for (const [label, ids] of byLabel) {
      if (ids.length < 2) continue
      const msg = `label collision (${loc}) "${label}": ${ids.join(', ')}`
      if (acknowledged.has(`${loc}:${label}`)) warnings.push(`${msg} (acknowledged homonym)`)
      else errors.push(`${msg}: rename one label or record the homonym in catalog/policy.json`)
    }
  }
  for (const h of policy.homonyms ?? []) for (const id of h.ids ?? []) if (!concepts.has(id)) errors.push(`policy: homonym entry names unknown concept ${id}`)
  for (const p of policy.close_pairs ?? []) {
    const [a, b] = p.ids ?? []
    if (!concepts.has(a) || !concepts.has(b)) { errors.push(`policy: close pair ${a}/${b} names an unknown concept`); continue }
    const linked = concepts.get(a).related.includes(b) || concepts.get(b).related.includes(a)
    if (!linked) errors.push(`policy: close pair ${a}/${b} must be linked through related`)
    if (!isText(p.guidance)) errors.push(`policy: close pair ${a}/${b} needs integration guidance`)
  }
  return { errors, warnings, reserved }
}

/** Checks one collection: drawings, masters, rules and provenance. */
const OPTICAL_STATUS = new Set(['pending-art-review', 'accepted-optical-exception'])

export function verifyCollection(collection, catalog, { reserved = new Set() } = {}) {
  const errors = []
  const warnings = []
  const { id, meta, contract, drawings, files, derived, lots, svgDir, provenanceDir } = collection
  const at = `collections/${id}`
  // Every error is attributed to a lot (through its file) or to the whole collection,
  // so per-lot verdicts never depend on parsing messages.
  const lotFaults = new Map()
  const fileFaults = new Set()
  let collectionFaults = 0
  const fault = (msg, { file, lot } = {}) => {
    errors.push(msg)
    if (file) fileFaults.add(file)
    const owner = lot ?? (file ? files.get(file)?.lot : undefined)
    if (owner) lotFaults.set(owner, (lotFaults.get(owner) ?? 0) + 1)
    else collectionFaults++
  }
  if (!['active', 'reserved', 'archived'].includes(meta.status)) fault(`${at}: status must be active, reserved or archived`)
  for (const [lotId, lot] of lots) if (!LOT_ID.test(lotId) || !lot.title?.en) fault(`${at}: lot ${lotId} needs a valid id and an English title`)
  const drawnVariants = new Set(['default', ...Object.keys(meta.variants?.drawn ?? {})])
  for (const [concept, d] of drawings) {
    if (!catalog.concepts.has(concept)) fault(`${at}/drawings.json: ${concept} is not a catalog concept`)
    if (reserved.has(concept)) fault(`${at}/drawings.json: ${concept} is a reserved identifier`)
    if (!d.variants?.default) fault(`${at}/drawings.json: ${concept} has no default drawing`)
    for (const [variant, lot] of Object.entries(d.variants ?? {})) {
      if (!VARIANT_ID.test(variant) || !drawnVariants.has(variant)) fault(`${at}/drawings.json: ${concept} declares unknown drawn variant "${variant}"`)
      if (!lots.has(lot)) fault(`${at}/drawings.json: ${fileOf(concept, variant)} belongs to unregistered lot "${lot}"`, { lot })
    }
    for (const g of Object.keys(d.generated ?? {})) if (!meta.variants?.generated?.[g]) fault(`${at}/drawings.json: ${concept} declares unknown generated variant "${g}"`)
  }
  if (meta.coverage === 'complete') for (const c of catalog.concepts.keys()) if (!drawings.has(c)) fault(`${at}: complete collection without a drawing for ${c}`)
  for (const [mid, m] of derived) {
    if (catalog.concepts.has(mid) || files.has(`${mid}.svg`)) fault(`${at}: generated mirror ${mid} collides with a concept or a master`)
    if (!CONCEPT_ID.test(mid)) fault(`${at}: generated mirror id ${mid} is invalid`)
    if (!drawings.has(m.from)) fault(`${at}: generated mirror ${mid} has no source`)
    // A mirror with text of its own has it complete in both languages, like a concept.
    if (m.labels || m.meaning || m.usage || m.keywords) {
      for (const k of ['labels', 'meaning', 'usage']) for (const lang of ['en', 'fr']) if (typeof m[k]?.[lang] !== 'string' || !m[k][lang].trim()) fault(`${at}: generated mirror ${mid} needs ${k}.${lang}`)
      for (const lang of ['en', 'fr']) if (m.keywords && !(Array.isArray(m.keywords[lang]) && m.keywords[lang].every((w) => typeof w === 'string' && w.trim()))) fault(`${at}: generated mirror ${mid} keywords.${lang} must be a list of words`)
    }
  }
  // Masters on disk.
  const onDisk = existsSync(svgDir) ? readdirSync(svgDir).filter((f) => f.endsWith('.svg')).sort() : []
  const stats = { masters: onDisk.length, warnings: 0, byLot: {} }
  const fileInfo = new Map()
  const opticalWarned = new Set()
  for (const file of onDisk) {
    const entry = files.get(file)
    if (!FILE_NAME.test(file)) { fault(`${at}/svg/${file}: invalid file name`, { file }); continue }
    if (!entry) { fault(`${at}/svg/${file}: no drawing of this name in drawings.json`, { file }); continue }
    const raw = readFileSync(join(svgDir, file))
    const text = raw.toString('utf8')
    if (text.includes('\r')) fault(`${at}/svg/${file}: CRLF line endings (masters are LF)`, { file })
    try {
      const { layers, warnings: w } = normalize(text, file, contract)
      if (masterSvg(layers, contract) !== text) fault(`${at}/svg/${file}: not canonical (import it again instead of editing by hand)`, { file })
      for (const e of drawingRuleErrors(layers, { variant: entry.variant, drawing: drawings.get(entry.concept), collection })) fault(`${at}/svg/${file}: ${e}`, { file })
      for (const x of w) warnings.push(`${at}/svg/${file}: ${x}`)
      if (w.length) stats.warnings++
      if (w.some((x) => x.includes('exceeds the optical area'))) opticalWarned.add(file)
      fileInfo.set(file, { sha256: sha256(raw), bytes: raw.length, layers: layers.length, accent: layers.filter((l) => l.tone === 'accent').length })
    } catch (err) {
      if (!(err instanceof IconError)) throw err
      fault(`${at}/svg/${err.message}`, { file })
    }
  }
  for (const file of files.keys()) if (!onDisk.includes(file)) fault(`${at}/svg/${file}: missing master`, { file })
  // Optical-area warnings are tolerated by the contract, but each one must be a known
  // case: either pending an art review, or an exception accepted for the exact drawing
  // that was reviewed (its SHA-256). A new warning is a regression; a changed drawing
  // loses its acceptance and needs a new review; a resolved case leaves the list.
  const opticalFile = join(collection.dir, 'reviews', 'optical-area.json')
  if (existsSync(opticalFile)) {
    const where = `${at}/reviews/optical-area.json`
    const review = readJson(opticalFile)
    const items = Array.isArray(review.items) ? review.items : []
    if (review.count !== items.length) fault(`${where}: count ${review.count} for ${items.length} items`)
    const tracked = new Map()
    for (const item of items) {
      if (tracked.has(item.file)) fault(`${where}: duplicate item ${item.file}`)
      tracked.set(item.file, item)
      if (!OPTICAL_STATUS.has(item.status)) { fault(`${where}: ${item.file} has unknown status ${JSON.stringify(item.status)}`); continue }
      if (!opticalWarned.has(item.file)) { fault(`${where}: ${item.file} no longer exceeds the optical area: move it to resolved`); continue }
      if (item.status === 'accepted-optical-exception') {
        if (!SHA256.test(item.sha256 ?? '') || !isText(item.decision?.by) || !isText(item.decision?.justification)) fault(`${where}: ${item.file} is accepted without the reviewed fingerprint, reviewer and justification`)
        else if (fileInfo.get(item.file)?.sha256 !== item.sha256) fault(`${where}: ${item.file} changed since its exception was accepted: the new drawing needs a new art review`)
      }
    }
    for (const file of opticalWarned) if (!tracked.has(file)) fault(`${at}/svg/${file}: exceeds the optical area and is not a known case (regression: correct the drawing, or record an art decision in ${where})`)
  }
  // Provenance: one record per lot, one entry per master of the lot.
  const provFiles = existsSync(provenanceDir) ? readdirSync(provenanceDir).filter((f) => f.endsWith('.json')).sort() : []
  const covered = new Set()
  for (const pf of provFiles) {
    const where = `${at}/provenance/${pf}`
    const prov = readJson(join(provenanceDir, pf))
    if (`${prov.lot}.json` !== pf) fault(`${where}: lot "${prov.lot}" does not match the file name`, { lot: prov.lot })
    if (!lots.has(prov.lot)) { fault(`${where}: lot ${prov.lot} is not registered in collection.json`, { lot: prov.lot }); continue }
    const entries = Array.isArray(prov.files) ? prov.files : []
    if (prov.count !== entries.length) fault(`${where}: count ${prov.count} for ${entries.length} entries`, { lot: prov.lot })
    const expected = collection.expectedFiles(prov.lot)
    const seen = new Set()
    for (const e of entries) {
      if (seen.has(e.file)) fault(`${where}: duplicate entry for ${e.file}`, { lot: prov.lot })
      seen.add(e.file)
      if (!isText(e.source) || !isText(e.delivery_version)) fault(`${where}: ${e.file} has no source delivery`, { lot: prov.lot })
      for (const k of ['delivered_sha256', 'master_sha256']) if (!SHA256.test(e[k] ?? '')) fault(`${where}: ${e.file} has an invalid ${k}`, { lot: prov.lot })
      if (!expected.includes(e.file)) { fault(`${where}: ${e.file} does not belong to ${prov.lot}`, { lot: prov.lot }); continue }
      const info = fileInfo.get(e.file)
      if (info && info.sha256 !== e.master_sha256) fault(`${where}: ${e.file} fingerprint differs from the master on disk`, { lot: prov.lot })
      if (info && e.master_bytes !== undefined && e.master_bytes !== info.bytes) fault(`${where}: ${e.file} master_bytes differs`, { lot: prov.lot })
      covered.add(e.file)
    }
    for (const f of expected) if (!seen.has(f)) fault(`${where}: no entry for ${f}`, { lot: prov.lot })
    for (const [i, rev] of (prov.revisions ?? []).entries()) {
      if (!isText(rev.replaced_by?.source)) fault(`${where}: revision ${i + 1} has no replacing delivery`, { lot: prov.lot })
      for (const f of rev.files ?? []) {
        if (!FILE_NAME.test(f.file ?? '')) fault(`${where}: revision ${i + 1} names no master`, { lot: prov.lot })
        for (const k of ['delivered_sha256', 'master_sha256']) if (!SHA256.test(f[k] ?? '')) fault(`${where}: revision of ${f.file} has an invalid ${k}`, { lot: prov.lot })
      }
    }
    stats.byLot[prov.lot] = { expected: expected.length, recorded: entries.length }
  }
  for (const lotId of lots.keys()) if (!provFiles.includes(`${lotId}.json`) && collection.expectedFiles(lotId).length) fault(`${at}: lot ${lotId} has no provenance record`, { lot: lotId })
  for (const file of onDisk) if (files.has(file) && !covered.has(file)) fault(`${at}/svg/${file}: master without provenance (import it with pictarel import)`, { file })
  return { errors, warnings, stats, fileInfo, fileFaults, lotFaults, collectionFaults }
}

/**
 * Per-lot strict verdicts for a verified collection. A lot is complete when every
 * expected master is present and conforming, its provenance is clean, and the
 * collection itself has no structural error.
 */
export function lotVerdicts(collection, result) {
  const out = []
  for (const [lotId, lot] of collection.lots) {
    const expected = collection.expectedFiles(lotId)
    const conforming = expected.filter((f) => result.fileInfo.has(f) && !result.fileFaults.has(f))
    const refused = result.collectionFaults > 0 || (result.lotFaults.get(lotId) ?? 0) > 0 || conforming.length !== expected.length
    out.push({ lot: lotId, title: lot.title.en, expected: expected.length, conforming: conforming.length, verdict: refused ? 'REFUSED' : 'LOT COMPLETE' })
  }
  return out
}
