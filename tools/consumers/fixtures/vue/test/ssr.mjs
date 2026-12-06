// SSR of every icon with vue/server-renderer, from the installed packed package.
import assert from 'node:assert/strict'
import { createSSRApp, h, version } from 'vue'
import { renderToString } from 'vue/server-renderer'
import * as Icons from '@pictarel/vue'
import * as Registre from '@pictarel/vue/registre'
import DeepCheck from '@pictarel/vue/registre/check'
import { report, runScenarios } from '../shared/scenarios.mjs'

const results = await runScenarios((component, props) => {
  const Icon = Icons[component]
  assert.ok(Icon, `${component} is not exported`)
  return renderToString(createSSRApp({ render: () => h(Icon, props) }))
})

const check = async (name, fn) => {
  try {
    await fn()
    results.push({ name, ok: true })
  } catch (err) {
    results.push({ name, ok: false, error: err.message })
  }
}
await check('root, collection barrel and deep import resolve to the same component', () => {
  assert.equal(Icons.CheckIcon, DeepCheck)
  assert.equal(Registre.CheckIcon, DeepCheck)
  assert.equal(Object.keys(Icons).length, 1252)
})
await check('component name matches the export name', () => assert.equal(Icons.ShareIcon.name, 'ShareIcon'))
await check('default slot is rendered after the layers', async () => {
  const html = await renderToString(createSSRApp({ render: () => h(Icons.ShareIcon, null, { default: () => h('title', 'Share') }) }))
  assert.match(html, /<title>Share<\/title><\/svg>$/)
})

report(`vue ${version}`, results)
