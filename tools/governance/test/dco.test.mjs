import assert from 'node:assert/strict'
import { test } from 'node:test'
import { dcoProblems, signOffs } from '../dco.mjs'

const commit = (message, extra = {}) => ({ sha: 'a'.repeat(40), author: 'Ada', email: 'ada@example.org', parents: 1, message, ...extra })

test('sign-off trailers are parsed', () => {
  assert.deepEqual(signOffs('feat: x\n\nSigned-off-by: Ada Lovelace <Ada@Example.org>\n'), [{ name: 'Ada Lovelace', email: 'ada@example.org' }])
  assert.deepEqual(signOffs('feat: x\n\nsigned-off-by: Ada'), [])
})

test('a commit signed off by its author passes; others are reported', () => {
  assert.deepEqual(dcoProblems([commit('feat: x\n\nSigned-off-by: Ada <ada@example.org>')]), [])
  assert.match(dcoProblems([commit('feat: x')])[0].problem, /no Signed-off-by/)
  assert.match(dcoProblems([commit('feat: x\n\nSigned-off-by: Bob <bob@example.org>')])[0].problem, /author/)
})

test('merge commits are not judged', () => {
  assert.deepEqual(dcoProblems([commit('Merge branch main', { parents: 2 })]), [])
})
