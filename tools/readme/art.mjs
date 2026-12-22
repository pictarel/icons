#!/usr/bin/env node
// Artwork of the repository README, written to docs/art/. Every drawing comes from the
// canonical masters through @pictarel/core, every color from the inks of the portal.
// GitHub shows SVG files as images: no font and no script, so the title is an outline
// (lettering.json), and colors that depend on the theme need one file per theme.
// Usage: node tools/readme/art.mjs [--check]   (--check compares, writes nothing)
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { REPO_ROOT, collectionIcons, encodeNodes, loadRegistry, renderContract } from '../../packages/core/src/index.mjs'
import { INKS, inkHex } from '../../site/src/lib/inks.mjs'

export const ART_DIR = 'docs/art'
const lettering = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'lettering.json'), 'utf8'))

// Same values as the tokens of site/src/styles/global.css.
const INK = '#141514'
const KNOCK = '#ffffff'
const THEMES = { light: { ink: INK, stock: '#f2f4f1', line: '#d9ddd8' }, dark: { ink: '#f1f3ef', stock: '#1f2120', line: '#343836' } }

/** One row of the wall per ink; the last row is the single-ink print. */
export const WALL = {
  emerald: ['wallet', 'share', 'bell-notifications', 'cart', 'search-replace', 'mail-envelope', 'calendar-range', 'fingerprint', 'target-goal', 'credit-card', 'filter-chip', 'lock'],
  cobalt: ['git-branch', 'database', 'webhook', 'bug', 'container', 'api-key', 'git-merge', 'cloud-connected', 'neural-network', 'server', 'tool-call', 'package-lock'],
  violet: ['atom', 'telescope', 'microscope', 'dna-helix', 'planet-rings', 'satellite', 'film-canister', 'podcast', 'headphones', 'guitar', 'pen-nib', 'book-open'],
  raspberry: ['stethoscope', 'syringe', 'pill-capsule', 'medical-kit', 'ambulance', 'coffee-cup', 'apple-fruit', 'violin', 'trophy', 'shoe', 'tennis-ball', 'handbag'],
  vermilion: ['truck', 'lighthouse', 'crane', 'cargo-ship', 'traffic-cone', 'campfire', 'mountain', 'tractor', 'factory', 'suitcase', 'windsock', 'compass'],
  one: ['theatre-masks', 'chess-knight', 'statue-plinth', 'ballot-box', 'drum', 'lightbulb', 'sofa', 'scaffold', 'honeycomb', 'hard-hat', 'die-six', 'sewing-needle'],
}
/** Icons of the table "Find an icon", each on a field of its own ink. */
export const CHIPS = { wallet: 'vermilion', 'git-branch': 'violet', stethoscope: 'raspberry', fingerprint: 'emerald', database: 'cobalt' }

const round = (n) => String(Math.round(n * 100) / 100)

function painter(root) {
  const collection = loadRegistry(root).collections.get('registre')
  const { width, cap, join: corner } = renderContract(collection)
  const icons = collectionIcons(collection)
  /** One icon in two inks, drawn at (x, y) in a square of the given size; a null ink leaves its plate out. */
  const icon = (name, x, y, size, ink, accent, attrs = '') => {
    const found = icons.get(name)
    if (!found) throw new Error(`README artwork: no icon "${name}"`)
    const layers = encodeNodes(found.nodes).map(([d, flags]) => {
      const color = flags & 2 ? accent : ink
      if (!color) return ''
      const paint = flags & 1 ? `fill="${color}"${flags & 4 ? ' fill-rule="evenodd"' : ''}` : `fill="none" stroke="${color}"`
      return `<path${flags & 2 && attrs ? ` ${attrs}` : ''} ${paint} d="${d}"/>`
    })
    return `<g transform="translate(${round(x)} ${round(y)}) scale(${Math.round(size / 24 * 1e4) / 1e4})" stroke-width="${width}" stroke-linecap="${cap}" stroke-linejoin="${corner}">${layers.join('')}</g>`
  }
  return icon
}

const svg = (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">\n${body.join('\n')}\n</svg>\n`
const rect = (x, y, w, h, fill, attrs = '') => `<rect x="${round(x)}" y="${round(y)}" width="${round(w)}" height="${round(h)}" fill="${fill}"${attrs}/>`
const title = (x, y, size, leading, ink) => lettering.lines.map((l, i) => `<path fill="${ink}" transform="translate(${round(x)} ${round(y + i * size * leading)}) scale(${size / 1000})" d="${l.d}"/>`)

// One entrance, under a second and a half, then still: the deck of inks spreads out and the
// second plate slides into register. Nothing starts hidden, so any frame is a valid image,
// and without animation the image is the final state.
const motion = (from) => `<style>
${from.map((shift, i) => `.s${i}{animation:deal${i} .8s cubic-bezier(.16,1,.3,1) .2s backwards}@keyframes deal${i}{from{transform:${shift}}}`).join('\n')}
.a{animation:register .8s cubic-bezier(.16,1,.3,1) .45s backwards}
@keyframes register{from{transform:translate(1.6px,-1.2px)}}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
</style>`

function cover(icon, narrow) {
  const strips = INKS.filter((i) => i.id !== 'emerald')
  const field = inkHex('emerald')
  const [w, h] = narrow ? [720, 660] : [1280, 460]
  const band = narrow ? 132 : 64
  const each = narrow ? w / strips.length : band
  const small = narrow ? 64 : 38
  const deck = strips.map((s, i) => {
    const x = narrow ? i * each : w - band * (strips.length - i)
    const y = narrow ? h - band : 0
    const [ink, accent] = s.hex ? [INK, KNOCK] : [KNOCK, KNOCK]
    return `<g class="s${i}">${rect(x, y, each + 0.5, narrow ? band : h, s.hex || INK)}${icon(s.glyph, x + (each - small) / 2, narrow ? y + (band - small) / 2 : h - small - 26, small, ink, accent)}</g>`
  })
  return svg(w, h, [
    motion(strips.map((_, i) => (narrow ? `translateY(${(i + 1) * 14}px)` : `translateX(${(strips.length - 1 - i) * 30}px)`))),
    rect(0, 0, w, h, field),
    narrow ? icon('fingerprint', 330, 236, 400, INK, KNOCK, 'class="a"') : icon('fingerprint', 570, 28, 404, INK, KNOCK, 'class="a"'),
    ...(narrow ? title(36, 128, 118, 0.92, INK) : title(44, 218, 104, 0.92, INK)),
    ...deck,
  ])
}

function wall(icon, theme, narrow) {
  const { ink } = THEMES[theme]
  const [w, columns, size, pitch] = narrow ? [720, 6, 68, 118] : [1280, 12, 54, 104]
  const rows = Object.entries(WALL)
  const step = (w - size) / (columns - 1)
  return svg(w, pitch * (rows.length - 1) + size, rows.map(([id, names], r) =>
    names.slice(0, columns).map((name, c) => icon(name, c * step, r * pitch, size, ink, inkHex(id) || ink)).join('\n')))
}

function plates(icon, theme) {
  const { ink, stock, line } = THEMES[theme]
  const [size, gap, inset] = [416, 16, 40]
  const cell = (size - inset * 2) / 24
  const lines = (x, color) => `<path stroke="${color}" fill="none" d="${Array.from({ length: 25 }, (_, i) => `M${round(x + inset + i * cell)} ${inset}v${round(cell * 24)}M${round(x + inset)} ${round(inset + i * cell)}h${round(cell * 24)}`).join('')}"/>`
  const field = inkHex('emerald')
  const at = (i) => i * (size + gap)
  const print = (i, a, b) => icon('git-branch', at(i) + inset, inset, size - inset * 2, a, b)
  return svg(size * 3 + gap * 2, size, [
    rect(at(0), 0, size, size, stock), lines(at(0), line), print(0, ink, null),
    rect(at(1), 0, size, size, stock), lines(at(1), line), print(1, null, field),
    rect(at(2), 0, size, size, field), print(2, INK, KNOCK),
  ])
}

const chip = (icon, name, ink) => svg(40, 40, [rect(0, 0, 40, 40, inkHex(ink), ' rx="4"'), icon(name, 7, 7, 26, INK, KNOCK)])

/** Every file of docs/art: name to content. */
export function readmeArt(root = REPO_ROOT) {
  const icon = painter(root)
  const files = new Map([['cover.svg', cover(icon, false)], ['cover-narrow.svg', cover(icon, true)]])
  for (const theme of Object.keys(THEMES)) {
    files.set(`wall-${theme}.svg`, wall(icon, theme, false))
    files.set(`wall-narrow-${theme}.svg`, wall(icon, theme, true))
    files.set(`plates-${theme}.svg`, plates(icon, theme))
  }
  for (const [name, ink] of Object.entries(CHIPS)) files.set(`icon-${name}.svg`, chip(icon, name, ink))
  return files
}

/** Names of the files that differ from the generator, are missing, or are extra. */
export function staleArt(root = REPO_ROOT) {
  const files = readmeArt(root)
  const read = (name) => { try { return readFileSync(join(root, ART_DIR, name), 'utf8') } catch { return null } }
  return [...new Set([...files.keys(), ...readdirSync(join(root, ART_DIR))])].filter((name) => files.get(name) !== read(name)).sort()
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  if (process.argv.includes('--check')) {
    const stale = staleArt()
    for (const name of stale) console.error(`${ART_DIR}/${name}: not what tools/readme/art.mjs writes`)
    process.exit(stale.length ? 1 : 0)
  }
  mkdirSync(join(REPO_ROOT, ART_DIR), { recursive: true })
  for (const [name, text] of readmeArt()) writeFileSync(join(REPO_ROOT, ART_DIR, name), text)
  console.log(`${ART_DIR}: ${readmeArt().size} files`)
}
