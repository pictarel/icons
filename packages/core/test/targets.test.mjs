// Framework targets: every package is generated from the same nodes, names are
// stable, flags follow the collection rules and the shared runtime functions
// behave as documented. Rendering in real frameworks is covered by the consumer
// suite (tools/consumers), which installs the packed packages.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { buildPackages, collectionIcons } from '../src/build.mjs'
import { loadRegistry, REPO_ROOT } from '../src/registry.mjs'
import { a11yAttributes, componentName, encodeNodes, ICON_ACCENT, ICON_BOLD, layerAttributes, renderContract } from '../src/targets/shared.mjs'

const registry = loadRegistry(REPO_ROOT)
const registre = registry.collections.get('registre')
const icons = collectionIcons(registre)
const built = buildPackages(registry)
const contract = renderContract(registre)

test('component names', () => {
  assert.equal(componentName('arrow-right'), 'ArrowRightIcon')
  assert.equal(componentName('status-success--filled'), 'StatusSuccessFilledIcon')
  assert.equal(componentName('refresh-sync-ccw'), 'RefreshSyncCcwIcon')
})

test('render contract of Registre', () => {
  assert.deepEqual(contract, { grid: 24, width: 1.75, bold: 2.25, cap: 'square', join: 'round', tone: 'data-kz-tone' })
})

test('layer attributes reproduce the master paint, accent and weight', () => {
  const stroke = layerAttributes(['M0 0L1 1', 0], contract, false, undefined)
  assert.deepEqual(stroke, { d: 'M0 0L1 1', stroke: 'currentColor', 'stroke-width': 1.75, 'stroke-linecap': 'square', 'stroke-linejoin': 'round' })
  assert.equal(layerAttributes(['M0 0', 0], contract, true, undefined)['stroke-width'], 2.25)
  assert.deepEqual(layerAttributes(['M0 0Z', 1 | 4], contract, false, 'red'), { d: 'M0 0Z', fill: 'currentColor', 'fill-rule': 'evenodd' })
  const accent = layerAttributes(['M0 0', 2], contract, false, '#e11d48')
  assert.equal(accent.stroke, '#e11d48')
  assert.equal(accent['data-kz-tone'], 'accent')
  assert.equal(layerAttributes(['M0 0', 2], contract, false, undefined).stroke, 'currentColor')
})

test('accessibility: decorative by default, labelled with title or aria-label', () => {
  assert.deepEqual(a11yAttributes(undefined, {}), { 'aria-hidden': 'true' })
  assert.deepEqual(a11yAttributes('', {}), { 'aria-hidden': 'true' })
  assert.deepEqual(a11yAttributes('Share', {}), { role: 'img', 'aria-label': 'Share' })
  assert.deepEqual(a11yAttributes(undefined, { 'aria-label': 'Close' }), { role: 'img', 'aria-label': 'Close' })
  assert.deepEqual(a11yAttributes(undefined, { 'aria-labelledby': 'x' }), { role: 'img' })
})

test('every package has one module per icon, for all 1 252 icons', () => {
  assert.equal(icons.size, 1252)
  for (const [pkg, ext] of [['react', '.js'], ['vue', '.js'], ['svelte', '.svelte']]) {
    const files = built.get(pkg)
    for (const name of icons.keys()) {
      assert.ok(files.has(`registre/${name}${ext}`), `${pkg} ${name}`)
      assert.ok(files.has(`registre/${name}${ext === '.svelte' ? '.svelte.d.ts' : '.d.ts'}`), `${pkg} ${name} types`)
    }
    const barrel = files.get('registre/index.js').split('\n').filter((l) => l.startsWith('export'))
    assert.equal(barrel.length, 1252, pkg)
    assert.match(files.get('index.js'), /export \* from '.\/registre\/index.js'/)
  }
})

test('generated geometry equals the canonical nodes, byte for byte', () => {
  const literal = (pkg, name) => {
    const src = built.get(pkg).get(`registre/${name}${pkg === 'svelte' ? '.svelte' : '.js'}`)
    return JSON.parse(/(\[\n[\s\S]*?\n\s*\])/.exec(src)[1].replace(/,(\n\s*\])$/, '$1'))
  }
  const nodes = JSON.parse(built.get('svg').get('registre/nodes.json')).icons
  for (const [name, icon] of icons) {
    const expected = encodeNodes(icon.nodes)
    assert.deepEqual(encodeNodes(nodes[name]), expected, name)
    for (const pkg of ['react', 'vue', 'svelte']) assert.deepEqual(literal(pkg, name), expected, `${pkg} ${name}`)
  }
})

test('flags: bold where the collection allows it, accent where the master has accent layers', () => {
  const flagsOf = (name) => Number(/, (\d+)\)\n$/.exec(built.get('react').get(`registre/${name}.js`))[1])
  for (const name of ['arrow-right', 'check', 'close-x', 'plus-add']) assert.ok(flagsOf(name) & ICON_BOLD, name)
  for (const name of icons.keys()) if (name.endsWith('--signal')) assert.ok(flagsOf(name) & ICON_BOLD, name)
  assert.equal(flagsOf('redo') & ICON_BOLD, 0)
  assert.ok(flagsOf('share') & ICON_ACCENT)
  let bold = 0
  let accent = 0
  for (const [name, icon] of icons) {
    const f = flagsOf(name)
    assert.equal(Boolean(f & ICON_ACCENT), icon.nodes.some((l) => l.tone === 'accent'), name)
    if (f & ICON_BOLD) bold++
    if (f & ICON_ACCENT) accent++
  }
  assert.equal(bold, 10)
  assert.ok(accent >= 1057)
})

test('bold props are typed only on glyphs that allow the heavier weight', () => {
  const react = built.get('react')
  assert.match(react.get('registre/check.d.ts'), /PictarelIcon<PictarelBoldIconProps>/)
  assert.match(react.get('registre/share.d.ts'), /PictarelIcon<PictarelIconProps>/)
})

test('modules are pure and free of anything but the icon data and the runtime import', () => {
  for (const pkg of ['react', 'vue']) {
    for (const [path, src] of built.get(pkg)) {
      if (!/^registre\/[a-z0-9-]+\.js$/.test(path) || path.endsWith('index.js')) continue
      assert.match(src, /^\/\/ Generated by @pictarel\/core[^\n]*\nimport \{ createIcon \} from '\.\.\/runtime\.js'\n\nexport default \/\* @__PURE__ \*\/ createIcon\(/, path)
      assert.ok(!/<script|javascript:|on[a-z]+=|url\(/i.test(src), path)
    }
  }
})
