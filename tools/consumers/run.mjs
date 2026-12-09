#!/usr/bin/env node
// Consumer suite: tests the packages as a developer receives them.
//   1. stage and `npm pack` every distribution package; the tarball must contain
//      exactly package.json, README.md and the generated dist, and packing twice
//      must give the same bytes;
//   2. lint the packed metadata (publint, Are the Types Wrong);
//   3. copy each fixture outside the monorepo, install the tarballs and pinned
//      framework versions, and run its `verify` script (type check, build, SSR,
//      hydration, bundle measurements).
// Heavy: run it on the dev VPS or in CI, not on a workstation.
//   node tools/consumers/run.mjs [--work <dir>] [--only react,vue] [--skip-lint]
import { spawnSync } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { PACKAGES, buildPackages } from '../../packages/core/src/build.mjs'
import { loadRegistry, REPO_ROOT } from '../../packages/core/src/registry.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const args = process.argv.slice(2)
const opt = (name) => {
  const i = args.indexOf(name)
  return i >= 0 ? args[i + 1] : undefined
}
const work = resolve(opt('--work') ?? join(process.env.RUNNER_TEMP ?? '/tmp', 'pictarel-consumers'))
const only = opt('--only')?.split(',')
const skipLint = args.includes('--skip-lint')
const LINT_TOOLS = { publint: '0.3.25', '@arethetypeswrong/cli': '0.18.5' }
const env = { ...process.env, CI: '1', NEXT_TELEMETRY_DISABLED: '1', NUXT_TELEMETRY_DISABLED: '1', npm_config_fund: 'false', npm_config_audit: 'false', npm_config_update_notifier: 'false' }

// The work directory is wiped before each run. Only a directory this tool created
// (it carries the marker file) or a missing one is accepted: never delete anything else.
const MARKER = '.pictarel-consumers-workdir'
if (work.startsWith(REPO_ROOT) || REPO_ROOT.startsWith(work)) {
  console.error(`refusing --work ${work}: it must be outside the repository`)
  process.exit(2)
}
if (existsSync(work)) {
  if (!existsSync(join(work, MARKER))) {
    console.error(`refusing --work ${work}: it exists and was not created by this tool (no ${MARKER}); choose a new directory`)
    process.exit(2)
  }
  rmSync(work, { recursive: true, force: true })
}
mkdirSync(work, { recursive: true })
writeFileSync(join(work, MARKER), 'Created by tools/consumers/run.mjs; deleted and recreated on each run.\n')
for (const d of ['stage', 'tarballs', 'tarballs-again', 'fixtures', 'logs']) mkdirSync(join(work, d), { recursive: true })

const report = { node: process.version, npm: null, packages: [], lint: [], fixtures: [] }
let failed = 0

function run(cmd, cmdArgs, cwd, log) {
  const t = Date.now()
  const r = spawnSync(cmd, cmdArgs, { cwd, env, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024, shell: process.platform === 'win32' })
  const output = `${r.stdout ?? ''}${r.stderr ?? ''}`
  if (log) writeFileSync(join(work, 'logs', log), `$ ${cmd} ${cmdArgs.join(' ')}\n${output}`)
  return { ok: r.status === 0, status: r.status, output, ms: Date.now() - t }
}
const tail = (s, n = 25) => s.trim().split('\n').slice(-n).join('\n')
report.npm = run('npm', ['--version'], work).output.trim()

// 1. Stage and pack.
const built = buildPackages(loadRegistry(REPO_ROOT))
const tarballs = {}
for (const pkg of PACKAGES) {
  const stage = join(work, 'stage', pkg)
  const src = join(REPO_ROOT, 'packages', pkg)
  mkdirSync(stage, { recursive: true })
  cpSync(join(src, 'package.json'), join(stage, 'package.json'))
  if (existsSync(join(src, 'README.md'))) cpSync(join(src, 'README.md'), join(stage, 'README.md'))
  for (const [path, content] of built.get(pkg)) {
    const target = join(stage, 'dist', path)
    mkdirSync(dirname(target), { recursive: true })
    writeFileSync(target, content)
  }
  const packed = run('npm', ['pack', '--json', '--pack-destination', join(work, 'tarballs')], stage, `pack-${pkg}.log`)
  const again = run('npm', ['pack', '--json', '--pack-destination', join(work, 'tarballs-again')], stage)
  const entry = { name: `@pictarel/${pkg}`, ok: packed.ok && again.ok }
  if (entry.ok) {
    const [info] = JSON.parse(packed.output.slice(packed.output.indexOf('[')))
    const [info2] = JSON.parse(again.output.slice(again.output.indexOf('[')))
    const files = info.files.map((f) => f.path).sort()
    const expected = ['package.json', ...(existsSync(join(src, 'README.md')) ? ['README.md'] : []), ...[...built.get(pkg).keys()].map((p) => `dist/${p}`)].sort()
    const unexpected = files.filter((f) => !expected.includes(f))
    const missing = expected.filter((f) => !files.includes(f))
    Object.assign(entry, {
      tarball: info.filename,
      files: info.entryCount,
      size: info.size,
      unpackedSize: info.unpackedSize,
      integrity: info.integrity,
      reproducible: info.integrity === info2.integrity,
      unexpected,
      missing,
    })
    entry.ok = !unexpected.length && !missing.length && entry.reproducible
    tarballs[pkg] = join(work, 'tarballs', info.filename)
  } else entry.error = tail(packed.output)
  if (!entry.ok) failed++
  report.packages.push(entry)
  console.log(`${entry.ok ? 'PASS' : 'FAIL'} pack ${entry.name}: ${entry.files ?? '-'} files, ${entry.size ?? '-'} B packed, ${entry.unpackedSize ?? '-'} B unpacked, reproducible ${entry.reproducible}${entry.unexpected?.length ? `, unexpected ${entry.unexpected.slice(0, 5)}` : ''}${entry.missing?.length ? `, missing ${entry.missing.slice(0, 5)}` : ''}`)
}

// 2. Lint the packed packages.
if (!skipLint) {
  const tools = join(work, 'tools')
  mkdirSync(tools, { recursive: true })
  writeFileSync(join(tools, 'package.json'), JSON.stringify({ private: true, devDependencies: LINT_TOOLS }))
  const install = run('npm', ['install', '--loglevel=error'], tools, 'lint-install.log')
  const bin = (name) => join(tools, 'node_modules', '.bin', name)
  for (const pkg of PACKAGES) {
    if (!install.ok) break
    const pub = run(bin('publint'), ['run', join(work, 'stage', pkg), '--strict', '--level', 'suggestion'], tools, `publint-${pkg}.log`)
    report.lint.push({ tool: 'publint', pkg, ok: pub.ok, output: tail(pub.output, 12) })
    console.log(`${pub.ok ? 'PASS' : 'FAIL'} publint @pictarel/${pkg}${pub.ok ? '' : `\n${tail(pub.output, 12)}`}`)
    if (!pub.ok) failed++
    // Are the Types Wrong resolves types for JS entry points; .svelte entry points are typed by svelte-check in the fixtures.
    if (pkg === 'react' || pkg === 'vue') {
      const attw = run(bin('attw'), [tarballs[pkg], '--profile', 'esm-only', '--format', 'table-flipped'], tools, `attw-${pkg}.log`)
      report.lint.push({ tool: 'attw', pkg, ok: attw.ok, output: tail(attw.output, 12) })
      console.log(`${attw.ok ? 'PASS' : 'FAIL'} attw --profile esm-only @pictarel/${pkg}${attw.ok ? '' : `\n${tail(attw.output, 12)}`}`)
      if (!attw.ok) failed++
    }
  }
  if (!install.ok) {
    failed++
    report.lint.push({ tool: 'install', ok: false, output: tail(install.output) })
    console.log(`FAIL lint tools install\n${tail(install.output)}`)
  }
}

// 3. Fixtures, installed from the tarballs only.
const fixturesDir = join(here, 'fixtures')
for (const name of readdirSync(fixturesDir).sort()) {
  if (only && !only.includes(name)) continue
  const src = join(fixturesDir, name)
  const dir = join(work, 'fixtures', name)
  cpSync(src, dir, { recursive: true, filter: (p) => !/[\\/](node_modules|dist|\.next|\.nuxt|\.output|\.svelte-kit|build)([\\/]|$)/.test(p.slice(src.length)) })
  cpSync(join(here, 'shared'), join(dir, 'shared'), { recursive: true })
  const meta = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'))
  for (const [from, to] of Object.entries(meta.pictarel.copy ?? {})) cpSync(join(src, from), join(dir, to), { recursive: true })
  meta.dependencies = { ...(meta.dependencies ?? {}) }
  for (const pkg of meta.pictarel.packages) meta.dependencies[`@pictarel/${pkg}`] = `file:${tarballs[pkg]}`
  writeFileSync(join(dir, 'package.json'), `${JSON.stringify(meta, null, 2)}\n`)

  const install = run('npm', ['install', '--loglevel=error'], dir, `${name}-install.log`)
  const result = { name, description: meta.pictarel.description, install_ms: install.ms }
  if (!install.ok) {
    Object.assign(result, { ok: false, stage: 'install', output: tail(install.output) })
  } else {
    const verify = run('npm', ['run', 'verify'], dir, `${name}-verify.log`)
    const versions = {}
    for (const dep of Object.keys({ ...meta.dependencies, ...meta.devDependencies })) {
      const p = join(dir, 'node_modules', dep, 'package.json')
      if (existsSync(p)) versions[dep] = JSON.parse(readFileSync(p, 'utf8')).version
    }
    Object.assign(result, { ok: verify.ok, verify_ms: verify.ms, versions, summary: verify.output.split('\n').filter((l) => /^(PASS|FAIL)|passed$/.test(l)), output: verify.ok ? undefined : tail(verify.output, 40) })
    if (existsSync(join(dir, 'metrics.json'))) result.metrics = JSON.parse(readFileSync(join(dir, 'metrics.json'), 'utf8'))
  }
  if (!result.ok) failed++
  report.fixtures.push(result)
  console.log(`${result.ok ? 'PASS' : 'FAIL'} fixture ${name} (install ${Math.round(install.ms / 1000)} s${result.verify_ms ? `, verify ${Math.round(result.verify_ms / 1000)} s` : ''})`)
  for (const line of result.summary ?? []) console.log(`  ${line}`)
  if (!result.ok) console.log(result.output)
}

writeFileSync(join(work, 'report.json'), `${JSON.stringify(report, null, 2)}\n`)
console.log(`\nreport: ${join(work, 'report.json')}`)
console.log(failed ? `FAILED: ${failed} problem(s)` : 'OK: every package and consumer passed')
process.exit(failed ? 1 : 0)
