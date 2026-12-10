#!/usr/bin/env node
// Builds the pre-release design review dossier for the art director: the masters
// that exceed the optical area, their fingerprints, measurements, pixel proofs at
// 16, 20, 24 and 32 px in light and dark, their neighbours, the resemblance cases
// and the semantic or graphic ambiguities. Reads the repository; writes only to --out.
//
//   node tools/review/design-review.mjs --out <new dir> [--resemblance <json> --refs <dir>]
//
// Needs Chromium from Playwright (the portal's dev dependencies). The dossier is a
// review aid: it changes no master and authorizes no redrawing.
import { createHash } from 'node:crypto'
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { normalize } from '../../packages/core/src/contract.mjs'
import { loadRegistry } from '../../packages/core/src/registry.mjs'
import { classify } from './resemblance-report.mjs'

const ROOT = resolve(fileURLToPath(new URL('../..', import.meta.url)))
const args = process.argv.slice(2)
const opt = (n) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : undefined }
const out = resolve(opt('--out') ?? '')
if (!opt('--out')) { console.error('usage: design-review.mjs --out <new dir> [--resemblance <json> --refs <dir>]'); process.exit(2) }
if (out.startsWith(ROOT)) { console.error('--out must be outside the repository'); process.exit(2) }
if (existsSync(out) && readdirSync(out).length) { console.error(`--out ${out} must be empty or missing`); process.exit(2) }

const registry = loadRegistry(ROOT)
const collection = registry.collections.get('registre')
const { catalog } = registry
const contract = collection.contract
const sha256 = (s) => createHash('sha256').update(s).digest('hex')
const master = (name) => readFileSync(join(collection.svgDir, `${name}.svg`), 'utf8')
const review = JSON.parse(readFileSync(join(collection.dir, 'reviews/optical-area.json'), 'utf8'))
const names = review.items.map((i) => i.file.replace(/\.svg$/, ''))
for (const d of ['svg', 'proofs', 'neighbours', 'contract', 'ambiguities']) mkdirSync(join(out, d), { recursive: true })

// 1. Masters and fingerprints, byte for byte.
const sums = []
for (const n of names) {
  const text = master(n)
  writeFileSync(join(out, 'svg', `${n}.svg`), text)
  sums.push(`${sha256(text)}  svg/${n}.svg`)
}
writeFileSync(join(out, 'svg', 'SHA256SUMS'), `${sums.join('\n')}\n`)

// 2. Contract and tracking file.
cpSync(join(collection.dir, 'reviews/optical-area.json'), join(out, 'contract', 'optical-area.json'))
cpSync(join(ROOT, 'docs/svg-contract.md'), join(out, 'contract', 'svg-contract.md'))
cpSync(join(ROOT, 'docs/icon-guide.md'), join(out, 'contract', 'icon-guide.md'))
writeFileSync(join(out, 'contract', 'registre-contract.json'), `${JSON.stringify(collection.meta.contract, null, 2)}\n`)

// 3. Measurements: how far each master goes past the optical area, side by side.
const [lo, hi] = contract.liveArea.optical
const [tlo, thi] = contract.liveArea.target
const r3 = (v) => Math.round(v * 1000) / 1000
const measures = names.map((n) => {
  const { layers, bounds: b } = normalize(master(n), `${n}.svg`, contract)
  const over = { left: r3(Math.max(0, lo - b.minX)), top: r3(Math.max(0, lo - b.minY)), right: r3(Math.max(0, b.maxX - hi)), bottom: r3(Math.max(0, b.maxY - hi)) }
  const sides = Object.entries(over).filter(([, v]) => v > 0).map(([k]) => k)
  const max = Math.max(...Object.values(over))
  const arcs = layers.reduce((a, l) => a + (l.d.match(/[ACQST]/g)?.length ?? 0), 0)
  const segs = layers.reduce((a, l) => a + (l.d.match(/[MLHVCSQTAZ]/g)?.length ?? 0), 0)
  const round = segs ? arcs / segs : 0
  const symmetric = (over.left > 0) === (over.right > 0) && (over.top > 0) === (over.bottom > 0) &&
    Math.abs(over.left - over.right) < 0.2 && Math.abs(over.top - over.bottom) < 0.2
  // A first reading for the reviewer, never a verdict.
  const reading = max >= 0.5 ? 'marked overshoot: check clipping at 16 px'
    : !symmetric ? 'one-sided overshoot: check centring'
      : round >= 0.25 ? 'round shape, symmetric: probable optical compensation'
        : 'symmetric, mostly straight: check against the 22 px live area of neighbours'
  const concept = collection.files.get(`${n}.svg`)?.concept ?? n
  const c = catalog.concepts.get(concept)
  return { name: n, concept, family: c?.family, label: c?.labels, bounds: { minX: r3(b.minX), minY: r3(b.minY), maxX: r3(b.maxX), maxY: r3(b.maxY) }, overshoot: over, sides, max_overshoot: max, symmetric, curve_share: r3(round), layers: layers.length, accent_layers: layers.filter((l) => l.tone).length, reading, sha256: sha256(master(n)) }
})
writeFileSync(join(out, 'measurements.json'), `${JSON.stringify({ optical_area: [lo, hi], live_area: [tlo, thi], stroke: contract.stroke, items: measures }, null, 2)}\n`)

// 4. Neighbours: related concepts first, then the same family, at most 7.
const drawn = new Set([...collection.files.keys()].map((f) => f.replace(/\.svg$/, '')))
const neighbours = (n) => {
  const m = measures.find((x) => x.name === n)
  const c = catalog.concepts.get(m.concept)
  const rel = (c?.related ?? []).filter((id) => drawn.has(id))
  const fam = [...catalog.concepts.values()].filter((x) => x.family === c?.family && x.id !== m.concept && drawn.has(x.id)).map((x) => x.id).sort()
  return [...new Set([...rel, ...fam])].slice(0, 7)
}

// 5. Resemblance cases (optional input).
let resemblance = null
if (opt('--resemblance')) {
  resemblance = classify(JSON.parse(readFileSync(resolve(opt('--resemblance')), 'utf8')))
  writeFileSync(join(out, 'resemblance.json'), `${JSON.stringify(resemblance, null, 2)}\n`)
  cpSync(join(ROOT, 'docs/review/resemblance.md'), join(out, 'resemblance.md'))
}

// 6. Proofs through Chromium.
const require = createRequire(join(ROOT, 'site/package.json'))
const { chromium } = require('@playwright/test')
const browser = await chromium.launch()
const page = await browser.newPage({ deviceScaleFactor: 1 })
const THEMES = { light: { bg: '#ffffff', ink: '#142e29', accent: '#0d7567', rule: '#d9e2dc' }, dark: { bg: '#142622', ink: '#edf4e8', accent: '#69e5c4', rule: '#2c4540' } }
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;')
const inline = (text, size) => text.replace('<svg ', `<svg width="${size}" height="${size}" `)
const css = (t) => `body{margin:0;padding:16px;width:max-content;background:${t.bg};color:${t.ink};font:12px/1.3 ui-monospace,monospace}
  [data-kz-tone="accent"]{color:${t.accent}} .row{display:flex;gap:24px;align-items:flex-end;margin:0 0 14px} .cell{display:grid;justify-items:center;gap:6px}
  .zoom{position:relative;width:192px;height:192px;outline:1px solid ${t.rule}} .zoom canvas{width:192px;height:192px;image-rendering:pixelated}
  .g{position:absolute;border:1px dashed} .opt{inset:8px;border-color:#d0501e} .live{inset:16px;border-color:${t.rule}} h1{font-size:14px;margin:0 0 12px}`
async function shoot(html, theme, file) {
  await page.setContent(`<!doctype html><meta charset="utf-8"><style>${css(THEMES[theme])}</style><body>${html}</body>`)
  await page.evaluate(async () => {
    for (const c of document.querySelectorAll('canvas[data-src]')) {
      const img = new Image()
      img.src = URL.createObjectURL(new Blob([c.dataset.src], { type: 'image/svg+xml' }))
      await img.decode()
      const ctx = c.getContext('2d')
      ctx.drawImage(img, 0, 0, 24, 24)
    }
  })
  await page.locator('body').screenshot({ path: file })
}
const pixelCanvas = (text, t) => `<canvas width="24" height="24" data-src="${esc(text.replace(/<svg ([^>]*)>/, `<svg width="24" height="24" color="${t.ink}" $1><style>[data-kz-tone="accent"]{color:${t.accent}}</style>`))}"></canvas>`
for (const m of measures) {
  const text = master(m.name)
  for (const theme of ['light', 'dark']) {
    const t = THEMES[theme]
    const sizes = [16, 20, 24, 32].map((s) => `<div class="cell">${inline(text, s)}<span>${s}</span></div>`).join('')
    const zoom = `<div class="cell"><div class="zoom">${pixelCanvas(text, t)}<div class="g opt"></div><div class="g live"></div></div><span>24 px, x8: optical ${lo}..${hi} (orange), live ${tlo}..${thi}</span></div>`
    await shoot(`<h1>${esc(m.name)}: ${esc(m.label?.en ?? '')} / ${esc(m.label?.fr ?? '')}</h1><div class="row">${sizes}${zoom}</div><p>bounds ${m.bounds.minX},${m.bounds.minY} -> ${m.bounds.maxX},${m.bounds.maxY}; overshoot L${m.overshoot.left} T${m.overshoot.top} R${m.overshoot.right} B${m.overshoot.bottom}</p>`, theme, join(out, 'proofs', `${m.name}--${theme}.png`))
    const ns = neighbours(m.name)
    const row = (s) => [m.name, ...ns].map((id) => `<div class="cell">${inline(master(id), s)}<span>${id === m.name ? `<b>${esc(id)}</b>` : esc(id)}</span></div>`).join('')
    await shoot(`<h1>${esc(m.name)} with its neighbours (${esc(m.family)})</h1><div class="row">${row(16)}</div><div class="row">${row(24)}</div><div class="row">${row(32)}</div>`, theme, join(out, 'neighbours', `${m.name}--${theme}.png`))
  }
}
// Contact sheet of the 44 at 24 px.
for (const theme of ['light', 'dark']) {
  const cells = measures.map((m) => `<div class="cell" style="width:96px">${inline(master(m.name), 24)}<span>${esc(m.name)}</span></div>`).join('')
  await shoot(`<h1>Optical-area review: ${measures.length} masters at 24 px</h1><div class="row" style="flex-wrap:wrap;width:1104px">${cells}</div>`, theme, join(out, `overview--${theme}.png`))
}

// 7. Ambiguities that need eyes on the drawings.
const policy = catalog.policy
const groups = [
  ...(policy.close_pairs ?? []).map((p) => ({ kind: 'close pair', ids: p.ids, note: p.guidance })),
  ...(policy.homonyms ?? []).map((h) => ({ kind: `homonym (${h.locale})`, ids: h.ids, note: h.note })),
  { kind: 'overlapping meaning', ids: ['flag-golive', 'milestone'], note: 'Both mark a milestone; the drawings must say which is the go-live.' },
  { kind: 'generated mirror', ids: ['undo', 'redo'], note: 'redo is the exact mirror of undo; check that the mirrored arrow reads as forward.' },
  { kind: 'generated mirror', ids: ['refresh-sync', 'refresh-sync-ccw'], note: 'refresh-sync-ccw is the exact mirror of refresh-sync.' },
].filter((g) => g.ids.every((id) => drawn.has(id) || collection.derived.has(id)))
const iconText = (id) => (drawn.has(id) ? master(id) : null)
const { buildDistribution } = await import('../../packages/core/src/build.mjs')
const dist = buildDistribution(registry)
const anyText = (id) => iconText(id) ?? dist.get(`registre/svg/${id}.svg`)
for (const g of groups) {
  const slug = g.ids.join('--')
  for (const theme of ['light', 'dark']) {
    const row = (s) => g.ids.map((id) => `<div class="cell">${inline(anyText(id), s)}<span>${esc(id)}</span></div>`).join('')
    await shoot(`<h1>${esc(g.kind)}: ${esc(g.ids.join(' / '))}</h1><div class="row">${row(16)}${row(24)}${row(32)}</div><p style="max-width:720px">${esc(g.note)}</p>`, theme, join(out, 'ambiguities', `${slug}--${theme}.png`))
  }
}
writeFileSync(join(out, 'ambiguities', 'ambiguities.json'), `${JSON.stringify(groups, null, 2)}\n`)

// 8. Resemblance side by side (third-party renders, with their licenses).
if (resemblance && opt('--refs')) {
  const refs = resolve(opt('--refs'))
  mkdirSync(join(out, 'resemblance', 'third-party-licenses'), { recursive: true })
  const used = new Set()
  for (const c of resemblance.review) {
    const cells = [`<div class="cell">${inline(master(c.name), 48)}<span><b>${esc(c.name)}</b></span></div>`]
    for (const m of c.matches) {
      const ref = resemblance.references.find((r) => r.id === m.library)
      const file = join(refs, ref.pkg, m.icon)
      if (!existsSync(file)) continue
      used.add(ref.id)
      const svg = readFileSync(file, 'utf8').replace(/<svg\b([^>]*)>/, (s, a) => `<svg${a.replace(/\s(width|height)="[^"]*"/g, '')} width="48" height="48">`)
      cells.push(`<div class="cell">${svg}<span>${esc(ref.id)}: ${esc(m.icon.split('/').pop())}<br>${m.score}</span></div>`)
    }
    await shoot(`<h1>${esc(c.name)}: ${esc(c.category)}</h1><div class="row">${cells.join('')}</div>`, 'light', join(out, 'resemblance', `${c.name}.png`))
  }
  for (const id of [...used].sort()) {
    const ref = resemblance.references.find((r) => r.id === id)
    const lic = ['LICENSE', 'LICENSE.txt', 'LICENSE.md'].map((f) => join(refs, ref.pkg, f)).find(existsSync)
    writeFileSync(join(out, 'resemblance', 'third-party-licenses', `${id}.txt`), `${ref.pkg}@${ref.version} (${ref.license})\n\n${lic ? readFileSync(lic, 'utf8') : 'License file not found in the package; see the npm registry.'}`)
  }
}
await browser.close()

// 9. Index for the reader.
writeFileSync(join(out, 'measurements.md'), [
  '| Icon | Family | Overshoot L / T / R / B | Max | Symmetric | Curve share | First reading |',
  '|---|---|---|---|---|---|---|',
  ...measures.map((m) => `| ${m.name} | ${m.family} | ${m.overshoot.left} / ${m.overshoot.top} / ${m.overshoot.right} / ${m.overshoot.bottom} | ${m.max_overshoot} | ${m.symmetric ? 'yes' : 'no'} | ${m.curve_share} | ${m.reading} |`),
].join('\n') + '\n')
cpSync(join(ROOT, 'tools/review/DESIGN-REVIEW.md'), join(out, 'README.md'))
console.log(`dossier written: ${out} (${measures.length} masters, ${groups.length} ambiguity groups${resemblance ? `, ${resemblance.review.length} resemblance cases` : ''})`)
