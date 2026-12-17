#!/usr/bin/env node
// Release rehearsal: produces everything a release would publish, without publishing.
//
//   node tools/release/rehearse.mjs --out <new dir> [--require-publishable]
//
// Steps, each one fatal:
//   1. one version for every package, a valid semantic version, a CHANGELOG section;
//   2. the repository check and the strict validation of every lot;
//   3. stage and pack every distribution package (tools/release/pack.mjs): exact
//      contents, identical bytes when packed twice, no private resource;
//   4. write the release candidate: tarballs, SHA256SUMS, release-manifest.json and
//      RELEASE_NOTES.md (the CHANGELOG section).
// The publication gate (license adopted, packages no longer private) is reported; with
// --require-publishable it is fatal, which is how the publishing workflow uses it.
// Writes nothing in the repository. No network access except npm's own pack step.
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { PACKAGES } from '../../packages/core/src/build.mjs'
import { REPO_ROOT } from '../../packages/core/src/registry.mjs'
import { npm, packAll } from './pack.mjs'
import { readLegalBlockers } from './legal-status.mjs'

const args = process.argv.slice(2)
const opt = (name) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : undefined }
const requirePublishable = args.includes('--require-publishable')
const outArg = opt('--out')
if (!outArg) { console.error('usage: rehearse.mjs --out <new directory> [--require-publishable]'); process.exit(2) }
const out = resolve(outArg)
if (out.startsWith(REPO_ROOT) || REPO_ROOT.startsWith(out)) { console.error(`refusing --out ${out}: it must be outside the repository`); process.exit(2) }
if (existsSync(out) && readdirSync(out).length) { console.error(`refusing --out ${out}: it must be empty or missing`); process.exit(2) }
mkdirSync(out, { recursive: true })

const problems = []
const step = (title) => console.log(`\n== ${title}`)
const readJson = (f) => JSON.parse(readFileSync(f, 'utf8'))

// 1. Versions and changelog.
step('versions and changelog')
const SEMVER = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-((?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*)(?:\.(?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*))*))?$/
const metas = Object.fromEntries(['core', ...PACKAGES].map((p) => [p, readJson(join(REPO_ROOT, 'packages', p, 'package.json'))]))
const versions = new Set(Object.values(metas).map((m) => m.version))
const version = metas.svg.version
if (versions.size !== 1) problems.push(`packages disagree on the version: ${Object.entries(metas).map(([p, m]) => `${p}@${m.version}`).join(', ')}`)
if (!SEMVER.test(version)) problems.push(`version ${version} is not a semantic version`)
const prerelease = version.includes('-')
const distTag = prerelease ? 'next' : 'latest'
const changelog = readFileSync(join(REPO_ROOT, 'CHANGELOG.md'), 'utf8')
const heading = changelog.split('\n').findIndex((l) => l.startsWith(`## [${version}]`))
let notes = ''
if (heading < 0) problems.push(`CHANGELOG.md has no "## [${version}]" section`)
else {
  const lines = changelog.split('\n')
  const end = lines.findIndex((l, i) => i > heading && l.startsWith('## '))
  notes = lines.slice(heading, end < 0 ? undefined : end).join('\n').trim()
}
console.log(`version ${version} (${prerelease ? 'pre-release, npm dist-tag next' : 'release, npm dist-tag latest'}), changelog section ${heading >= 0 ? 'found' : 'missing'}`)

// 2. Repository check and strict validation.
step('repository check and strict lot validation')
for (const cmd of [['check'], ['validate', '--strict']]) {
  const r = spawnSync(process.execPath, [join(REPO_ROOT, 'packages/core/bin/pictarel.mjs'), ...cmd], { cwd: REPO_ROOT, encoding: 'utf8' })
  const last = `${r.stdout}${r.stderr}`.trim().split('\n').slice(-1)[0]
  console.log(`pictarel ${cmd.join(' ')}: ${last}`)
  if (r.status !== 0) problems.push(`pictarel ${cmd.join(' ')} failed`)
}

// 3. Pack.
step('pack (exact contents, reproducible bytes, no private resource)')
const work = join(out, '.work')
const packed = packAll(work, { log: console.log })
if (packed.failed) problems.push(`${packed.failed} package(s) failed packing checks`)

// Publication gate: what still separates this candidate from a publishable release.
const blockers = []
for (const pkg of PACKAGES) {
  const m = metas[pkg]
  if (m.private === true) blockers.push(`@pictarel/${pkg}: private (release decision pending)`)
  if (m.license === 'UNLICENSED' || !m.license) blockers.push(`@pictarel/${pkg}: license UNLICENSED (license decision pending)`)
  if (!existsSync(join(REPO_ROOT, 'packages', pkg, 'LICENSE'))) blockers.push(`@pictarel/${pkg}: no LICENSE file`)
  else if (/\[[^\]]*(holder|confirm)[^\]]*\]/i.test(readFileSync(join(REPO_ROOT, 'packages', pkg, 'LICENSE'), 'utf8'))) blockers.push(`@pictarel/${pkg}: LICENSE does not name the copyright holder yet`)
}
// Legal conditions validated by the owners, one date each (docs/legal/status.json).
blockers.push(...readLegalBlockers(REPO_ROOT))
if (requirePublishable && blockers.length) problems.push('publication gate closed (see blockers)')

// 4. Release candidate.
step('release candidate')
const sha256 = (file) => createHash('sha256').update(readFileSync(file)).digest('hex')
mkdirSync(join(out, 'tarballs'), { recursive: true })
const sums = []
for (const pkg of PACKAGES) {
  const file = packed.tarballs[pkg]
  if (!file) continue
  const name = file.split(/[\\/]/).pop()
  cpSync(file, join(out, 'tarballs', name))
  sums.push(`${sha256(file)}  tarballs/${name}`)
}
writeFileSync(join(out, 'SHA256SUMS'), `${sums.join('\n')}\n`)
const git = spawnSync('git', ['rev-parse', 'HEAD'], { cwd: REPO_ROOT, encoding: 'utf8' })
const manifest = {
  schema: 'pictarel.release-candidate/1',
  version,
  dist_tag: distTag,
  commit: process.env.GITHUB_SHA ?? (git.status === 0 ? git.stdout.trim() : null),
  node: process.version,
  npm: npm(['--version'], REPO_ROOT).output.trim(),
  packages: packed.entries.map(({ name, version: v, tarball, files, size, unpackedSize, integrity, shasum, reproducible }) => ({ name, version: v, tarball, files, size, unpackedSize, integrity, shasum, reproducible })),
  publishable: blockers.length === 0,
  blockers,
}
writeFileSync(join(out, 'release-manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`)
writeFileSync(join(out, 'RELEASE_NOTES.md'), `${notes}\n`)
console.log(`written: ${out}`)
console.log(sums.join('\n'))
console.log(blockers.length ? `publication gate: closed\n  ${blockers.join('\n  ')}` : 'publication gate: open')

for (const p of problems) console.error(`FAIL ${p}`)
console.log(problems.length ? `\nREHEARSAL FAILED: ${problems.length} problem(s)` : `\nREHEARSAL OK: release candidate ${version} ready, nothing published`)
process.exit(problems.length ? 1 : 0)
