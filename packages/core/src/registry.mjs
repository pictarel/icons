// Registry loader. Pictarel separates four things:
//   concept     semantic meaning, collection-agnostic (catalog/concepts/<family>.json)
//   collection  a graphic style with its own SVG contract (collections/<id>/collection.json)
//   drawing     a master SVG of a concept in a collection, default or drawn variant
//               (collections/<id>/drawings.json, collections/<id>/svg/)
//   generated   variants computed from masters, never drawn (accent mode, bold, mirror)
// A distribution (packages/*) is produced from concepts and drawings, never edited.
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { resolveContract } from './contract.mjs'

export const REPO_ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..')

export const CONCEPT_ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
export const VARIANT_ID = /^[a-z]+$/
export const FILE_NAME = /^([a-z0-9]+(?:-[a-z0-9]+)*)(?:--([a-z]+))?\.svg$/
export const LOT_ID = /^[a-z]+(?:-[a-z0-9]+)+$/

export const readJson = (file) => JSON.parse(readFileSync(file, 'utf8'))

/** File name of a drawing: <concept>.svg or <concept>--<variant>.svg. */
export const fileOf = (concept, variant) => (variant === 'default' ? `${concept}.svg` : `${concept}--${variant}.svg`)

/** Loads catalog/: families, concepts (one file per family) and policy. */
export function loadCatalog(root = REPO_ROOT) {
  const dir = join(root, 'catalog')
  const families = readJson(join(dir, 'families.json'))
  const policy = existsSync(join(dir, 'policy.json')) ? readJson(join(dir, 'policy.json')) : { reserved: [], reactivations: [], homonyms: [], close_pairs: [] }
  const concepts = new Map()
  const sources = []
  const duplicates = []
  const conceptDir = join(dir, 'concepts')
  for (const name of readdirSync(conceptDir).filter((n) => n.endsWith('.json')).sort()) {
    const data = readJson(join(conceptDir, name))
    sources.push({ file: `catalog/concepts/${name}`, family: data.family, ids: (data.concepts ?? []).map((c) => c?.id) })
    for (const c of data.concepts ?? []) {
      if (concepts.has(c?.id)) duplicates.push(c.id)
      else concepts.set(c?.id, { ...c, family: c?.family ?? data.family })
    }
  }
  return { families, policy, concepts, sources, duplicates }
}

/** Loads one collection directory. */
export function loadCollection(dir) {
  const meta = readJson(join(dir, 'collection.json'))
  const contract = resolveContract(meta.contract)
  const drawingsDoc = readJson(join(dir, 'drawings.json'))
  const lots = new Map((meta.lots ?? []).map((l) => [l.id, l]))
  const drawings = new Map(Object.entries(drawingsDoc.concepts ?? {}))
  const files = new Map()
  const derived = new Map()
  // Identifiers become file names: refuse anything that is not a plain identifier
  // before any path is built, whichever command loads the collection.
  if (!CONCEPT_ID.test(meta.id ?? '')) throw new Error(`${dir}: invalid collection id "${meta.id}"`)
  for (const [concept, d] of drawings) {
    if (!CONCEPT_ID.test(concept)) throw new Error(`${meta.id}/drawings.json: invalid concept id "${concept}"`)
    for (const [variant, lot] of Object.entries(d.variants ?? {})) {
      if (variant !== 'default' && !VARIANT_ID.test(variant)) throw new Error(`${meta.id}/drawings.json: invalid variant "${variant}" for ${concept}`)
      files.set(fileOf(concept, variant), { concept, variant, lot })
    }
    const mirror = d.generated?.mirror
    if (mirror?.id) {
      if (!CONCEPT_ID.test(mirror.id)) throw new Error(`${meta.id}/drawings.json: invalid mirror id "${mirror.id}"`)
      // Optional text of its own (labels, meaning, usage, keywords); otherwise the source's.
      derived.set(mirror.id, { from: concept, kind: 'mirror', ...Object.fromEntries(['labels', 'meaning', 'usage', 'keywords'].filter((k) => mirror[k]).map((k) => [k, mirror[k]])) })
    }
  }
  return {
    id: meta.id,
    dir,
    meta,
    contract,
    lots,
    drawings,
    files,
    derived,
    svgDir: join(dir, 'svg'),
    provenanceDir: join(dir, 'provenance'),
    expectedFiles: (lot) => [...files].filter(([, v]) => v.lot === lot).map(([f]) => f).sort(),
  }
}

/** Loads the catalog and every collection under collections/. */
export function loadRegistry(root = REPO_ROOT) {
  const catalog = loadCatalog(root)
  const collections = new Map()
  const cdir = join(root, 'collections')
  for (const name of readdirSync(cdir, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort()) {
    if (!existsSync(join(cdir, name, 'collection.json'))) continue
    collections.set(name, loadCollection(join(cdir, name)))
  }
  return { root, catalog, collections }
}

/** Version of the distributions, from packages/svg/package.json. */
export function distributionVersion(root = REPO_ROOT) {
  return readJson(join(root, 'packages', 'svg', 'package.json')).version
}
