// Hydration of server-rendered icons in a DOM (jsdom), then a reactive update.
import assert from 'node:assert/strict'
import { JSDOM } from 'jsdom'
import { report } from '../shared/scenarios.mjs'

const dom = new JSDOM('<!doctype html><html><body><div id="app"></div></body></html>')
Object.assign(globalThis, { window: dom.window, document: dom.window.document, navigator: dom.window.navigator, SVGElement: dom.window.SVGElement, Element: dom.window.Element, Node: dom.window.Node })

const { createSSRApp, h, ref, nextTick } = await import('vue')
const { renderToString } = await import('vue/server-renderer')
const { ShareIcon, CheckIcon, StatusSuccessFilledIcon, RedoIcon } = await import('@pictarel/vue')

const accent = ref(undefined)
const App = { render: () => h('div', [
  h(ShareIcon, { title: 'Share', accent: accent.value, class: 'a' }),
  h(CheckIcon, { bold: true, size: 20 }),
  h(StatusSuccessFilledIcon, { color: '#15803d' }),
  h(RedoIcon, { 'aria-label': 'Redo' }),
]) }

const results = []
const warnings = []
const original = { warn: console.warn, error: console.error }
console.warn = (...a) => warnings.push(a.map(String).join(' '))
console.error = (...a) => warnings.push(a.map(String).join(' '))
try {
  const html = await renderToString(createSSRApp(App))
  const container = document.getElementById('app')
  container.innerHTML = html
  createSSRApp(App).mount(container)
  assert.deepEqual(warnings, [])
  assert.equal(container.innerHTML, html)
  results.push({ name: 'hydration without mismatch warning, DOM unchanged', ok: true })

  accent.value = '#e11d48'
  await nextTick()
  assert.equal(container.querySelector('path[data-kz-tone="accent"]').getAttribute('stroke'), '#e11d48')
  assert.equal(container.querySelector('svg').namespaceURI, 'http://www.w3.org/2000/svg')
  results.push({ name: 'reactive update after hydration (accent)', ok: true })
} catch (err) {
  results.push({ name: 'hydration', ok: false, error: `${err.message}\n${warnings.join('\n')}` })
} finally {
  Object.assign(console, original)
}
report('vue hydration', results)
