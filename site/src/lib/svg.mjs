// One renderer for the portal, on the server and in the browser. It paints the
// compact layers with layerAttributes from @pictarel/core, the function every
// framework package embeds, so a preview here is what a package renders.
// Inputs are normalized nodes (numbers and path commands only) and validated
// options: no markup from users ever reaches an SVG.
import { layerAttributes } from '../../../packages/core/src/targets/shared.mjs'

const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i
/** Colors accepted from the playground and the URL: #rgb or #rrggbb, else none. */
export const safeColor = (value) => (typeof value === 'string' && HEX.test(value.trim()) ? value.trim().toLowerCase() : undefined)
export const safeSize = (value, fallback = 24) => {
  const n = Number(value)
  return Number.isFinite(n) && n >= 8 && n <= 512 ? Math.round(n) : fallback
}

/**
 * Root and layer attributes of an icon.
 * @param {Array<[string, number]>} layers compact layers
 * @param {{grid:number,width:number,bold:number,cap:string,join:string,tone:string}} contract
 * @param {{size?:number, color?:string, accent?:string, bold?:boolean, boldAllowed?:boolean, label?:string, export?:boolean}} options
 */
export function iconParts(layers, contract, options = {}) {
  const size = safeSize(options.size)
  const color = safeColor(options.color)
  const tint = safeColor(options.accent)
  const heavy = Boolean(options.bold && options.boldAllowed)
  const root = {
    xmlns: 'http://www.w3.org/2000/svg',
    width: String(size),
    height: String(size),
    viewBox: `0 0 ${contract.grid} ${contract.grid}`,
    fill: 'none',
  }
  if (color) root.color = color
  if (!options.export) {
    if (options.label) Object.assign(root, { role: 'img', 'aria-label': options.label })
    else root['aria-hidden'] = 'true'
    root.focusable = 'false'
  }
  const paths = layers.map((layer) => {
    const attrs = layerAttributes(layer, contract, heavy, tint)
    // layerAttributes returns d first; keep the master's order: tone, d, paint.
    const { d, ...rest } = attrs
    const out = {}
    if (rest[contract.tone]) out[contract.tone] = rest[contract.tone]
    out.d = d
    for (const [k, v] of Object.entries(rest)) if (k !== contract.tone) out[k] = String(v)
    return out
  })
  return { root, paths }
}

const escape = (v) => String(v).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')
const attrs = (o) => Object.entries(o).map(([k, v]) => ` ${k}="${escape(v)}"`).join('')

/** SVG markup. `pretty` gives one layer per line, like the masters. */
export function svgString(layers, contract, options = {}, extra = {}) {
  const { root, paths } = iconParts(layers, contract, options)
  const nl = options.pretty ? '\n' : ''
  const indent = options.pretty ? '  ' : ''
  return `<svg${attrs({ ...root, ...extra })}>${nl}${paths.map((p) => `${indent}<path${attrs(p)}/>`).join(nl)}${nl}</svg>${options.pretty ? '\n' : ''}`
}

/** JSON safe to embed in a <script type="application/json"> element. */
export const jsonForScript = (value) => JSON.stringify(value).replace(/[<\u2028\u2029]/g, (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`)

/** SVG element, built with DOM APIs (no innerHTML). Browser only. */
export function svgElement(layers, contract, options = {}, extra = {}) {
  const NS = 'http://www.w3.org/2000/svg'
  const { root, paths } = iconParts(layers, contract, options)
  const svg = document.createElementNS(NS, 'svg')
  for (const [k, v] of Object.entries({ ...root, ...extra })) if (k !== 'xmlns') svg.setAttribute(k, v)
  for (const p of paths) {
    const path = document.createElementNS(NS, 'path')
    for (const [k, v] of Object.entries(p)) path.setAttribute(k, v)
    svg.appendChild(path)
  }
  return svg
}
