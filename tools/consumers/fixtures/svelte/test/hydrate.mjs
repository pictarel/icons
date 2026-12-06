// Hydration of the server-rendered app with a development client bundle (jsdom).
import assert from 'node:assert/strict'
import { JSDOM } from 'jsdom'
import { report } from '../shared/scenarios.mjs'
import { renderApp } from '../dist-ssr/entry-server.js'

const dom = new JSDOM('<!doctype html><html><body><div id="app"></div></body></html>')
for (const key of ['window', 'document', 'navigator', 'Node', 'Element', 'HTMLElement', 'SVGElement', 'Text', 'Comment', 'getComputedStyle', 'requestAnimationFrame', 'MutationObserver']) {
  if (dom.window[key] !== undefined) globalThis[key] = key === 'window' ? dom.window : dom.window[key]
}

const results = []
const warnings = []
const original = { warn: console.warn, error: console.error }
console.warn = (...a) => warnings.push(a.map(String).join(' '))
console.error = (...a) => warnings.push(a.map(String).join(' '))
try {
  const html = renderApp({})
  const container = document.getElementById('app')
  container.innerHTML = html
  const { hydrateApp } = await import('../dist-client/entry-client.js')
  hydrateApp(container, {})
  assert.deepEqual(warnings, [])
  const strip = (s) => s.replace(/<!--[\s\S]*?-->/g, '')
  assert.equal(strip(container.innerHTML), strip(html))
  assert.equal(container.querySelector('svg').namespaceURI, 'http://www.w3.org/2000/svg')
  results.push({ name: 'hydration without mismatch warning, DOM unchanged', ok: true })
} catch (err) {
  results.push({ name: 'hydration', ok: false, error: `${err.message}\n${warnings.join('\n')}` })
} finally {
  Object.assign(console, original)
}
report('svelte hydration', results)
