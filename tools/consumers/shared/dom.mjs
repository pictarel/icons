// Installs a jsdom window as the global DOM for hydration tests. Node.js 21+
// defines a read-only global navigator, so globals are defined, not assigned.
import { createRequire } from 'node:module'
import { join } from 'node:path'

const require = createRequire(join(process.cwd(), 'package.json'))

export async function installDom(body) {
  const { JSDOM } = await import(require.resolve('jsdom'))
  const dom = new JSDOM(`<!doctype html><html><body>${body}</body></html>`, { pretendToBeVisual: true })
  const keys = ['window', 'document', 'navigator', 'Node', 'Element', 'HTMLElement', 'SVGElement', 'Text', 'Comment', 'DocumentFragment', 'MutationObserver', 'getComputedStyle', 'requestAnimationFrame', 'cancelAnimationFrame', 'Event', 'CustomEvent', 'customElements', 'HTMLTemplateElement', 'HTMLSlotElement', 'ShadowRoot', 'location']
  for (const key of keys) {
    const value = key === 'window' ? dom.window : dom.window[key]
    if (value !== undefined) Object.defineProperty(globalThis, key, { value, configurable: true, writable: true })
  }
  return dom
}
