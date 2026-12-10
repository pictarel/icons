// SVG contract: reads a delivered or hand-written SVG, refuses anything outside a
// strict subset of the format, and returns canonical layers. The geometric and
// stylistic rules (grid, stroke, caps, joins, accent attribute, size limit) come
// from the collection contract, so each collection declares its own profile.
//
// Security model: the parser accepts only elements, attributes and values on an
// allow-list. No DOCTYPE, entity, script, style, class, event handler, link,
// transform, opacity, foreign element or url() survives normalization, and the
// canonical master is re-serialized from geometry alone.
import { absolutize, bounds, parsePath, serialize } from './path.mjs'

export class IconError extends Error {}

const SHAPES = new Set(['path', 'rect', 'circle', 'ellipse', 'line', 'polyline', 'polygon'])
const CONTAINERS = new Set(['svg', 'g'])
const BASE_ATTRS = [
  'xmlns', 'viewBox', 'width', 'height', 'id', 'd', 'x', 'y', 'rx', 'ry', 'cx', 'cy', 'r',
  'x1', 'y1', 'x2', 'y2', 'points', 'fill', 'fill-rule', 'clip-rule', 'stroke', 'stroke-width',
  'stroke-linecap', 'stroke-linejoin', 'stroke-miterlimit', 'data-name', 'version',
]
const TAG = /<(\/?)([a-zA-Z][\w:-]*)((?:\s+[\w:-]+\s*=\s*"[^"]*"|\s+[\w:-]+\s*=\s*'[^']*')*)\s*(\/?)>/g

/** Registre profile; every collection supplies its own in collection.json. */
export const DEFAULT_CONTRACT = Object.freeze({
  grid: 24,
  stroke: Object.freeze({ width: 1.75, linecap: 'square', linejoin: 'round' }),
  liveArea: Object.freeze({ target: [2, 22], optical: [1, 23] }),
  maxMasterBytes: 2048,
  toneAttribute: 'data-kz-tone',
  accentLayerPrefix: 'accent',
})

/** Fills a partial contract from the defaults and checks its shape. */
export function resolveContract(partial = {}) {
  const c = {
    ...DEFAULT_CONTRACT,
    ...partial,
    stroke: { ...DEFAULT_CONTRACT.stroke, ...(partial.stroke ?? {}) },
    liveArea: { ...DEFAULT_CONTRACT.liveArea, ...(partial.liveArea ?? {}) },
  }
  if (c.grid !== 24) throw new Error(`contract: grid ${c.grid} is not supported (24 only)`)
  if (!(c.stroke.width > 0)) throw new Error('contract: stroke.width must be positive')
  if (!/^data-[a-z][a-z0-9-]*$/.test(c.toneAttribute)) throw new Error(`contract: toneAttribute "${c.toneAttribute}" must be a data-* attribute`)
  if (!/^[a-z]+$/.test(c.accentLayerPrefix)) throw new Error('contract: accentLayerPrefix must be lowercase letters')
  if (!Number.isInteger(c.maxMasterBytes) || c.maxMasterBytes <= 0) throw new Error('contract: maxMasterBytes must be a positive integer')
  return c
}

// --- Parsing ------------------------------------------------------------------------

export function parseSvg(text, file = 'svg') {
  const fail = (msg) => { throw new IconError(`${file}: ${msg}`) }
  // Only a leading XML declaration is tolerated; any other processing instruction
  // (xml-stylesheet in particular) is refused rather than silently dropped.
  const src = text.replace(/^﻿?\s*<\?xml\s[^?>]*\?>/, '').replace(/<!--[\s\S]*?-->/g, '').trim()
  if (/<\?/.test(src)) fail('processing instructions are not allowed (only a leading XML declaration)')
  if (/<!DOCTYPE|<!ENTITY|<!\[CDATA\[/i.test(src)) fail('DOCTYPE, entity or CDATA is not allowed')
  const tokens = [...src.matchAll(TAG)]
  const rest = src.replace(TAG, '').trim()
  if (rest) fail(`unrecognized content: "${rest.slice(0, 40)}"`)
  const attrs = (raw) => {
    const out = {}
    for (const m of raw.matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) {
      if (Object.hasOwn(out, m[1])) fail(`duplicate attribute ${m[1]}`)
      // Character references would let a value hide what the checks below look for.
      if (/[&<]/.test(m[2] ?? m[3])) fail(`character reference or markup in attribute ${m[1]}`)
      out[m[1]] = m[2] ?? m[3]
    }
    return out
  }
  const stack = []
  let root = null
  for (const [, closing, tag, raw, selfClosing] of tokens) {
    if (closing) {
      const open = stack.pop()
      if (!open || open.tag !== tag) fail(`unbalanced </${tag}>`)
      continue
    }
    const node = { tag, attrs: attrs(raw), children: [] }
    if (!root) {
      if (tag !== 'svg') fail('the root element must be <svg>')
      root = node
    } else {
      if (!stack.length) fail(`<${tag}> outside the root <svg>`)
      stack[stack.length - 1].children.push(node)
    }
    if (!selfClosing) stack.push(node)
  }
  if (!root) fail('no <svg> element')
  if (stack.length) fail(`unclosed <${stack[stack.length - 1].tag}>`)
  return root
}

// --- Simple shapes to paths (circles as two half arcs) -------------------------------

const f = (v) => Number(v ?? 0)
function shapeToPath(node, fail) {
  const a = node.attrs
  switch (node.tag) {
    case 'path':
      if (typeof a.d !== 'string' || !a.d.trim()) fail('<path> without a d attribute')
      return a.d
    case 'rect': {
      const x = f(a.x), y = f(a.y), w = f(a.width), h = f(a.height)
      let rx = a.rx !== undefined ? f(a.rx) : a.ry !== undefined ? f(a.ry) : 0
      let ry = a.ry !== undefined ? f(a.ry) : rx
      rx = Math.min(rx, w / 2); ry = Math.min(ry, h / 2)
      if (w <= 0 || h <= 0) fail('zero-sized rectangle')
      if (!rx || !ry) return `M${x} ${y}H${x + w}V${y + h}H${x}Z`
      return `M${x + rx} ${y}H${x + w - rx}A${rx} ${ry} 0 0 1 ${x + w} ${y + ry}V${y + h - ry}A${rx} ${ry} 0 0 1 ${x + w - rx} ${y + h}H${x + rx}A${rx} ${ry} 0 0 1 ${x} ${y + h - ry}V${y + ry}A${rx} ${ry} 0 0 1 ${x + rx} ${y}Z`
    }
    case 'circle': case 'ellipse': {
      const cx = f(a.cx), cy = f(a.cy)
      const rx = node.tag === 'circle' ? f(a.r) : f(a.rx), ry = node.tag === 'circle' ? f(a.r) : f(a.ry)
      if (rx <= 0 || ry <= 0) fail('zero-radius circle')
      return `M${cx - rx} ${cy}A${rx} ${ry} 0 1 0 ${cx + rx} ${cy}A${rx} ${ry} 0 1 0 ${cx - rx} ${cy}Z`
    }
    case 'line': return `M${f(a.x1)} ${f(a.y1)}L${f(a.x2)} ${f(a.y2)}`
    case 'polyline': case 'polygon': {
      const p = (a.points || '').trim().split(/[\s,]+/).map(Number)
      if (p.length < 4 || p.length % 2) fail(`${node.tag}: invalid points`)
      let d = `M${p[0]} ${p[1]}`
      for (let i = 2; i < p.length; i += 2) d += `L${p[i]} ${p[i + 1]}`
      return node.tag === 'polygon' ? `${d}Z` : d
    }
  }
  return null
}

// A single arc that comes (almost) back to its start renders badly on some engines
// (Android in particular): two half arcs are required.
function checkArcs(abs, fail) {
  let x = 0, y = 0
  for (const [c, ...a] of abs) {
    if (c === 'A') {
      const span = Math.hypot(a[5] - x, a[6] - y)
      if (a[3] === 1 && span < Math.min(Math.abs(a[0]), Math.abs(a[1])) * 0.5) fail('single, almost closed arc: draw two half arcs')
    }
    if (c === 'M' || c === 'L' || c === 'T') { x = a[0]; y = a[1] }
    else if (c === 'H') x = a[0]
    else if (c === 'V') y = a[0]
    else if (c === 'C') { x = a[4]; y = a[5] } else if (c === 'S' || c === 'Q') { x = a[2]; y = a[3] } else if (c === 'A') { x = a[5]; y = a[6] }
  }
}

const isPaint = (v) => v !== undefined && v !== 'none'
const isColor = (v) => /^(#[0-9a-fA-F]{3,8}|currentColor|black|white|rgb\([^)]*\))$/.test(v)
const fmt = (v) => (Math.round(v * 1000) / 1000).toString()

/**
 * Normalizes an SVG (design tool export or hand-written) into canonical layers.
 * Throws IconError at the first departure from the contract.
 * @returns {{ layers: Array<{d: string, paint: 'fill'|'stroke', tone?: 'accent', evenodd?: true, bounds: object, source: string}>, bounds: object, warnings: string[] }}
 */
export function normalize(text, file, contract = DEFAULT_CONTRACT) {
  const fail = (msg) => { throw new IconError(`${file}: ${msg}`) }
  const { grid, stroke, liveArea, maxMasterBytes, toneAttribute, accentLayerPrefix } = contract
  if (Buffer.byteLength(text) > maxMasterBytes * 2) fail(`delivered file too large (> ${maxMasterBytes * 2} bytes)`)
  const allowed = new Set([...BASE_ATTRS, toneAttribute])
  const accentId = new RegExp(`^${accentLayerPrefix}([-_]|$)`, 'i')
  const root = parseSvg(text, file)
  const vb = (root.attrs.viewBox || '').trim().split(/[\s,]+/).map(Number)
  if (vb.join(' ') !== `0 0 ${grid} ${grid}`) fail(`viewBox "${root.attrs.viewBox}": "0 0 ${grid} ${grid}" expected`)
  for (const k of ['width', 'height']) if (root.attrs[k] && !new RegExp(`^${grid}(px)?$`).test(root.attrs[k])) fail(`${k}="${root.attrs[k]}": ${grid} or absent`)
  const layers = []
  const visit = (node, inherited) => {
    for (const [k, v] of Object.entries(node.attrs)) {
      if (/^on/i.test(k)) fail(`event handler attribute ${k} is not allowed`)
      if (k === 'transform') fail('transform is not allowed: flatten it into the path')
      if (k === 'style' || k === 'class') fail(`${k} is not allowed: presentation attributes only`)
      if (k.includes('href')) fail('links are not allowed')
      if (/opacity/.test(k)) fail(`${k} is not allowed: use the accent marking`)
      if (!allowed.has(k)) fail(`attribute ${k} is not supported`)
      if (/url\(|javascript:|data:/i.test(v)) fail(`forbidden value in ${k}`)
    }
    if (CONTAINERS.has(node.tag)) {
      if (node.tag === 'svg' && node !== root) fail('nested <svg> is not allowed')
      const own = { ...inherited }
      for (const k of ['fill', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin', 'fill-rule', toneAttribute]) if (node.attrs[k] !== undefined) own[k] = node.attrs[k]
      if (node.tag === 'g' && accentId.test(node.attrs.id || '')) own[toneAttribute] = 'accent'
      for (const child of node.children) visit(child, own)
      return
    }
    if (!SHAPES.has(node.tag)) fail(`element <${node.tag}> is not allowed`)
    if (node.children.length) fail(`<${node.tag}> must not have children`)
    const a = { ...inherited, ...node.attrs }
    // SVG default fill (black) for every shape, polyline included; a line has no area.
    const fill = a.fill ?? (node.tag === 'line' ? 'none' : inherited.fill ?? '#000')
    const strokePaint = a.stroke
    const filled = isPaint(fill), stroked = isPaint(strokePaint)
    if (filled && !isColor(fill)) fail(`fill "${fill}" is not supported`)
    if (stroked && !isColor(strokePaint)) fail(`stroke "${strokePaint}" is not supported`)
    if (filled && stroked) fail(`<${node.tag}${a.id ? ` id="${a.id}"` : ''}> is both filled and stroked: split it into two paths`)
    if (!filled && !stroked) return // invisible shape: ignored
    if (stroked) {
      const w = Number(a['stroke-width'] ?? 1)
      if (Math.abs(w - stroke.width) > 1e-9) fail(`stroke width ${a['stroke-width'] ?? '(absent)'}: ${stroke.width} expected`)
      if (a['stroke-linecap'] && a['stroke-linecap'] !== stroke.linecap) fail(`stroke-linecap "${a['stroke-linecap']}": ${stroke.linecap} expected`)
      if (a['stroke-linejoin'] && a['stroke-linejoin'] !== stroke.linejoin) fail(`stroke-linejoin "${a['stroke-linejoin']}": ${stroke.linejoin} expected`)
    }
    if (a[toneAttribute] && a[toneAttribute] !== 'accent') fail(`${toneAttribute} "${a[toneAttribute]}": only "accent" exists`)
    const tone = a[toneAttribute] === 'accent' || accentId.test(node.attrs.id || '') ? 'accent' : undefined
    const d = shapeToPath(node, fail)
    const abs = absolutize(parsePath(d, fail))
    checkArcs(abs, fail)
    const b = bounds(abs)
    if (![b.minX, b.minY, b.maxX, b.maxY].every(Number.isFinite)) fail('geometry cannot be measured (non-finite coordinates)')
    const pad = stroked ? stroke.width / 2 : 0
    if (b.minX - pad < 0 || b.minY - pad < 0 || b.maxX + pad > grid || b.maxY + pad > grid) fail(`a path leaves the ${grid} x ${grid} grid`)
    layers.push({
      d: serialize(abs),
      paint: filled ? 'fill' : 'stroke',
      ...(tone ? { tone } : {}),
      ...(filled && a['fill-rule'] === 'evenodd' ? { evenodd: true } : {}),
      bounds: { minX: b.minX - pad, minY: b.minY - pad, maxX: b.maxX + pad, maxY: b.maxY + pad },
      source: node.tag,
    })
  }
  visit(root, {})
  if (!layers.length) fail('no visible path')
  const all = layers.reduce((acc, l) => ({
    minX: Math.min(acc.minX, l.bounds.minX), minY: Math.min(acc.minY, l.bounds.minY),
    maxX: Math.max(acc.maxX, l.bounds.maxX), maxY: Math.max(acc.maxY, l.bounds.maxY),
  }), { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity })
  const warnings = []
  const [lo, hi] = liveArea.optical
  if (all.minX < lo || all.minY < lo || all.maxX > hi || all.maxY > hi) warnings.push(`exceeds the optical area ${lo}..${hi}: ${fmt(all.minX)},${fmt(all.minY)} -> ${fmt(all.maxX)},${fmt(all.maxY)}`)
  return { layers, bounds: all, warnings }
}

/** Canonical master: fixed attribute order, currentColor, no identifiers, LF endings. */
export function masterSvg(layers, contract = DEFAULT_CONTRACT) {
  const { grid, stroke, maxMasterBytes, toneAttribute } = contract
  const body = layers.map((l) => {
    const tone = l.tone ? ` ${toneAttribute}="accent"` : ''
    if (l.paint === 'fill') return `  <path${tone} d="${l.d}" fill="currentColor"${l.evenodd ? ' fill-rule="evenodd"' : ''}/>`
    return `  <path${tone} d="${l.d}" stroke="currentColor" stroke-width="${stroke.width}" stroke-linecap="${stroke.linecap}" stroke-linejoin="${stroke.linejoin}"/>`
  }).join('\n')
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${grid} ${grid}" fill="none">\n${body}\n</svg>\n`
  const size = Buffer.byteLength(svg)
  if (size > maxMasterBytes) throw new IconError(`master too large (${size} bytes > ${maxMasterBytes})`)
  return svg
}

/** Layers without measurement data: the stable intermediate representation (IR). */
export function toNodes(layers) {
  return layers.map(({ d, paint, tone, evenodd }) => ({ d, paint, ...(tone ? { tone } : {}), ...(evenodd ? { evenodd } : {}) }))
}
