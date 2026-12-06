// Checks the page prerendered by SvelteKit with adapter-static.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { master, parseSvg, report } from '../shared/scenarios.mjs'

const html = readFileSync('build/index.html', 'utf8')
const svgOf = (id) => {
  const at = html.indexOf(`id="${id}"`)
  assert.ok(at > 0, `${id} missing from the prerendered page`)
  return parseSvg(html.slice(html.lastIndexOf('<svg', at)))
}
const results = []
const check = (name, fn) => {
  try {
    fn()
    results.push({ name, ok: true })
  } catch (err) {
    results.push({ name, ok: false, error: err.message })
  }
}
check('icon with accessible name and accent is prerendered', () => {
  const share = svgOf('share')
  assert.equal(share.root.role, 'img')
  assert.equal(share.root['aria-label'], 'Share')
  assert.equal(share.paths.find((p) => p['data-kz-tone'] === 'accent').stroke, '#e11d48')
})
check('bold glyph at 2.25', () => assert.ok(svgOf('check').paths.every((p) => p['stroke-width'] === '2.25')))
check('deep imports (mirror, filled variant) match their masters', () => {
  assert.deepEqual(svgOf('redo').paths, master('redo').paths)
  assert.match(svgOf('redo').root.class, /flip/)
  assert.deepEqual(svgOf('status').paths, master('status-success--filled').paths)
})
report('sveltekit', results)
