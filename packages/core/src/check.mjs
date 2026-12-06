// Full repository check (what CI runs). No writes.
//   1. catalog and policy;
//   2. every collection: drawings, canonical masters, variant rules, provenance;
//   3. committed manifests equal the generated ones;
//   4. the distribution is reproducible (two builds, same bytes) and matches
//      packages/svg/dist.sha256 (generator drift guard).
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { buildDistribution, distLock, manifestFor } from './build.mjs'
import { lf } from './hash.mjs'
import { loadRegistry, REPO_ROOT } from './registry.mjs'
import { lotVerdicts, verifyCatalog, verifyCollection } from './verify.mjs'

export const DIST_LOCK = 'packages/svg/dist.sha256'

export function checkRepository(root = REPO_ROOT) {
  const registry = loadRegistry(root)
  const errors = []
  const warnings = []
  const drawnVariants = new Set([...registry.collections.values()].flatMap((c) => [...c.files.values()].filter((f) => f.variant !== 'default').map((f) => `${f.concept}--${f.variant}`)))
  const cat = verifyCatalog(registry.catalog, drawnVariants)
  errors.push(...cat.errors)
  warnings.push(...cat.warnings)
  const collections = []
  for (const collection of registry.collections.values()) {
    const res = verifyCollection(collection, registry.catalog, { reserved: cat.reserved })
    errors.push(...res.errors)
    warnings.push(...res.warnings)
    const manifestPath = join(collection.dir, 'manifest.json')
    let drift = false
    if (!res.errors.length) {
      const expected = manifestFor(collection, registry.catalog)
      drift = !existsSync(manifestPath) || lf(readFileSync(manifestPath, 'utf8')) !== expected
      if (drift) errors.push(`collections/${collection.id}/manifest.json: out of date (run: npm run manifest)`)
    }
    collections.push({ id: collection.id, status: collection.meta.status, stats: res.stats, lots: lotVerdicts(collection, res) })
  }
  let distribution = null
  if (!errors.length) {
    const a = buildDistribution(registry)
    const b = buildDistribution(loadRegistry(root))
    const lockA = distLock(a)
    const reproducible = lockA === distLock(b)
    if (!reproducible) errors.push('distribution is not reproducible: two builds differ')
    const lockPath = join(root, DIST_LOCK)
    const committed = existsSync(lockPath) ? lf(readFileSync(lockPath, 'utf8')) : ''
    if (committed !== lockA) errors.push(`${DIST_LOCK}: generated distribution differs from the committed fingerprints (run: npm run manifest, then review the diff)`)
    distribution = { files: a.size, reproducible }
  }
  return { registry, errors, warnings, collections, distribution, concepts: registry.catalog.concepts.size }
}
