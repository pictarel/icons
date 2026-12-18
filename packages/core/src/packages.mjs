// Publication metadata of the distribution packages, checked against what the
// generators produce: every export resolves to a generated file, no runtime
// dependency, frameworks as peers only, one shared version, nothing publishable
// until the release decision.
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const GITHUB_REPO = 'pictarel/icons'

const PEERS = { react: ['react'], vue: ['vue'], svelte: ['svelte'], svg: [] }

/** Targets of an exports map, flattened over conditions. */
function exportTargets(exports) {
  const targets = []
  const walk = (key, value) => {
    if (typeof value === 'string') targets.push({ key, target: value })
    else if (value && typeof value === 'object') for (const v of Object.values(value)) walk(key, v)
  }
  for (const [key, value] of Object.entries(exports ?? {})) walk(key, value)
  return targets
}

/** Does a dist-relative path pattern with one "*" match a generated file? */
function resolves(target, outputs) {
  if (target === './package.json') return true
  if (!target.startsWith('./dist/')) return false
  const rel = target.slice('./dist/'.length)
  if (!rel.includes('*')) return outputs.has(rel)
  const [head, tail] = rel.split('*')
  return [...outputs.keys()].some((p) => p.startsWith(head) && p.endsWith(tail) && p.length > head.length + tail.length)
}

export function verifyPackages(root, built) {
  const errors = []
  const versions = new Map()
  const states = new Set()
  for (const [pkg, outputs] of built) {
    const file = join(root, 'packages', pkg, 'package.json')
    if (!existsSync(file)) {
      errors.push(`packages/${pkg}/package.json: missing`)
      continue
    }
    const meta = JSON.parse(readFileSync(file, 'utf8'))
    const where = `packages/${pkg}/package.json`
    versions.set(pkg, meta.version)
    if (meta.name !== `@pictarel/${pkg}`) errors.push(`${where}: name must be @pictarel/${pkg}`)
    // Two states only, the same for every distribution package: private and UNLICENSED before
    // the license decision; public, MIT and shipping the repository's LICENSE after it.
    const released = meta.private !== true
    states.add(released ? 'public' : 'private')
    if (released) {
      if (meta.license !== 'MIT') errors.push(`${where}: a public package is licensed MIT (decision 0002)`)
      const own = join(root, 'packages', pkg, 'LICENSE'), top = join(root, 'LICENSE')
      if (!existsSync(own)) errors.push(`packages/${pkg}/LICENSE: a public package ships the license`)
      else if (!existsSync(top) || readFileSync(own, 'utf8') !== readFileSync(top, 'utf8')) errors.push(`packages/${pkg}/LICENSE: must be identical to the repository LICENSE`)
    } else if (meta.license !== 'UNLICENSED') errors.push(`${where}: license must stay UNLICENSED while the package is private`)
    if (meta.type !== 'module') errors.push(`${where}: type must be module`)
    if (!/^\d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?$/.test(meta.version ?? '')) errors.push(`${where}: version must be a semantic version`)
    // Published metadata is immutable: it points at the repository, never at the portal's host,
    // so that moving the portal to another domain changes nothing in any published version.
    if (meta.homepage !== undefined && !(meta.homepage === `https://github.com/${GITHUB_REPO}/tree/main/packages/${pkg}#readme`)) errors.push(`${where}: homepage must be https://github.com/${GITHUB_REPO}/tree/main/packages/${pkg}#readme (never the portal's host)`)
    // Provenance ties a tarball to this repository and directory: both must be declared.
    if (meta.repository?.directory !== `packages/${pkg}` || !/^git\+https:\/\/github\.com\/[\w.-]+\/[\w.-]+\.git$/.test(meta.repository?.url ?? '')) errors.push(`${where}: repository must give the GitHub URL and directory packages/${pkg}`)
    if (meta.scripts && Object.keys(meta.scripts).length) errors.push(`${where}: scripts are not allowed in a distribution package`)
    if (meta.sideEffects !== false) errors.push(`${where}: sideEffects must be false`)
    if (JSON.stringify(meta.files) !== '["dist"]') errors.push(`${where}: files must be ["dist"]`)
    for (const field of ['dependencies', 'optionalDependencies', 'bundleDependencies', 'bundledDependencies']) {
      if (meta[field] && Object.keys(meta[field]).length) errors.push(`${where}: ${field} is not allowed (zero runtime dependency)`)
    }
    if (meta.scripts && Object.keys(meta.scripts).some((s) => /^(pre|post)?install$|^prepare$|^prepublish/.test(s))) errors.push(`${where}: install or publish lifecycle scripts are not allowed`)
    const peers = Object.keys(meta.peerDependencies ?? {}).sort()
    if (JSON.stringify(peers) !== JSON.stringify(PEERS[pkg] ?? [])) errors.push(`${where}: peerDependencies must be exactly [${(PEERS[pkg] ?? []).join(', ')}]`)
    const targets = exportTargets(meta.exports)
    if (!targets.length) errors.push(`${where}: exports map is missing`)
    for (const { key, target } of targets) if (!resolves(target, outputs)) errors.push(`${where}: export "${key}" -> ${target} resolves to no generated file`)
    if (meta.publishConfig && meta.publishConfig.access === 'public' && !released) errors.push(`${where}: publishConfig.access public is not allowed before the release decision`)
  }
  if (states.size > 1) errors.push('distribution packages are released together: all private, or all public')
  if (new Set(versions.values()).size > 1) errors.push(`distribution packages must share one version: ${[...versions].map(([p, v]) => `${p}@${v}`).join(', ')}`)
  return errors
}
