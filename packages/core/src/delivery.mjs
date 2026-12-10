// Delivery validation: judges a folder of new or refined drawings against a
// registered lot of a collection, before anything enters the repository.
//
//   partial (default)  during production: only present files are judged; missing
//                      files are listed without failing.
//   strict             a complete lot: any missing, refused or out-of-scope file fails.
//
// A lot must be registered in collection.json and its drawings declared in
// drawings.json (the concepts in the catalog) before a delivery can be judged:
// an unregistered lot is a usage error, never an implicit acceptance.
import { lstatSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { IconError, masterSvg, normalize } from './contract.mjs'
import { sha256 } from './hash.mjs'
import { FILE_NAME, LOT_ID } from './registry.mjs'
import { drawingRuleErrors } from './rules.mjs'

export class UsageError extends Error {}

/** Companion files tolerated next to delivered SVG files. */
export const COMPANIONS = new Set(['notes.md', 'preview.html', 'delivery-report.json', 'SHA256SUMS'])

export function checkDelivery(dir, registry, collectionId, lot, { strict = false } = {}) {
  const collection = registry.collections.get(collectionId)
  if (!collection) throw new UsageError(`unknown collection: ${collectionId}`)
  // The lot names the provenance file written by import: never trust its shape.
  if (!LOT_ID.test(lot ?? '')) throw new UsageError(`invalid lot identifier: ${JSON.stringify(lot)}`)
  if (!collection.lots.has(lot)) throw new UsageError(`lot "${lot}" is not registered in collections/${collectionId}/collection.json`)
  const reserved = new Set((registry.catalog.policy.reserved ?? []).map((r) => r.id))
  const report = []
  for (const name of readdirSync(dir).sort()) {
    const stat = lstatSync(join(dir, name))
    if (stat.isDirectory()) continue
    if (stat.isSymbolicLink() || !stat.isFile()) {
      report.push({ file: name, errors: ['symbolic link or special file refused'], warnings: [], scope: 'out-of-scope' })
      continue
    }
    if (!name.toLowerCase().endsWith('.svg')) {
      if (!COMPANIONS.has(name)) report.push({ file: name, errors: [], warnings: ['non-SVG file ignored'], scope: 'not-svg' })
      continue
    }
    const r = { file: name, errors: [], warnings: [] }
    report.push(r)
    const m = FILE_NAME.exec(name)
    if (!m) { r.errors.push('file name: <id>.svg or <id>--<variant>.svg, lowercase words and hyphens'); r.scope = 'out-of-scope'; continue }
    const id = m[1]
    if (reserved.has(id)) { r.errors.push('reserved identifier (catalog/policy.json): do not produce'); r.scope = 'out-of-scope'; continue }
    if (!registry.catalog.concepts.has(id)) { r.errors.push(`unknown concept: ${id} (add it to the catalog first)`); r.scope = 'out-of-scope'; continue }
    const entry = collection.files.get(name)
    if (!entry) {
      const planned = [...collection.files].filter(([, v]) => v.concept === id).map(([f]) => f)
      r.errors.push(`file not planned in drawings.json for ${id}${planned.length ? ` (${planned.join(', ')} only)` : ''}`)
      r.scope = 'out-of-scope'
      continue
    }
    if (entry.lot !== lot) {
      r.scope = 'other-lot'
      if (strict) r.errors.push(`drawing of ${entry.lot}: outside the delivered ${lot}`)
      else r.warnings.push(`drawing of ${entry.lot}, outside ${lot}`)
    } else r.scope = lot
    const bytes = readFileSync(join(dir, name))
    r.delivered_sha256 = sha256(bytes)
    let result
    try { result = normalize(bytes.toString('utf8'), name, collection.contract) } catch (err) {
      if (!(err instanceof IconError)) throw err
      r.errors.push(err.message.replace(`${name}: `, ''))
      continue
    }
    r.warnings.push(...result.warnings)
    r.errors.push(...drawingRuleErrors(result.layers, { variant: entry.variant, drawing: collection.drawings.get(entry.concept), collection }))
    try { r.master = masterSvg(result.layers, collection.contract) } catch (err) {
      if (!(err instanceof IconError)) throw err
      r.errors.push(err.message)
    }
    r.layers = result.layers.length
    r.accent_layers = result.layers.filter((l) => l.tone === 'accent').length
  }
  const expected = collection.expectedFiles(lot)
  const conforming = report.filter((r) => r.file.endsWith('.svg') && !r.errors.length && r.scope === lot)
  const missing = expected.filter((f) => !report.some((r) => r.file === f))
  const refused = report.filter((r) => r.errors.length)
  const outOfScope = report.filter((r) => r.scope === 'out-of-scope' || (r.scope === 'other-lot' && strict))
  const failures = []
  if (refused.length) failures.push(`${refused.length} file(s) refused`)
  if (strict && missing.length) failures.push(`${missing.length} required file(s) missing`)
  if (strict && outOfScope.length) failures.push(`${outOfScope.length} file(s) out of scope`)
  const verdict = failures.length ? 'REFUSED' : strict ? 'LOT COMPLETE' : 'CONFORMING (production in progress)'
  return { collection, mode: strict ? 'strict' : 'partial', lot, verdict, expected, conforming, refused, missing, outOfScope, failures, report }
}
