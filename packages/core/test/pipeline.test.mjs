// End-to-end pipeline on a fixture repository: delivery validation, import,
// provenance and revisions, manifest, distribution lock, and tamper detection.
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, test } from 'node:test'
import { buildDistribution, distLock, manifestFor } from '../src/build.mjs'
import { DIST_LOCK, checkRepository } from '../src/check.mjs'
import { UsageError, checkDelivery } from '../src/delivery.mjs'
import { json } from '../src/hash.mjs'
import { importDelivery } from '../src/import.mjs'
import { loadRegistry } from '../src/registry.mjs'

const S = 'stroke="currentColor" stroke-width="1.75" stroke-linecap="square" stroke-linejoin="round"'
const svg = (body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none">${body}</svg>`
const concept = (id, related) => ({ id, labels: { en: id, fr: id }, meaning: { en: `Meaning of ${id}.`, fr: `Sens de ${id}.` }, usage: { en: `Usage of ${id}.`, fr: `Usage de ${id}.` }, keywords: { en: [id], fr: [id] }, synonyms: { en: [id], fr: [id] }, related: [related] })

const root = mkdtempSync(join(tmpdir(), 'pictarel-fixture-'))
after(() => rmSync(root, { recursive: true, force: true }))
const write = (rel, content) => { mkdirSync(join(root, rel, '..'), { recursive: true }); writeFileSync(join(root, rel), content) }

write('catalog/families.json', json({ schema: 'pictarel.families/1', families: [{ id: 'core', labels: { en: 'Core', fr: 'Base' } }] }))
write('catalog/concepts/core.json', json({ schema: 'pictarel.concepts/1', family: 'core', concepts: [concept('alpha', 'beta'), concept('beta', 'alpha'), concept('gamma', 'alpha')] }))
write('catalog/policy.json', json({ schema: 'pictarel.policy/1', reserved: [{ id: 'old-thing', reason: 'Archived.' }], reactivations: [], homonyms: [], close_pairs: [] }))
write('collections/demo/collection.json', json({
  schema: 'pictarel.collection/1', id: 'demo', name: 'Demo', status: 'active', coverage: 'complete',
  contract: { stroke: { width: 1.75, linecap: 'square', linejoin: 'round' } },
  variants: { drawn: { signal: { accent: false, fill: false } }, generated: { accent: {}, bold: { strokeWidth: 2.25, fill: false }, mirror: { axis: 'x' } } },
  lots: [{ id: 'demo-1', title: { en: 'Demo 1' } }, { id: 'demo-2', title: { en: 'Demo 2' } }],
}))
write('collections/demo/drawings.json', json({ schema: 'pictarel.drawings/1', collection: 'demo', concepts: {
  alpha: { variants: { default: 'demo-1' }, generated: { accent: true, mirror: { id: 'alpha-flipped' } } },
  beta: { variants: { default: 'demo-1' }, generated: { bold: true } },
  gamma: { variants: { default: 'demo-2', signal: 'demo-2' } },
} }))
write('packages/svg/package.json', json({ name: '@pictarel/svg', version: '0.0.0-test', private: true, type: 'module', license: 'UNLICENSED', sideEffects: false, files: ['dist'], exports: { './demo/*.svg': './dist/demo/svg/*.svg' }, repository: { type: 'git', url: 'git+https://github.com/pictarel/icons.git', directory: 'packages/svg' } }))
mkdirSync(join(root, 'collections/demo/svg'), { recursive: true })

const delivery = (name, files) => {
  const dir = join(root, '.deliveries', name)
  mkdirSync(dir, { recursive: true })
  for (const [f, body] of Object.entries(files)) writeFileSync(join(dir, f), body)
  return dir
}
const ALPHA = svg(`<path d="M4 12H17" ${S}/><circle cx="19" cy="12" r="1.5" fill="currentColor" data-kz-tone="accent"/>`)
const BETA = svg(`<path d="M5 5L19 19M19 5L5 19" ${S}/>`)
const refresh = () => {
  const reg = loadRegistry(root)
  for (const c of reg.collections.values()) writeFileSync(join(c.dir, 'manifest.json'), manifestFor(c, reg.catalog))
  writeFileSync(join(root, DIST_LOCK), distLock(buildDistribution(loadRegistry(root))))
}

test('an unregistered lot is a usage error, never an implicit acceptance', () => {
  const dir = delivery('unregistered', { 'alpha.svg': ALPHA })
  assert.throws(() => checkDelivery(dir, loadRegistry(root), 'demo', 'demo-9'), UsageError)
  assert.throws(() => checkDelivery(dir, loadRegistry(root), 'nope', 'demo-1'), UsageError)
})

test('security: a lot id that would escape the provenance directory is refused, even if registered', () => {
  const reg = loadRegistry(root)
  const collection = reg.collections.get('demo')
  for (const lot of ['../../escape', 'demo-1/../x', 'demo-1\\x', '']) {
    collection.lots.set(lot, { id: lot, title: { en: 'hostile' } })
    assert.throws(() => checkDelivery(delivery(`hostile-${lot.length}`, { 'alpha.svg': ALPHA }), reg, 'demo', lot), (e) => e instanceof UsageError && /invalid lot/.test(e.message))
  }
})

test('partial and strict delivery verdicts', () => {
  const dir = delivery('partial', { 'alpha.svg': ALPHA, 'notes.md': 'notes' })
  const partial = checkDelivery(dir, loadRegistry(root), 'demo', 'demo-1')
  assert.equal(partial.verdict, 'CONFORMING (production in progress)')
  assert.deepEqual(partial.missing, ['beta.svg'])
  const strict = checkDelivery(dir, loadRegistry(root), 'demo', 'demo-1', { strict: true })
  assert.equal(strict.verdict, 'REFUSED')
})

test('delivery rules: reserved, unknown, out of lot, accent and fill rules', () => {
  const dir = delivery('rules', {
    'old-thing.svg': BETA,
    'zeta.svg': BETA,
    'alpha--filled.svg': BETA,
    'alpha.svg': svg(`<path d="M4 12H20" ${S}/>`),
    'beta.svg': svg(`<path d="M5 5L19 19" ${S}/><circle cx="12" cy="12" r="2" fill="currentColor"/>`),
    'gamma.svg': BETA,
  })
  const r = checkDelivery(dir, loadRegistry(root), 'demo', 'demo-1', { strict: true })
  const err = (f) => r.report.find((x) => x.file === f).errors.join(' | ')
  assert.match(err('old-thing.svg'), /reserved identifier/)
  assert.match(err('zeta.svg'), /unknown concept/)
  assert.match(err('alpha--filled.svg'), /not planned/)
  assert.match(err('alpha.svg'), /accent mode: mark at least one accent layer/)
  assert.match(err('beta.svg'), /generated bold weight: strokes only/)
  assert.match(err('gamma.svg'), /outside the delivered demo-1/)
  const signal = delivery('signal', { 'gamma.svg': BETA, 'gamma--signal.svg': svg(`<path d="M5 12L10 17L19 7" ${S} data-kz-tone="accent"/><path d="M4 4H6" ${S}/>`) })
  const s = checkDelivery(signal, loadRegistry(root), 'demo', 'demo-2', { strict: true })
  assert.match(s.report.find((x) => x.file === 'gamma--signal.svg').errors.join(' '), /no accent/)
})

test('import writes canonical masters and provenance, then the repository checks clean', () => {
  const dir = delivery('lot1', { 'alpha.svg': ALPHA, 'beta.svg': BETA })
  const res = importDelivery(dir, loadRegistry(root), 'demo', 'demo-1', { source: 'demo-1.zip', deliveryVersion: '1.0.0' })
  assert.equal(res.verdict, 'LOT COMPLETE')
  assert.equal(res.written.length, 2)
  const lot2 = delivery('lot2', { 'gamma.svg': BETA, 'gamma--signal.svg': svg(`<path d="M5 12L10 17L19 7" ${S}/>`) })
  assert.equal(importDelivery(lot2, loadRegistry(root), 'demo', 'demo-2', { source: 'demo-2.zip', deliveryVersion: '1.0.0' }).verdict, 'LOT COMPLETE')
  refresh()
  const check = checkRepository(root)
  assert.deepEqual(check.errors, [])
  assert.ok(check.collections[0].lots.every((l) => l.verdict === 'LOT COMPLETE'))
  const dist = buildDistribution(loadRegistry(root))
  assert.ok(dist.has('demo/svg/alpha-flipped.svg'))
})

test('a refined drawing keeps its history in revisions', () => {
  const before = JSON.parse(readFileSync(join(root, 'collections/demo/provenance/demo-1.json'), 'utf8'))
  const dir = delivery('lot1-refined', { 'alpha.svg': ALPHA, 'beta.svg': svg(`<path d="M6 6L18 18M18 6L6 18" ${S}/>`) })
  const res = importDelivery(dir, loadRegistry(root), 'demo', 'demo-1', { source: 'demo-1-refined.zip', deliveryVersion: '1.1.0' })
  assert.deepEqual(res.replaced, ['beta.svg'])
  const prov = JSON.parse(readFileSync(join(root, 'collections/demo/provenance/demo-1.json'), 'utf8'))
  assert.equal(prov.files.find((e) => e.file === 'alpha.svg').source, 'demo-1.zip')
  assert.equal(prov.files.find((e) => e.file === 'beta.svg').source, 'demo-1-refined.zip')
  assert.equal(prov.revisions[0].files[0].master_sha256, before.files.find((e) => e.file === 'beta.svg').master_sha256)
  assert.ok(checkRepository(root).errors.length > 0, 'manifest and lock must be stale after an import')
  refresh()
  assert.deepEqual(checkRepository(root).errors, [])
})

test('tampering is detected: edited master, stray file, missing provenance, stale lock', () => {
  const masterPath = join(root, 'collections/demo/svg/beta.svg')
  const original = readFileSync(masterPath, 'utf8')
  writeFileSync(masterPath, original.replace('M6 6', 'M7 6'))
  let check = checkRepository(root)
  assert.ok(check.errors.some((e) => /fingerprint differs/.test(e)))
  assert.equal(check.collections[0].lots.find((l) => l.lot === 'demo-1').verdict, 'REFUSED')
  assert.equal(check.collections[0].lots.find((l) => l.lot === 'demo-2').verdict, 'LOT COMPLETE')
  writeFileSync(masterPath, original.replace('\n', '\r\n'))
  assert.ok(checkRepository(root).errors.some((e) => /CRLF/.test(e)))
  writeFileSync(masterPath, original)

  writeFileSync(join(root, 'collections/demo/svg/stray.svg'), BETA)
  assert.ok(checkRepository(root).errors.some((e) => /stray.svg: no drawing/.test(e)))
  rmSync(join(root, 'collections/demo/svg/stray.svg'))

  const provPath = join(root, 'collections/demo/provenance/demo-2.json')
  const prov = readFileSync(provPath, 'utf8')
  const p = JSON.parse(prov)
  p.files = p.files.filter((e) => e.file !== 'gamma.svg')
  p.count = p.files.length
  writeFileSync(provPath, json(p))
  check = checkRepository(root)
  assert.ok(check.errors.some((e) => /no entry for gamma.svg/.test(e)))
  assert.ok(check.errors.some((e) => /gamma.svg: master without provenance/.test(e)))
  writeFileSync(provPath, prov)

  const lockPath = join(root, DIST_LOCK)
  const lock = readFileSync(lockPath, 'utf8')
  writeFileSync(lockPath, lock.replace(/^[0-9a-f]{4}/, '0000'))
  assert.ok(checkRepository(root).errors.some((e) => /dist.sha256/.test(e)))
  writeFileSync(lockPath, lock)
  assert.deepEqual(checkRepository(root).errors, [])
})

test('drawings.json keys that are not plain identifiers are refused at load time', () => {
  const file = join(root, 'collections/demo/drawings.json')
  const original = readFileSync(file, 'utf8')
  for (const bad of ['../escape', 'Alpha', 'a/b']) {
    const data = JSON.parse(original)
    data.concepts[bad] = { variants: { default: 'demo-1' } }
    writeFileSync(file, json(data))
    assert.throws(() => loadRegistry(root), /invalid concept id/, bad)
  }
  const data = JSON.parse(original)
  data.concepts.alpha.variants['../x'] = 'demo-1'
  writeFileSync(file, json(data))
  assert.throws(() => loadRegistry(root), /invalid variant/)
  writeFileSync(file, original)
})

test('catalog policy: reserved ids, unknown relations and label collisions are refused', () => {
  const file = join(root, 'catalog/concepts/core.json')
  const original = readFileSync(file, 'utf8')
  const data = JSON.parse(original)
  data.concepts[2].related = ['missing-one']
  data.concepts[1].labels.en = 'alpha'
  writeFileSync(file, json(data))
  const errors = checkRepository(root).errors.join('\n')
  assert.match(errors, /related concept missing-one does not exist/)
  assert.match(errors, /label collision \(en\) "alpha"/)
  writeFileSync(file, original)
  assert.deepEqual(checkRepository(root).errors, [])
})

test('catalog is bilingual: a meaning or usage missing in one locale is refused', () => {
  const file = join(root, 'catalog/concepts/core.json')
  const original = readFileSync(file, 'utf8')
  const data = JSON.parse(original)
  delete data.concepts[0].meaning.fr
  data.concepts[1].usage.en = ' '
  data.concepts[2].meaning.de = 'Bedeutung'
  writeFileSync(file, json(data))
  const errors = checkRepository(root).errors.join('\n')
  assert.match(errors, /concept alpha: missing fr meaning/)
  assert.match(errors, /concept beta: missing en usage/)
  assert.match(errors, /concept gamma: meaning has unknown locale de/)
  writeFileSync(file, original)
  assert.deepEqual(checkRepository(root).errors, [])
})
