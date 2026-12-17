// The legal conditions of the publication gate fail closed.
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { legalBlockers, readLegalBlockers } from '../legal-status.mjs'

const ok = (id, validated) => ({ id, condition: `${id} confirmed`, validated })
const status = (...conditions) => ({ schema: 'pictarel.legal-status/1', conditions })

test('every condition must carry a validation date', () => {
  assert.deepEqual(legalBlockers(status(ok('a', '2027-01-15'), ok('b', '2027-01-16'))), [])
  assert.deepEqual(legalBlockers(status(ok('a', '2027-01-15'), ok('b', null))), ['legal condition not validated: b'])
  assert.deepEqual(legalBlockers(status(ok('a', undefined))), ['legal condition not validated: a'])
})

test('a malformed status is a blocker, never a pass', () => {
  for (const bad of [null, {}, { schema: 'other' }, status(), { schema: 'pictarel.legal-status/1', conditions: 'x' }]) assert.ok(legalBlockers(bad).length > 0, JSON.stringify(bad))
  for (const date of ['yes', true, '2027-13-45', '15/01/2027', '']) assert.equal(legalBlockers(status(ok('a', date))).length, 1, String(date))
  assert.equal(legalBlockers(status(ok('a', '2027-01-15'), ok('a', '2027-01-15'))).length, 1, 'duplicate id')
  assert.equal(legalBlockers(status({ id: 'Bad Id', condition: 'x', validated: '2027-01-15' })).length, 1)
  assert.equal(legalBlockers(status({ id: 'a', condition: ' ', validated: '2027-01-15' })).length, 1)
})

test('a missing or unreadable file is a blocker', () => {
  const dir = mkdtempSync(join(tmpdir(), 'pictarel-legal-'))
  try {
    assert.match(readLegalBlockers(dir)[0], /is missing/)
    mkdirSync(join(dir, 'docs/legal'), { recursive: true })
    writeFileSync(join(dir, 'docs/legal/status.json'), '{ not json')
    assert.equal(readLegalBlockers(dir).length, 1)
  } finally { rmSync(dir, { recursive: true, force: true }) }
})

test('the repository keeps the gate closed until the owners validate every condition', () => {
  const root = fileURLToPath(new URL('../../..', import.meta.url))
  const blockers = readLegalBlockers(root)
  // This test documents the current state; it changes in the pull request that records the owners' validation.
  assert.ok(blockers.length > 0)
  assert.ok(blockers.every((b) => b.startsWith('legal condition not validated: ')), blockers.join('\n'))
})
