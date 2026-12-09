// Hydration of the server-rendered app with a development client bundle (jsdom).
import assert from 'node:assert/strict'
import { installDom } from '../shared/dom.mjs'
import { report } from '../shared/scenarios.mjs'
import { renderApp } from '../dist-ssr/entry-server.js'

await installDom('<div id="app"></div>')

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
