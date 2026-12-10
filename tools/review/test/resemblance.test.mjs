import assert from 'node:assert/strict'
import { test } from 'node:test'
import { SIZE, dice, dilate } from '../resemblance.mjs'

const blank = () => new Uint32Array(SIZE)
const square = (x0, y0, n) => {
  const b = blank()
  for (let y = y0; y < y0 + n; y++) for (let x = x0; x < x0 + n; x++) b[y] = (b[y] | (1 << x)) >>> 0
  return b
}

test('dice: identical shapes score 1, disjoint shapes 0, empty 0', () => {
  assert.equal(dice(square(4, 4, 8), square(4, 4, 8)), 1)
  assert.equal(dice(square(0, 0, 4), square(20, 20, 4)), 0)
  assert.equal(dice(blank(), square(0, 0, 4)), 0)
})

test('dice tolerates a one-pixel shift, not more', () => {
  assert.equal(dice(square(4, 4, 8), square(5, 5, 8)), 1)
  assert.ok(dice(square(4, 4, 8), square(7, 7, 8)) < 0.7)
})

test('dilation thickens by one pixel and stays within the canvas', () => {
  const d = dilate(square(0, 0, 1))
  assert.equal(d[0], 0b11)
  assert.equal(d[1], 0b11)
  assert.equal(d[2], 0)
  const edge = dilate(square(SIZE - 1, SIZE - 1, 1))
  assert.equal(edge[SIZE - 1] >>> 0, (0b11 << (SIZE - 2)) >>> 0)
})

test('classification: convention, near, marked, close and distinct', async () => {
  const { classify } = await import('../resemblance-report.mjs')
  const refs = ['a', 'b', 'c', 'd'].map((id) => ({ id, pkg: id, version: '1', license: 'MIT', icons: 1, unrendered: 0 }))
  const m = (...s) => Object.fromEntries(s.map((score, i) => [refs[i].id, { name: `x${i}.svg`, score }]))
  const raw = { method: {}, references: refs, registre_sha256: '0', icons: [
    { name: 'plus', best: m(0.99, 0.96, 0.94, 0.5) },
    { name: 'twin', best: m(0.98, 0.9, 0.5, 0.4) },
    { name: 'lead', best: m(0.95, 0.89, 0.5, 0.4) },
    { name: 'pair', best: m(0.95, 0.93, 0.5, 0.4) },
    { name: 'own', best: m(0.85, 0.8, 0.4, 0.3) },
    { name: 'broken', error: 'not rendered' },
  ] }
  const s = classify(raw)
  const cat = Object.fromEntries(s.review.map((r) => [r.name, r.category]))
  assert.deepEqual(cat, { twin: 'near', lead: 'marked' })
  assert.deepEqual(s.conventions, ['plus'])
  assert.deepEqual(s.counts, { convention: 1, near: 1, marked: 1, close: 1, distinct: 1 })
  assert.deepEqual(s.unrendered, ['broken'])
})
