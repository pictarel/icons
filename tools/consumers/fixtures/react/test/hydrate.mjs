// Hydration of server-rendered icons in a DOM (jsdom), then client updates and ref.
import assert from 'node:assert/strict'
import { JSDOM } from 'jsdom'
import { report } from '../shared/scenarios.mjs'

const dom = new JSDOM('<!doctype html><html><body><div id="root"></div></body></html>')
Object.assign(globalThis, { window: dom.window, document: dom.window.document, navigator: dom.window.navigator, HTMLElement: dom.window.HTMLElement, SVGElement: dom.window.SVGElement, Node: dom.window.Node })
globalThis.IS_REACT_ACT_ENVIRONMENT = true

const { createElement, act, createRef, useState } = await import('react')
const { renderToString } = await import('react-dom/server')
const { hydrateRoot, createRoot } = await import('react-dom/client')
const { ShareIcon, CheckIcon, StatusSuccessFilledIcon, RedoIcon } = await import('@pictarel/react')

const results = []
const errors = []
const originalError = console.error
console.error = (...args) => errors.push(args.map(String).join(' '))

let setAccent
function App() {
  const [accent, set] = useState(undefined)
  setAccent = set
  return createElement('div', null,
    createElement(ShareIcon, { title: 'Share', accent, className: 'a' }),
    createElement(CheckIcon, { bold: true, size: 20 }),
    createElement(StatusSuccessFilledIcon, { color: '#15803d' }),
    createElement(RedoIcon, { 'aria-label': 'Redo' }))
}

try {
  const container = document.getElementById('root')
  const html = renderToString(createElement(App))
  container.innerHTML = html
  const recoverable = []
  await act(async () => {
    hydrateRoot(container, createElement(App), { onRecoverableError: (e) => recoverable.push(String(e)) })
  })
  assert.deepEqual(recoverable, [])
  assert.deepEqual(errors, [])
  assert.equal(container.innerHTML, html)
  results.push({ name: 'hydration without mismatch, DOM unchanged', ok: true })

  await act(async () => setAccent('#e11d48'))
  const accentPath = container.querySelector('svg path[data-kz-tone="accent"]')
  assert.equal(accentPath.getAttribute('stroke'), '#e11d48')
  results.push({ name: 'client update after hydration (accent)', ok: true })

  const ref = createRef()
  const other = document.createElement('div')
  await act(async () => createRoot(other).render(createElement(CheckIcon, { ref })))
  assert.equal(ref.current?.tagName.toLowerCase(), 'svg')
  assert.equal(ref.current.namespaceURI, 'http://www.w3.org/2000/svg')
  results.push({ name: 'ref reaches the SVG element (SVG namespace)', ok: true })
} catch (err) {
  results.push({ name: 'hydration', ok: false, error: `${err.message}\n${errors.join('\n')}` })
} finally {
  console.error = originalError
}
report('react hydration', results)
