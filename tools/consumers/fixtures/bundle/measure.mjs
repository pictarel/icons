// Tree-shaking proof and size measurements. Each case bundles a tiny entry that
// imports icons from an installed packed package, with the framework itself kept
// external so only Pictarel code is measured. Inclusion is counted from the
// output: an icon is "included" when all its layer geometries appear in it.
import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join, resolve } from 'node:path'
import { gzipSync } from 'node:zlib'
import * as esbuild from 'esbuild'
import { rollup } from 'rollup'
import nodeResolve from '@rollup/plugin-node-resolve'
import rollupSvelte from 'rollup-plugin-svelte'
import { svelte as viteSvelte } from '@sveltejs/vite-plugin-svelte'
import { build as viteBuild } from 'vite'
import webpack from 'webpack'

const require = createRequire(import.meta.url)
const nodes = JSON.parse(readFileSync(require.resolve('@pictarel/svg/registre/nodes.json'), 'utf8')).icons
const componentName = (name) => `${name.split(/-+/).map((s) => s[0].toUpperCase() + s.slice(1)).join('')}Icon`
const names = Object.keys(nodes)
const TEN = ['check', ...names.filter((n) => n !== 'check' && n !== 'share').slice(0, 9)]
const EXTERNAL = /^(react|react-dom|vue|svelte)(\/|$)/
const work = resolve('work')
rmSync(work, { recursive: true, force: true })
mkdirSync(work, { recursive: true })

function entry(pkg, kind) {
  const ext = pkg === 'svelte' ? '.svelte' : ''
  switch (kind) {
    case 'one (root barrel)': return `import { CheckIcon } from '@pictarel/${pkg}'\nexport default CheckIcon\n`
    case 'one (deep import)': return `import CheckIcon from '@pictarel/${pkg}/registre/check'\nexport default CheckIcon\n`
    case 'ten (root barrel)': return `import { ${TEN.map(componentName).join(', ')} } from '@pictarel/${pkg}'\nexport default [${TEN.map(componentName).join(', ')}]\n`
    case 'all (namespace)': return `import * as icons from '@pictarel/${pkg}'\nexport default icons\n`
    default: throw new Error(kind + ext)
  }
}

const included = (code) => names.filter((n) => nodes[n].every((l) => code.includes(l.d)))

const bundlers = {
  async vite(file, pkg) {
    const out = await viteBuild({
      configFile: false,
      logLevel: 'silent',
      root: work,
      plugins: pkg === 'svelte' ? [viteSvelte({ compilerOptions: { dev: false } })] : [],
      build: { write: false, minify: true, lib: { entry: file, formats: ['es'], fileName: 'out' }, rolldownOptions: { external: (id) => EXTERNAL.test(id) } },
    })
    return (Array.isArray(out) ? out[0] : out).output.filter((o) => o.type === 'chunk').map((o) => o.code).join('\n')
  },
  async esbuild(file) {
    const r = await esbuild.build({ entryPoints: [file], bundle: true, minify: true, format: 'esm', write: false, platform: 'browser', external: ['react', 'react-dom', 'vue', 'svelte', 'svelte/*'], logLevel: 'silent' })
    return r.outputFiles[0].text
  },
  async rollup(file, pkg) {
    const plugins = pkg === 'svelte' ? [rollupSvelte({ emitCss: false, compilerOptions: { dev: false } }), nodeResolve({ browser: true, exportConditions: ['svelte'], extensions: ['.mjs', '.js', '.svelte'] })] : [nodeResolve({ browser: true })]
    const b = await rollup({ input: file, external: (id) => EXTERNAL.test(id), plugins, onwarn: () => {} })
    const { output } = await b.generate({ format: 'es' })
    await b.close()
    return (await esbuild.transform(output[0].code, { minify: true, format: 'esm' })).code
  },
  async webpack(file, pkg) {
    const outDir = join(work, `webpack-${pkg}-${Math.random().toString(36).slice(2)}`)
    const compiler = webpack({
      mode: 'production',
      entry: file,
      context: work,
      output: { path: outDir, filename: 'out.js', library: { type: 'module' }, module: true },
      experiments: { outputModule: true },
      externalsType: 'module',
      externals: [({ request }, cb) => (EXTERNAL.test(request) ? cb(null, request) : cb())],
      performance: { hints: false },
      devtool: false,
    })
    await new Promise((ok, ko) => compiler.run((err, stats) => (err || stats.hasErrors() ? ko(err ?? new Error(stats.toString('errors-only'))) : ok())))
    await new Promise((ok) => compiler.close(ok))
    return readFileSync(join(outDir, 'out.js'), 'utf8')
  },
}

const plan = {
  react: ['vite', 'esbuild', 'rollup', 'webpack'],
  vue: ['vite', 'esbuild', 'rollup', 'webpack'],
  svelte: ['vite', 'rollup'],
}
const kinds = ['one (root barrel)', 'one (deep import)', 'ten (root barrel)', 'all (namespace)']
const expected = { 'one (root barrel)': 1, 'one (deep import)': 1, 'ten (root barrel)': 10, 'all (namespace)': 1252 }

const rows = []
let failures = 0
for (const [pkg, list] of Object.entries(plan)) {
  for (const kind of kinds) {
    const file = join(work, `${pkg}-${kind.replace(/\W+/g, '-')}.js`)
    writeFileSync(file, entry(pkg, kind))
    for (const bundler of list) {
      const t = performance.now()
      let row
      try {
        const code = await bundlers[bundler](file, pkg)
        const ms = Math.round(performance.now() - t)
        const icons = included(code)
        row = { pkg, kind, bundler, bytes: Buffer.byteLength(code), gzip: gzipSync(code, { level: 9 }).length, icons: icons.length, ms }
        assert.equal(icons.length, expected[kind], `${pkg} ${kind} ${bundler}: ${icons.length} icons included, expected ${expected[kind]}`)
        if (kind.startsWith('one')) assert.deepEqual(icons, ['check'])
        row.ok = true
      } catch (err) {
        failures++
        row = { ...(row ?? { pkg, kind, bundler }), ok: false, error: err.message.split('\n')[0] }
      }
      rows.push(row)
      console.log(`${row.ok ? 'PASS' : 'FAIL'} ${pkg.padEnd(7)} ${bundler.padEnd(8)} ${kind.padEnd(18)} ${String(row.icons ?? '-').padStart(5)} icons ${String(row.bytes ?? '-').padStart(8)} B ${String(row.gzip ?? '-').padStart(7)} B gz ${String(row.ms ?? '-').padStart(6)} ms${row.error ? `  ${row.error}` : ''}`)
    }
  }
}
writeFileSync('metrics.json', `${JSON.stringify({ external: 'framework runtimes are external; sizes are Pictarel code only', rows }, null, 2)}\n`)
console.log(`bundle: ${rows.length - failures}/${rows.length} passed`)
if (failures) process.exitCode = 1
