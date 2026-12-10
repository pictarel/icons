#!/usr/bin/env node
// Resemblance review: measures how close each Registre icon is to the icons of major
// open libraries, to point art and legal reviewers at the cases worth a look.
//
//   node tools/review/resemblance.mjs --refs <dir> --out <file.json>
//
// <dir> holds the reference libraries unpacked from npm (see REFERENCES); nothing of
// them enters the repository, only names and scores. Needs a Chromium from Playwright
// (the portal's dev dependencies): run it on a dev machine or in CI.
//
// Method, deterministic (sorted inputs, no randomness):
//   1. every icon is rendered by Chromium as an <img> at SIZE x SIZE px, black on
//      transparent, its viewBox fitted to the square; pixels with alpha >= 128 are ink;
//   2. both bitmaps are dilated by one pixel, so stroke widths 1.5 to 2 px compare fairly;
//   3. score = best Dice coefficient (2|A∩B| / (|A|+|B|)) over shifts of -1..1 px;
//   4. candidates come from an 8 x 8 ink-density prefilter (cosine, top PREFILTER per
//      library); the exact score is computed on those only.
// A score says that two shapes cover the same pixels. It says nothing about copying,
// and a low score does not prove originality.
import { createHash } from 'node:crypto'
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(fileURLToPath(new URL('../..', import.meta.url)))
const args = process.argv.slice(2)
const opt = (n) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : undefined }
const refs = resolve(opt('--refs') ?? '')
const out = resolve(opt('--out') ?? 'resemblance.json')
export const SIZE = 32
const WORDS = SIZE // one Uint32 per row
const PREFILTER = 6

// Library: npm package, license, folders of SVG files (relative to the package).
export const REFERENCES = [
  { id: 'lucide', pkg: 'lucide-static', license: 'ISC', dirs: ['icons'] },
  { id: 'tabler', pkg: '@tabler/icons', license: 'MIT', dirs: ['icons/outline', 'icons/filled'] },
  { id: 'phosphor', pkg: '@phosphor-icons/core', license: 'MIT', dirs: ['assets/regular', 'assets/fill'] },
  { id: 'heroicons', pkg: 'heroicons', license: 'MIT', dirs: ['24/outline', '24/solid'] },
  { id: 'feather', pkg: 'feather-icons', license: 'MIT', dirs: ['dist/icons'] },
  { id: 'remix', pkg: 'remixicon', license: 'Apache-2.0', dirs: ['icons'] },
  { id: 'bootstrap', pkg: 'bootstrap-icons', license: 'MIT', dirs: ['icons'] },
  { id: 'iconoir', pkg: 'iconoir', license: 'MIT', dirs: ['icons/regular', 'icons/solid'] },
  { id: 'material', pkg: '@material-symbols/svg-400', license: 'Apache-2.0', dirs: ['outlined'] },
]

const svgFiles = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
  const p = join(dir, e.name)
  return e.isDirectory() ? svgFiles(p) : e.name.endsWith('.svg') ? [p] : []
}).sort()

function loadSets() {
  const sets = []
  const registre = join(ROOT, 'collections/registre/svg')
  sets.push({ id: 'registre', items: readdirSync(registre).filter((f) => f.endsWith('.svg')).sort().map((f) => ({ name: f.slice(0, -4), text: readFileSync(join(registre, f), 'utf8') })) })
  for (const ref of REFERENCES) {
    const base = join(refs, ref.pkg)
    if (!existsSync(join(base, 'package.json'))) throw new Error(`missing reference ${ref.pkg} in ${refs}`)
    const version = JSON.parse(readFileSync(join(base, 'package.json'), 'utf8')).version
    const items = ref.dirs.flatMap((d) => svgFiles(join(base, d)).map((f) => ({ name: f.slice(base.length + 1).replace(/\\/g, '/'), text: readFileSync(f, 'utf8') })))
    sets.push({ id: ref.id, pkg: ref.pkg, version, license: ref.license, items })
  }
  return sets
}

async function rasterize(sets) {
  const require = createRequire(join(ROOT, 'site/package.json'))
  const { chromium } = require('@playwright/test')
  const browser = await chromium.launch()
  const page = await browser.newPage()
  await page.setContent('<!doctype html><canvas></canvas>')
  for (const set of sets) {
    for (let i = 0; i < set.items.length; i += 400) {
      const batch = set.items.slice(i, i + 400).map((it) => it.text)
      const rows = await page.evaluate(async ({ batch, size }) => {
        const canvas = document.querySelector('canvas')
        canvas.width = size; canvas.height = size
        const ctx = canvas.getContext('2d', { willReadFrequently: true })
        const result = []
        for (const text of batch) {
          // Fixed size, black ink: the viewBox is fitted to the square by the renderer.
          const svg = text.replace(/<svg\b([^>]*)>/, (m, a) => `<svg${a.replace(/\s(width|height)="[^"]*"/g, '')} width="${size}" height="${size}" color="#000">`)
          const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }))
          const img = new Image()
          img.src = url
          try { await img.decode() } catch { result.push(null); URL.revokeObjectURL(url); continue }
          ctx.clearRect(0, 0, size, size)
          ctx.drawImage(img, 0, 0, size, size)
          URL.revokeObjectURL(url)
          const data = ctx.getImageData(0, 0, size, size).data
          const words = []
          for (let y = 0; y < size; y++) {
            let w = 0
            for (let x = 0; x < size; x++) if (data[(y * size + x) * 4 + 3] >= 128) w |= 1 << x
            words.push(w >>> 0)
          }
          result.push(words)
        }
        return result
      }, { batch, size: SIZE })
      rows.forEach((w, k) => { set.items[i + k].bits = w ? Uint32Array.from(w) : null })
    }
    console.log(`rendered ${set.id}: ${set.items.length}`)
  }
  await browser.close()
}

const popcount = (v) => { v -= (v >>> 1) & 0x55555555; v = (v & 0x33333333) + ((v >>> 2) & 0x33333333); return (((v + (v >>> 4)) & 0x0f0f0f0f) * 0x01010101) >>> 24 }

export function dilate(bits) {
  const out = new Uint32Array(WORDS)
  for (let y = 0; y < WORDS; y++) {
    let w = 0
    for (let dy = -1; dy <= 1; dy++) {
      const r = bits[y + dy]
      if (r === undefined) continue
      w |= r | (r << 1) | (r >>> 1)
    }
    out[y] = w >>> 0
  }
  return out
}

export function dice(a, b) {
  let best = 0
  let na = 0, nb = 0
  for (let y = 0; y < WORDS; y++) { na += popcount(a[y]); nb += popcount(b[y]) }
  if (!na || !nb) return 0
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
    let inter = 0
    for (let y = 0; y < WORDS; y++) {
      const r = b[y + dy]
      if (r === undefined) continue
      inter += popcount(a[y] & (dx >= 0 ? (r << dx) >>> 0 : r >>> -dx))
    }
    best = Math.max(best, (2 * inter) / (na + nb))
  }
  return best
}

function density(bits) {
  const v = new Float64Array(64)
  for (let y = 0; y < WORDS; y++) for (let x = 0; x < SIZE; x++) if ((bits[y] >>> x) & 1) v[(y >> 2) * 8 + (x >> 2)]++
  let n = 0
  for (const x of v) n += x * x
  n = Math.sqrt(n) || 1
  for (let i = 0; i < 64; i++) v[i] /= n
  return v
}

async function main() {
  if (!opt('--refs')) { console.error('usage: resemblance.mjs --refs <dir> --out <file.json>'); process.exit(2) }
  const sets = loadSets()
  await rasterize(sets)
  for (const set of sets) for (const it of set.items) if (it.bits) { it.dil = dilate(it.bits); it.vec = density(it.dil) }
  const [registre, ...libs] = sets
  const icons = []
  for (const r of registre.items) {
    if (!r.bits) { icons.push({ name: r.name, error: 'not rendered' }); continue }
    const best = {}
    for (const lib of libs) {
      const cands = []
      for (const it of lib.items) {
        if (!it.vec) continue
        let c = 0
        for (let i = 0; i < 64; i++) c += r.vec[i] * it.vec[i]
        cands.push([c, it])
      }
      cands.sort((a, b) => b[0] - a[0] || (a[1].name < b[1].name ? -1 : 1))
      let top = null
      for (const [, it] of cands.slice(0, PREFILTER)) {
        const s = dice(r.dil, it.dil)
        if (!top || s > top.score || (s === top.score && it.name < top.name)) top = { name: it.name, score: Math.round(s * 1000) / 1000 }
      }
      if (top) best[lib.id] = top
    }
    icons.push({ name: r.name, best })
  }
  const report = {
    schema: 'pictarel.resemblance/1',
    method: { size: SIZE, threshold_alpha: 128, dilation_px: 1, shifts_px: 1, prefilter_per_library: PREFILTER, score: 'Dice coefficient of dilated ink' },
    references: libs.map(({ id, pkg, version, license, items }) => ({ id, pkg, version, license, icons: items.length, unrendered: items.filter((i) => !i.bits).length })),
    registre_sha256: createHash('sha256').update(registre.items.map((i) => i.text).join('\0')).digest('hex'),
    icons,
  }
  writeFileSync(out, `${JSON.stringify(report, null, 1)}\n`)
  console.log(`written ${out}: ${icons.length} Registre icons against ${libs.reduce((n, l) => n + l.items.length, 0)} reference icons`)
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main()
