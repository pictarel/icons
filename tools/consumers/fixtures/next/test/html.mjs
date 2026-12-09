// Checks the prerendered HTML of the Next.js build.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { master, parseSvg, report } from '../shared/scenarios.mjs'

const html = readFileSync('.next/server/app/index.html', 'utf8')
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
check('server component icon is prerendered with its accessible name and accent', () => {
  const share = svgOf('server-share')
  assert.equal(share.root.role, 'img')
  assert.equal(share.root['aria-label'], 'Share')
  assert.equal(share.paths.find((p) => p['data-kz-tone'] === 'accent').stroke, '#e11d48')
})
check('bold glyph prerendered at 2.25', () => assert.ok(svgOf('server-check').paths.every((p) => p['stroke-width'] === '2.25')))
check('deep import (mirror) matches its master', () => assert.deepEqual(svgOf('server-redo').paths, master('redo').paths))
check('client component icon is server-rendered too', () => {
  const status = svgOf('client-status')
  assert.equal(status.root['aria-label'], 'Valid')
  assert.deepEqual(status.paths, master('status-success--filled').paths)
})
report('next', results)
