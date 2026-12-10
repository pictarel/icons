// Stages and packs the distribution packages exactly as they would be published.
// Shared by the consumer suite and the release rehearsal, so what the consumers
// install is what a release would publish.
//
// For every package: a stage directory holds package.json, README.md, LICENSE (once
// adopted) and the generated dist; `npm pack` runs twice and must give the same
// bytes; the tarball must contain exactly the staged files; no staged text may carry
// a private resource or another product's name.
import { spawnSync } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { PACKAGES, buildPackages } from '../../packages/core/src/build.mjs'
import { loadRegistry, REPO_ROOT } from '../../packages/core/src/registry.mjs'
import { PRODUCT_NAMES, RULES, scanText } from '../audit/rules.mjs'

const COMPANIONS = ['README.md', 'LICENSE']

export function npm(args, cwd, env = process.env) {
  const t = Date.now()
  const r = spawnSync('npm', args, { cwd, env, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024, shell: process.platform === 'win32' })
  return { ok: r.status === 0, status: r.status, output: `${r.stdout ?? ''}${r.stderr ?? ''}`, ms: Date.now() - t }
}

const packInfo = (output) => JSON.parse(output.slice(output.indexOf('[')))[0]

/**
 * @param {string} work  empty directory owned by the caller
 * @returns {{ entries: object[], tarballs: Record<string,string>, failed: number }}
 */
export function packAll(work, { root = REPO_ROOT, env = process.env, log = () => {} } = {}) {
  for (const d of ['stage', 'tarballs', 'tarballs-again']) mkdirSync(join(work, d), { recursive: true })
  const built = buildPackages(loadRegistry(root))
  const entries = []
  const tarballs = {}
  let failed = 0
  for (const pkg of PACKAGES) {
    const stage = join(work, 'stage', pkg)
    const src = join(root, 'packages', pkg)
    mkdirSync(stage, { recursive: true })
    cpSync(join(src, 'package.json'), join(stage, 'package.json'))
    const companions = COMPANIONS.filter((f) => existsSync(join(src, f)))
    for (const f of companions) cpSync(join(src, f), join(stage, f))
    for (const [path, content] of built.get(pkg)) {
      const target = join(stage, 'dist', path)
      mkdirSync(dirname(target), { recursive: true })
      writeFileSync(target, content)
    }
    const expected = ['package.json', ...companions, ...[...built.get(pkg).keys()].map((p) => `dist/${p}`)].sort()

    const leaks = []
    for (const f of expected) {
      if (!/\.(json|js|ts|svelte|svg|md|txt)$|^LICENSE$/.test(f)) { leaks.push(`${f}: unexpected file type`); continue }
      for (const hit of scanText(readFileSync(join(stage, f), 'utf8'), [...RULES, ...PRODUCT_NAMES])) leaks.push(`${f}:${hit}`)
    }

    const packed = npm(['pack', '--json', '--pack-destination', join(work, 'tarballs')], stage, env)
    const again = npm(['pack', '--json', '--pack-destination', join(work, 'tarballs-again')], stage, env)
    writeFileSync(join(work, `pack-${pkg}.log`), packed.output)
    const entry = { name: `@pictarel/${pkg}`, ok: packed.ok && again.ok }
    if (entry.ok) {
      const info = packInfo(packed.output)
      const info2 = packInfo(again.output)
      const files = info.files.map((f) => f.path).sort()
      Object.assign(entry, {
        version: info.version,
        tarball: info.filename,
        files: info.entryCount,
        size: info.size,
        unpackedSize: info.unpackedSize,
        integrity: info.integrity,
        shasum: info.shasum,
        reproducible: info.integrity === info2.integrity,
        unexpected: files.filter((f) => !expected.includes(f)),
        missing: expected.filter((f) => !files.includes(f)),
        leaks,
      })
      entry.ok = !entry.unexpected.length && !entry.missing.length && entry.reproducible && !leaks.length
      tarballs[pkg] = join(work, 'tarballs', info.filename)
    } else entry.error = packed.output.trim().split('\n').slice(-25).join('\n')
    if (!entry.ok) failed++
    entries.push(entry)
    log(`${entry.ok ? 'PASS' : 'FAIL'} pack ${entry.name}@${entry.version ?? '?'}: ${entry.files ?? '-'} files, ${entry.size ?? '-'} B packed, ${entry.unpackedSize ?? '-'} B unpacked, reproducible ${entry.reproducible}${entry.unexpected?.length ? `, unexpected ${entry.unexpected.slice(0, 5)}` : ''}${entry.missing?.length ? `, missing ${entry.missing.slice(0, 5)}` : ''}${leaks.length ? `, leaks ${leaks.slice(0, 5)}` : ''}`)
  }
  return { entries, tarballs, failed }
}
