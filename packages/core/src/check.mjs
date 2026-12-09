// Full repository check (what CI runs). No writes.
//   1. catalog and policy;
//   2. every collection: drawings, canonical masters, variant rules, provenance;
//   3. committed manifests equal the generated ones;
//   4. every distribution package is reproducible (two builds, same bytes) and
//      matches its packages/<pkg>/dist.sha256 (generator drift guard);
//   5. package metadata agrees with the generated files and the release policy.
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { buildPackages, distLock, lockPath, manifestFor, presentPackages } from './build.mjs'
import { lf } from './hash.mjs'
import { verifyPackages } from './packages.mjs'
import { loadRegistry, REPO_ROOT } from './registry.mjs'
import { lotVerdicts, verifyCatalog, verifyCollection } from './verify.mjs'

export const DIST_LOCK = lockPath('svg')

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
    const present = presentPackages(root)
    const a = buildPackages(registry, present)
    const b = buildPackages(loadRegistry(root), present)
    const packages = []
    let reproducible = true
    for (const [pkg, outputs] of a) {
      const lock = distLock(outputs)
      const same = lock === distLock(b.get(pkg))
      if (!same) {
        reproducible = false
        errors.push(`@pictarel/${pkg}: distribution is not reproducible, two builds differ`)
      }
      const file = join(root, lockPath(pkg))
      const committed = existsSync(file) ? lf(readFileSync(file, 'utf8')) : ''
      if (committed !== lock) errors.push(`${lockPath(pkg)}: generated distribution differs from the committed fingerprints (run: npm run manifest, then review the diff)`)
      packages.push({ name: `@pictarel/${pkg}`, files: outputs.size })
    }
    errors.push(...verifyPackages(root, a))
    distribution = { files: packages.reduce((n, p) => n + p.files, 0), packages, reproducible }
  }
  return { registry, errors, warnings, collections, distribution, concepts: registry.catalog.concepts.size }
}
