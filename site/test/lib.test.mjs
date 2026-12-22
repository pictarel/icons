// Unit tests of the portal libraries, in Node without a browser:
// node --test site/test/*.test.mjs (or npm run test:unit in site/).
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { buildIndex, catalogOrder, normalize, prepare, search } from '../src/lib/catalog-index.mjs'
import { contract, families, icons, layersOf, masterOf, version } from '../src/lib/data.mjs'
import { mapRepoLink } from '../src/lib/repo-links.mjs'
import { shortSnippet, snippet, snippetProps } from '../src/lib/snippets.mjs'
import { DEFAULT_INK, INKS, inkHex } from '../src/lib/inks.mjs'
import { jsonForScript, safeColor, safeSize, svgString } from '../src/lib/svg.mjs'
import { STRINGS } from '../src/lib/i18n.mjs'
import { fontNotices } from '../src/lib/notices.mjs'
import { ownHostRemover } from '../scripts/own-host.mjs'
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const index = buildIndex({ icons, families, version, contract })
const rows = prepare(index)
const find = (query, filters = {}) => search(rows, { query, ...filters })

test('index has every icon once, no geometry, in catalog order', () => {
  assert.equal(index.icons.length, 1252)
  assert.equal(new Set(index.icons.map((r) => r[0])).size, 1252)
  const json = JSON.stringify(index)
  assert.ok(!/"M\d/.test(json), 'no path data in the search index')
  assert.deepEqual(index.icons.map((r) => r[0]), catalogOrder(icons, families.map((f) => f.id)).map((i) => i.name))
})

test('exact matches come first', () => {
  assert.equal(find('check')[0], 'check')
  assert.equal(find('git-branch')[0], 'git-branch')
  assert.equal(find('Branche Git')[0], 'git-branch')
  assert.equal(find('Git branch')[0], 'git-branch')
  assert.equal(find('close x')[0], 'close-x')
})

test('search covers French and English, accent-insensitive', () => {
  assert.ok(find('branche').includes('git-branch'))
  assert.ok(find('bifurquer').includes('git-branch'))
  assert.ok(find('developpement').includes('git-branch'), 'French meaning without accents')
  assert.ok(find('fork').includes('git-branch'))
  assert.equal(normalize('Énergie Rôle-based'), 'energie role based')
})

test('search covers families and related concepts', () => {
  const dev = find('developer tools')
  assert.ok(dev.length > 10)
  assert.ok(find('network topology').includes('git-branch'), 'related concept')
})

test('filters by family and variant', () => {
  assert.ok(find('', { family: 'dev' }).every((n) => icons.find((i) => i.name === n).family === 'dev'))
  assert.deepEqual(find('', { kind: 'mirror' }).sort(), ['redo', 'refresh-sync-ccw'])
  assert.equal(find('', { kind: 'bold' }).length, 10)
  assert.equal(find('', { kind: 'signal' }).length, 6)
  assert.equal(find('', { kind: 'filled' }).length, 4)
  assert.equal(find('', { kind: 'default' }).length, 1240)
  assert.equal(find('').length, 1252)
  assert.deepEqual(find('zzzzqqq'), [])
})

test('search stays fast on the whole catalog', () => {
  const queries = ['a', 'ar', 'arr', 'arrow', 'paiement', 'git br', 'status', 'cloud upload', 'e', 'calendrier']
  const start = performance.now()
  for (let i = 0; i < 20; i++) for (const q of queries) find(q)
  const perQuery = (performance.now() - start) / 200
  assert.ok(perQuery < 16, `one query takes ${perQuery.toFixed(2)} ms`)
})

test('the renderer paints exactly the layers of every master', () => {
  const pathsOf = (svg) => svg.match(/<path [^>]*\/>/g)
  for (const icon of icons) {
    const mine = svgString(layersOf(icon.name), contract, { export: true, pretty: true })
    assert.deepEqual(pathsOf(mine), pathsOf(masterOf(icon.name)), icon.name)
  }
})

test('customization changes only what the icon supports', () => {
  const accentless = icons.find((i) => !i.accent && !i.bold)
  const plain = svgString(layersOf(accentless.name), contract, { export: true })
  assert.equal(svgString(layersOf(accentless.name), contract, { export: true, accent: '#ff0000', bold: true, boldAllowed: false }), plain)
  const check = svgString(layersOf('check'), contract, { bold: true, boldAllowed: true, export: true })
  assert.match(check, /stroke-width="2.25"/)
  const tinted = svgString(layersOf('git-branch'), contract, { accent: '#0d7567', export: true })
  assert.match(tinted, /data-kz-tone="accent" d="[^"]+" stroke="#0d7567"/)
})

test('unsafe values never reach the markup', () => {
  for (const bad of ['red', 'url(#x)', '"><script>', '#12345', 'javascript:alert(1)', '#ggg']) assert.equal(safeColor(bad), undefined, bad)
  assert.equal(safeColor('#ABC'), '#abc')
  assert.equal(safeSize('9999'), 24)
  assert.equal(safeSize('<b>'), 24)
  assert.equal(safeSize('32'), 32)
  const svg = svgString(layersOf('check'), contract, { color: '"><script>alert(1)</script>', label: '"><img src=x onerror=1>' })
  assert.ok(!svg.includes('<script') && !svg.includes('<img'))
  assert.ok(!jsonForScript({ a: '</script><script>alert(1)</script>' }).includes('</script'))
})

test('framework snippets use the real public API', () => {
  const icon = { name: 'git-branch', component: 'GitBranchIcon' }
  assert.deepEqual(snippetProps({ size: 24 }, { accent: true, bold: false }), [])
  assert.deepEqual(snippetProps({ size: 32, color: '#0D7567', accent: '#fff', bold: true }, { accent: false, bold: false }), [['size', 32], ['color', '#0d7567']])
  const props = [['size', 20], ['color', '#15803d'], ['bold', true]]
  assert.match(snippet('react', icon, props), /import \{ GitBranchIcon \} from '@pictarel\/react'[\s\S]*<GitBranchIcon size=\{20\} color="#15803d" bold \/>/)
  assert.match(snippet('vue', icon, props), /<GitBranchIcon :size="20" color="#15803d" bold \/>/)
  assert.match(snippet('svelte', icon, props), /import GitBranchIcon from '@pictarel\/svelte\/registre\/git-branch'/)
})

test('the catalog snippet is the import and the element, nothing else', () => {
  const icon = { name: 'git-branch', component: 'GitBranchIcon' }
  assert.equal(shortSnippet('react', icon, [['accent', '#00a06a']]), "import { GitBranchIcon } from '@pictarel/react'\n\n<GitBranchIcon accent=\"#00a06a\" />\n")
  assert.equal(shortSnippet('vue', icon, []), "import { GitBranchIcon } from '@pictarel/vue'\n\n<GitBranchIcon />\n")
  assert.equal(shortSnippet('svelte', icon, []), "import GitBranchIcon from '@pictarel/svelte/registre/git-branch'\n\n<GitBranchIcon />\n")
  assert.throws(() => shortSnippet('angular', icon, []), /unknown framework/)
})

test('inks carry text and accents with enough contrast, and match the stylesheet', () => {
  const css = readFileSync(new URL('../src/styles/global.css', import.meta.url), 'utf8')
  const channel = (v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4)
  const luminance = (hex) => [1, 3, 5].reduce((sum, i, k) => sum + channel(parseInt(hex.slice(i, i + 2), 16)) * [0.2126, 0.7152, 0.0722][k], 0)
  const ratio = (a, b) => { const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05) }
  const ink = '#141514'
  const papers = [...css.matchAll(/--(?:paper|stock): (#[0-9a-f]{6});/g)].map((m) => m[1])
  assert.ok(css.includes(`--on-field: ${ink};`))
  assert.deepEqual(papers, ['#ffffff', '#f2f4f1', '#141514', '#1f2120'], 'papers of both themes')
  assert.equal(new Set(INKS.map((i) => i.id)).size, INKS.length)
  assert.equal(inkHex('unknown'), inkHex(DEFAULT_INK))
  for (const { id, hex } of INKS.filter((i) => i.hex)) {
    assert.ok(ratio(ink, hex) >= 4.5, `${id}: text on its field ${ratio(ink, hex).toFixed(2)}`)
    for (const under of papers) assert.ok(ratio(under, hex) >= 3, `${id}: accent on ${under} ${ratio(under, hex).toFixed(2)}`)
    assert.ok(css.includes(`[data-ink-choice='${id}'] { --spot: ${hex}; }`), `${id}: same color in global.css`)
  }
  assert.ok(css.includes(`:root {\n  color-scheme: light;`) && css.includes(`--spot: ${inkHex(DEFAULT_INK)};\n  --field: var(--spot);`), 'the default ink is the one of :root')
})

test('repository links map to portal pages or to the repository', () => {
  const changelog = fileURLToPath(new URL('../../CHANGELOG.md', import.meta.url))
  const guide = fileURLToPath(new URL('../../docs/icon-guide.md', import.meta.url))
  assert.equal(mapRepoLink('CONTRIBUTING.md', changelog, '/icons/'), '/icons/contribute/')
  assert.equal(mapRepoLink('svg-contract.md#accent', guide, '/'), '/guide/#accent')
  assert.equal(mapRepoLink('packages/react/README.md', changelog, '/icons/'), 'https://github.com/pictarel/icons/blob/main/packages/react/README.md')
  assert.equal(mapRepoLink('https://example.org', changelog, '/icons/'), 'https://example.org')
  assert.equal(mapRepoLink('#top', changelog, '/icons/'), '#top')
})

test('interface strings are complete in both languages', () => {
  const shape = (o) => Object.entries(o).map(([k, v]) => (v && typeof v === 'object' ? [k, shape(v)] : [k, typeof v])).sort()
  assert.deepEqual(shape(STRINGS.fr), shape(STRINGS.en))
  const texts = (o) => Object.values(o).flatMap((v) => (typeof v === 'string' ? [v] : v && typeof v === 'object' ? texts(v) : []))
  for (const lang of ['en', 'fr']) for (const s of texts(STRINGS[lang])) {
    assert.ok(s.trim(), `${lang}: empty string`)
    assert.ok(!s.includes('—'), `${lang}: em dash in "${s}"`)
  }
})

test('security: repository Markdown is reduced to inert markup', async () => {
  const { sanitizeTree, sanitizeUrl } = await import('../src/lib/rehype-sanitize.mjs')
  const el = (tagName, properties = {}, children = []) => ({ type: 'element', tagName, properties, children })
  const tree = { type: 'root', children: [
    { type: 'raw', value: '<script>alert(1)</script>' },
    el('script', {}, [{ type: 'text', value: 'alert(1)' }]),
    el('iframe', { src: 'https://example.org' }),
    el('p', { onClick: 'x', style: 'color:red', className: ['note'] }, [
      el('a', { href: 'javascript:alert(1)' }, [{ type: 'text', value: 'bad' }]),
      el('a', { href: ' JaVa\tscript:alert(1)' }),
      el('a', { href: 'https://github.com/pictarel/icons' }),
      el('a', { href: '../docs/svg-contract.md#rules' }),
      el('img', { src: 'data:image/svg+xml,<svg onload=alert(1)>' }),
    ]),
  ] }
  sanitizeTree(tree)
  assert.deepEqual(tree.children.map((n) => n.tagName ?? n.type), ['p'])
  const [p] = tree.children
  assert.deepEqual(Object.keys(p.properties), ['className'])
  assert.deepEqual(p.children.map((a) => a.properties.href ?? a.properties.src ?? null), [null, null, 'https://github.com/pictarel/icons', '../docs/svg-contract.md#rules', null])
  assert.equal(sanitizeUrl('mailto:x@example.org'), 'mailto:x@example.org')
  assert.equal(sanitizeUrl('vbscript:x'), null)
})

test('security: the CSP hash matches the inline theme script', async () => {
  const { createHash } = await import('node:crypto')
  const { CSP_DIRECTIVES, THEME_SCRIPT, THEME_SCRIPT_HASH } = await import('../src/lib/csp.mjs')
  assert.equal(THEME_SCRIPT_HASH, `sha256-${createHash('sha256').update(THEME_SCRIPT).digest('base64')}`)
  assert.ok(!/[\n<]/.test(THEME_SCRIPT))
  assert.ok(CSP_DIRECTIVES.includes("default-src 'none'"))
})

test('the repository NOTICE names exactly the font packages of the portal, at their version', () => {
  const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8')
  const { dependencies = {}, devDependencies = {} } = JSON.parse(read('../package.json'))
  const installed = Object.entries({ ...dependencies, ...devDependencies }).filter(([name]) => name.startsWith('@fontsource')).map(([name, version]) => `${name} ${version}`)
  assert.ok(installed.length > 0)
  assert.deepEqual([...read('../../NOTICE').matchAll(/\((@fontsource[^)]*)\)/g)].map((m) => m[1]).sort(), installed.sort())
})

test('font notices come from the installed packages and must be the OFL 1.1', () => {
  const root = mkdtempSync(join(tmpdir(), 'pictarel-notices-'))
  const pkgs = ['@fontsource-variable/special-gothic', '@fontsource/fragment-mono']
  const put = (pkg, license) => {
    mkdirSync(join(root, 'node_modules', pkg), { recursive: true })
    writeFileSync(join(root, 'node_modules', pkg, 'package.json'), JSON.stringify({ version: '5.3.1' }))
    if (license !== null) writeFileSync(join(root, 'node_modules', pkg, 'LICENSE'), license)
  }
  const ofl = 'Copyright 2016 Someone\r\n\r\nThis Font Software is licensed under the SIL Open Font License, Version 1.1.\r\n'
  for (const pkg of pkgs) put(pkg, ofl)
  const notices = fontNotices(root)
  assert.deepEqual(notices.map((n) => n.family), ['Special Gothic', 'Fragment Mono'])
  assert.equal(notices[0].version, '5.3.1')
  assert.ok(!notices[0].text.includes('\r'), 'line endings normalized')
  put(pkgs[1], 'MIT License')
  assert.throws(() => fontNotices(root), /not the SIL Open Font License/)
  const bare = mkdtempSync(join(tmpdir(), 'pictarel-notices-'))
  assert.throws(() => fontNotices(bare), /LICENSE not found/)
})

test('the build audit allows the configured host as an address, and nothing else', () => {
  const name = ['kad', 'ryza'].join('')
  const strip = ownHostRemover(`https://pictarel.${name}.com`)
  const privateName = new RegExp(`\\b${name}\\b`, 'i')
  const clean = (t) => !privateName.test(strip(t))
  assert.ok(clean(`<link rel="canonical" href="https://pictarel.${name}.com/icon/x/">`))
  assert.ok(clean(`Sitemap: https://pictarel.${name}.com/sitemap.xml`))
  assert.ok(clean(`<loc>https://PICTAREL.${name.toUpperCase()}.COM/fr/</loc>`))
  assert.ok(!clean(`Made for ${name} products`), 'the bare name')
  assert.ok(!clean(`https://pay.${name}.com/`), 'another subdomain')
  assert.ok(!clean(`https://pictarel.${name}.com.evil.example/`), 'a longer host')
  assert.ok(!clean(`https://xpictarel.${name}.com/`), 'a host ending the same way')
  assert.ok(!clean(`https://${name}.com/`), 'the parent domain')
  // Without a configured origin, or with an invalid one, nothing is allowed.
  for (const site of [undefined, '', 'not a url']) assert.ok(!ownHostRemover(site)(`https://pictarel.${name}.com/`).match(/^$/) && privateName.test(ownHostRemover(site)(`https://pictarel.${name}.com/`)))
})
