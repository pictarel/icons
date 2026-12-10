// Invariants of the committed repository: the catalog, the Registre collection,
// the policy decisions and the reproducible distribution.
import assert from 'node:assert/strict'
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { buildDistribution, collectionIcons } from '../src/build.mjs'
import { checkRepository } from '../src/check.mjs'
import { normalize } from '../src/contract.mjs'
import { sha256 } from '../src/hash.mjs'
import { REPO_ROOT, loadCollection, loadRegistry } from '../src/registry.mjs'
import { verifyCollection } from '../src/verify.mjs'

const result = checkRepository(REPO_ROOT)
const { registry } = result
const registre = registry.collections.get('registre')
const { concepts, policy } = registry.catalog

test('the repository check passes with no error', () => {
  assert.deepEqual(result.errors, [])
  assert.equal(result.distribution.reproducible, true)
  assert.deepEqual(result.distribution.packages.map((p) => p.name), ['@pictarel/react', '@pictarel/svelte', '@pictarel/svg', '@pictarel/vue'])
})

test('Registre holds 1 250 masters for 1 240 concepts in 37 families', () => {
  assert.equal(concepts.size, 1240)
  assert.equal(registry.catalog.families.families.length, 37)
  assert.equal(registre.files.size, 1250)
  const variants = [...registre.files.values()].reduce((o, f) => ({ ...o, [f.variant]: (o[f.variant] ?? 0) + 1 }), {})
  assert.deepEqual(variants, { default: 1240, filled: 4, signal: 6 })
  const generated = [...registre.drawings.values()].map((d) => d.generated ?? {})
  assert.equal(generated.filter((g) => g.accent).length, 1057)
  assert.equal(generated.filter((g) => g.bold).length, 4)
  assert.deepEqual([...registre.derived.keys()].sort(), ['redo', 'refresh-sync-ccw'])
})

test('every concept is complete in English and French; French texts are kept', () => {
  for (const [id, c] of concepts) {
    for (const loc of ['en', 'fr']) {
      for (const field of ['labels', 'meaning', 'usage']) assert.ok(c[field][loc]?.trim(), `${id} ${field}.${loc}`)
      for (const field of ['keywords', 'synonyms']) assert.ok(c[field][loc]?.length, `${id} ${field}.${loc}`)
    }
    assert.notEqual(c.meaning.en, c.meaning.fr, `${id}: English meaning is a copy of the French one`)
    assert.doesNotMatch(c.meaning.en + c.usage.en + c.labels.en, /—/, `${id}: em dash`)
  }
})

test('icons.json carries bilingual meanings and the same capabilities as the framework packages', () => {
  const out = buildDistribution(registry)
  const { icons } = JSON.parse(out.get('registre/icons.json'))
  assert.equal(icons.length, 1252)
  assert.deepEqual(icons.filter((i) => i.bold).map((i) => i.name), [
    'arrow-right', 'check', 'close-x', 'plus-add',
    'status-blocked-cancelled--signal', 'status-error--signal', 'status-info--signal',
    'status-live-pulse--signal', 'status-pending-review--signal', 'status-success--signal',
  ].sort())
  for (const i of icons) for (const loc of ['en', 'fr']) assert.ok(i.meaning[loc] && i.usage[loc], i.name)
  assert.deepEqual(icons.filter((i) => i.derived).map((i) => [i.name, i.derived.from]), [['redo', 'undo'], ['refresh-sync-ccw', 'refresh-sync']])
})

test('every lot is registered and strictly complete: lots 1-3 and OS-01 to OS-44', () => {
  const lots = result.collections.find((c) => c.id === 'registre').lots
  assert.equal(lots.length, 47)
  for (let i = 1; i <= 44; i++) assert.ok(registre.lots.has(`os-${String(i).padStart(2, '0')}`))
  for (const l of lots) assert.equal(l.verdict, 'LOT COMPLETE', l.lot)
  assert.equal(lots.reduce((n, l) => n + l.expected, 0), 1250)
})

test('share and cloud-connected are reactivated for generic use, archived product concepts stay reserved', () => {
  for (const id of ['share', 'cloud-connected']) {
    assert.ok(concepts.has(id))
    assert.ok(registre.files.has(`${id}.svg`))
    assert.ok(policy.reactivations.some((r) => r.id === id && /does not reactivate/.test(r.scope)))
    assert.ok(!policy.reserved.some((r) => r.id === id))
  }
  assert.equal(policy.reserved.length, 14)
  for (const r of policy.reserved) {
    assert.ok(!concepts.has(r.id), r.id)
    assert.ok(![...registre.files.keys()].some((f) => f.startsWith(`${r.id}.`) || f.startsWith(`${r.id}--`)), r.id)
  }
})

test('historical close pairs keep distinct concepts and distinct drawings', () => {
  for (const [a, b] of [['book-docs', 'book-open'], ['shipment', 'truck']]) {
    assert.ok(concepts.has(a) && concepts.has(b))
    assert.ok(policy.close_pairs.some((p) => p.ids.includes(a) && p.ids.includes(b)))
    const da = readFileSync(join(registre.svgDir, `${a}.svg`), 'utf8')
    const db = readFileSync(join(registre.svgDir, `${b}.svg`), 'utf8')
    assert.notEqual(da, db)
    assert.notEqual(concepts.get(a).labels.en, concepts.get(b).labels.en)
  }
})

test('identifiers are unique across concepts, masters and generated variants', () => {
  const names = [...registre.files.keys()].map((f) => f.slice(0, -4))
  assert.equal(new Set(names).size, names.length)
  for (const id of registre.derived.keys()) assert.ok(!concepts.has(id) && !names.includes(id))
})

test('the distribution is deterministic and every output SVG passes the contract again', () => {
  const a = buildDistribution(registry)
  const b = buildDistribution(registry)
  assert.deepEqual([...a.keys()], [...b.keys()])
  for (const [k, v] of a) assert.equal(v, b.get(k), k)
  let svgs = 0
  for (const [path, content] of a) {
    if (!/^registre\/svg\/.+\.svg$/.test(path)) continue
    normalize(content, path, registre.contract)
    svgs++
  }
  assert.equal(svgs, 1252)
  const sprite = a.get('registre/sprite.svg')
  assert.equal((sprite.match(/<symbol /g) || []).length, 1252)
  assert.ok(!/<script|\son[a-z]+=|href|style|url\(/i.test(sprite))
  const icons = JSON.parse(a.get('registre/icons.json'))
  assert.equal(icons.count, 1252)
})

test('optical-area warnings are exactly the 41 exceptions accepted for the drawings reviewed', () => {
  const review = JSON.parse(readFileSync(join(registre.dir, 'reviews', 'optical-area.json'), 'utf8'))
  const warned = result.warnings
    .filter((w) => w.includes('exceeds the optical area'))
    .map((w) => /svg\/([^:]+):/.exec(w)[1])
    .sort()
  assert.equal(review.count, review.items.length)
  assert.deepEqual(warned, review.items.map((i) => i.file))
  assert.equal(warned.length, 41)
  for (const item of review.items) {
    assert.equal(item.status, 'accepted-optical-exception')
    assert.equal(item.sha256, sha256(readFileSync(join(registre.svgDir, item.file))))
  }
  // Resolved by redrawing: no longer warned, and the master is the approved drawing.
  assert.deepEqual(review.resolved.map((r) => r.file), ['binary-heap.svg', 'ring-topology.svg', 'trie.svg'])
  for (const r of review.resolved) {
    assert.ok(!warned.includes(r.file))
    assert.equal(r.master_sha256, sha256(readFileSync(join(registre.svgDir, r.file))))
  }
})

test('optical review: a new warning, a changed accepted drawing or a stale entry fails the check', () => {
  const dir = mkdtempSync(join(tmpdir(), 'pictarel-optical-'))
  try {
    cpSync(registre.dir, dir, { recursive: true })
    const reviewFile = join(dir, 'reviews', 'optical-area.json')
    const original = JSON.parse(readFileSync(reviewFile, 'utf8'))
    const run = (review) => {
      writeFileSync(reviewFile, `${JSON.stringify(review, null, 2)}\n`)
      return verifyCollection(loadCollection(dir), registry.catalog).errors.filter((e) => e.includes('optical'))
    }
    assert.deepEqual(run(original), [])
    // A warned master that nobody reviewed is a regression.
    const untracked = { ...original, count: 40, items: original.items.slice(1) }
    assert.match(run(untracked).join('\n'), /adhesive-bandage\.svg: exceeds the optical area and is not a known case/)
    // An accepted exception is bound to the drawing reviewed.
    const changed = { ...original, items: original.items.map((i, n) => (n ? i : { ...i, sha256: '0'.repeat(64) })) }
    assert.match(run(changed).join('\n'), /changed since its exception was accepted/)
    // A case resolved by redrawing cannot stay listed.
    const stale = { ...original, count: 42, items: [...original.items, { file: 'trie.svg', status: 'pending-art-review' }] }
    assert.match(run(stale).join('\n'), /trie\.svg no longer exceeds the optical area/)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('icons.json separates semantic neighbours from look-alikes', () => {
  const icons = new Map(JSON.parse(buildDistribution(registry).get('registre/icons.json')).icons.map((i) => [i.name, i]))
  for (const [name, icon] of icons) {
    assert.ok(Array.isArray(icon.lookalikes), name)
    assert.ok(icon.related.length > 0, `${name} keeps at least one semantic neighbour`)
    const concept = concepts.get(icon.concept)
    const visualOnly = (id) => (concept.relationships ?? []).some((r) => r.type === 'visual-neighbour' && r.target === id) &&
      !(concept.relationships ?? []).some((r) => r.type === 'compare' && r.target === id)
    if (!icon.derived) for (const id of icon.related) assert.ok(!visualOnly(id), `${name}: ${id} only looks alike`)
  }
  // Cases from the art review: a software test tube is not a laboratory neighbour of a blood drop.
  assert.deepEqual(icons.get('blood-drop').related, ['specimen-slide'])
  assert.deepEqual(icons.get('blood-drop').lookalikes, ['test-tube'])
  assert.deepEqual(icons.get('shipment').related, ['truck'])
  assert.ok(icons.get('audio-crossfade').related.includes('cross-dissolve'))
  assert.notEqual(icons.get('audio-crossfade').labels.en, icons.get('cross-dissolve').labels.en)
})

test('generated mirrors are exact mirrors of their source', () => {
  const icons = collectionIcons(registre)
  const redo = icons.get('redo')
  assert.equal(redo.derived.from, 'undo')
  assert.equal(redo.nodes.length, icons.get('undo').nodes.length)
  assert.notEqual(redo.nodes[0].d, icons.get('undo').nodes[0].d)
})

test('generated mirrors carry bilingual labels of their own, never their source wording', () => {
  const meta = JSON.parse(buildDistribution(loadRegistry(REPO_ROOT)).get('registre/icons.json'))
  const byName = new Map(meta.icons.map((i) => [i.name, i]))
  for (const [mirror, source] of [['redo', 'undo'], ['refresh-sync-ccw', 'refresh-sync']]) {
    const m = byName.get(mirror), s = byName.get(source)
    assert.deepEqual(m.derived, { kind: 'mirror', from: source }, `${mirror} stays a generated mirror`)
    for (const lang of ['en', 'fr']) {
      assert.ok(m.labels[lang] && m.meaning[lang] && m.usage[lang], `${mirror}: complete in ${lang}`)
      assert.notEqual(m.labels[lang], s.labels[lang], `${mirror}: label differs from ${source} in ${lang}`)
    }
    assert.deepEqual(m.related, [source])
  }
  assert.equal(byName.get('redo').labels.en, 'Redo')
})
