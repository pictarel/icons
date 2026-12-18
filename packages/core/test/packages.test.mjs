// Publication policy of the distribution packages.
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { verifyPackages } from '../src/packages.mjs'

const good = (pkg, extra = {}) => ({
  name: `@pictarel/${pkg}`,
  version: '0.1.0',
  private: true,
  type: 'module',
  license: 'UNLICENSED',
  sideEffects: false,
  files: ['dist'],
  exports: { '.': { types: './dist/index.d.ts', default: './dist/index.js' }, './registre/*': './dist/registre/*.js', './package.json': './package.json' },
  peerDependencies: { react: '^19.0.0' },
  repository: { type: 'git', url: 'git+https://github.com/pictarel/icons.git', directory: `packages/${pkg}` },
  ...extra,
})
const outputs = new Map([['index.js', ''], ['index.d.ts', ''], ['registre/check.js', '']])

function verify(meta) {
  const root = mkdtempSync(join(tmpdir(), 'pictarel-pkg-'))
  mkdirSync(join(root, 'packages', 'react'), { recursive: true })
  writeFileSync(join(root, 'packages', 'react', 'package.json'), JSON.stringify(meta))
  return verifyPackages(root, new Map([['react', outputs]]))
}

test('a conforming package passes', () => assert.deepEqual(verify(good('react')), []))

test('homepage points at the repository, never at the portal host', () => {
  assert.deepEqual(verify(good('react', { homepage: 'https://github.com/pictarel/icons/tree/main/packages/react#readme' })), [])
  for (const homepage of ['https://pictarel.github.io/icons/', 'https://pictarel.kadryza.com/', 'https://github.com/pictarel/icons/tree/main/packages/vue#readme']) {
    assert.match(verify(good('react', { homepage })).join('\n'), /homepage must be/, homepage)
  }
})

test('release metadata: semantic version, repository directory for provenance, no scripts', () => {
  assert.deepEqual(verify(good('react', { version: '0.1.0-rc.1' })), [])
  assert.match(verify(good('react', { version: 'next' })).join('\n'), /semantic version/)
  assert.match(verify(good('react', { repository: undefined })).join('\n'), /repository must give/)
  assert.match(verify(good('react', { repository: { type: 'git', url: 'git+https://github.com/pictarel/icons.git', directory: 'packages/vue' } })).join('\n'), /directory packages\/react/)
  assert.match(verify(good('react', { scripts: { test: 'x' } })).join('\n'), /scripts are not allowed/)
})

test('runtime dependencies, install scripts and a public publish config are refused', () => {
  assert.match(verify(good('react', { dependencies: { clsx: '1' } })).join(), /dependencies is not allowed/)
  assert.match(verify(good('react', { scripts: { postinstall: 'node x' } })).join(), /lifecycle scripts/)
  assert.match(verify(good('react', { publishConfig: { access: 'public' } })).join(), /publishConfig/)
  assert.match(verify(good('react', { private: false })).join(), /licensed MIT/)
  assert.match(verify(good('react', { license: 'MIT' })).join(), /UNLICENSED/)
})

test('peers are exactly the framework, exports must resolve to generated files', () => {
  assert.match(verify(good('react', { peerDependencies: { react: '*', 'react-dom': '*' } })).join(), /peerDependencies must be exactly \[react\]/)
  assert.match(verify(good('react', { exports: { '.': './dist/missing.js' } })).join(), /resolves to no generated file/)
  assert.match(verify(good('react', { sideEffects: true })).join(), /sideEffects/)
  assert.match(verify(good('react', { files: ['dist', 'src'] })).join(), /files must be/)
})

test('packages must share one version', () => {
  const root = mkdtempSync(join(tmpdir(), 'pictarel-pkg-'))
  for (const [pkg, version] of [['react', '0.1.0'], ['svg', '0.2.0']]) {
    mkdirSync(join(root, 'packages', pkg), { recursive: true })
    writeFileSync(join(root, 'packages', pkg, 'package.json'), JSON.stringify(good(pkg, { version, peerDependencies: pkg === 'svg' ? undefined : { react: '^19' } })))
  }
  assert.match(verifyPackages(root, new Map([['react', outputs], ['svg', outputs]])).join(), /share one version/)
})

test('after the license decision: public, MIT and the repository LICENSE in every package, never a mix', () => {
  const MIT = 'MIT License\n\nCopyright (c) 2026 Holder\n'
  const tree = (pkgs, { top = MIT, own = MIT } = {}) => {
    const root = mkdtempSync(join(tmpdir(), 'pictarel-pkg-'))
    if (top !== null) writeFileSync(join(root, 'LICENSE'), top)
    for (const [pkg, meta] of pkgs) {
      mkdirSync(join(root, 'packages', pkg), { recursive: true })
      writeFileSync(join(root, 'packages', pkg, 'package.json'), JSON.stringify(meta))
      if (own !== null && meta.private !== true) writeFileSync(join(root, 'packages', pkg, 'LICENSE'), own)
    }
    return verifyPackages(root, new Map(pkgs.map(([pkg]) => [pkg, outputs])))
  }
  const pub = (pkg, extra = {}) => good(pkg, { private: undefined, license: 'MIT', peerDependencies: pkg === 'svg' ? undefined : { react: '^19.0.0' }, ...extra })
  assert.deepEqual(tree([['react', pub('react')], ['svg', pub('svg')]]), [])
  assert.match(tree([['react', pub('react')]], { own: null }).join(), /ships the license/)
  assert.match(tree([['react', pub('react')]], { own: 'MIT License\n\nCopyright (c) 2026 Someone else\n' }).join(), /identical to the repository LICENSE/)
  assert.match(tree([['react', pub('react', { license: 'ISC' })]]).join(), /licensed MIT/)
  assert.deepEqual(tree([['react', pub('react', { publishConfig: { access: 'public' } })]]), [])
  assert.match(tree([['react', pub('react')], ['svg', good('svg', { peerDependencies: undefined })]]).join(), /released together/)
})
