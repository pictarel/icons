// SSR of every icon with react-dom/server, from the installed packed package.
import assert from 'node:assert/strict'
import { createElement } from 'react'
import { renderToString } from 'react-dom/server'
import * as Icons from '@pictarel/react'
import * as Registre from '@pictarel/react/registre'
import DeepCheck from '@pictarel/react/registre/check'
import { report, runScenarios } from '../shared/scenarios.mjs'

const toReact = ({ class: className, ...props }) => (className ? { ...props, className } : props)
const results = await runScenarios((component, props) => {
  const Icon = Icons[component]
  assert.ok(Icon, `${component} is not exported`)
  return renderToString(createElement(Icon, toReact(props)))
})

const check = (name, fn) => {
  try {
    fn()
    results.push({ name, ok: true })
  } catch (err) {
    results.push({ name, ok: false, error: err.message })
  }
}
check('root, collection barrel and deep import resolve to the same component', () => {
  assert.equal(Icons.CheckIcon, DeepCheck)
  assert.equal(Registre.CheckIcon, DeepCheck)
  assert.equal(Object.keys(Icons).length, 1252)
})
check('displayName matches the export name', () => assert.equal(Icons.ShareIcon.displayName, 'ShareIcon'))
check('children are rendered after the layers', () => {
  assert.match(renderToString(createElement(Icons.ShareIcon, null, createElement('title', null, 'Share'))), /<\/path><title>Share<\/title><\/svg>$|\/><title>Share<\/title><\/svg>$/)
})

report(`react ${(await import('react')).version}`, results)
