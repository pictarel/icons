// SSR of every icon with svelte/server (bundle built by vite --ssr from the installed package).
import assert from 'node:assert/strict'
import { VERSION } from 'svelte/compiler'
import { icons, renderIcon, sameModule } from '../dist-ssr/entry-server.js'
import { report, runScenarios } from '../shared/scenarios.mjs'

const results = await runScenarios((component, props) => {
  assert.ok(icons[component], `${component} is not exported`)
  return renderIcon(component, props)
})
try {
  assert.equal(sameModule, true)
  assert.equal(Object.keys(icons).length, 1252)
  results.push({ name: 'root, collection barrel and deep import resolve to the same component', ok: true })
} catch (err) {
  results.push({ name: 'root, collection barrel and deep import resolve to the same component', ok: false, error: err.message })
}
report(`svelte ${VERSION}`, results)
