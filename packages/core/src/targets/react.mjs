// @pictarel/react: one ES module per icon, a forwardRef component built by a tiny
// shared runtime. React 18.2+ and 19; server components need no "use client"
// (no hook, no state).
import { contractsSource, HEADER, layersLiteral, RUNTIME_FUNCTIONS } from './shared.mjs'

const runtime = (collections) => `${HEADER}import { createElement, forwardRef } from 'react'

${contractsSource(collections)}
const REACT_NAMES = { 'stroke-width': 'strokeWidth', 'stroke-linecap': 'strokeLinecap', 'stroke-linejoin': 'strokeLinejoin', 'fill-rule': 'fillRule' }

${RUNTIME_FUNCTIONS}
function reactAttributes(attrs, key) {
  const out = { key }
  for (const name in attrs) out[REACT_NAMES[name] ?? name] = attrs[name]
  return out
}

export function createIcon(displayName, collection, layers, flags) {
  const contract = CONTRACTS[collection]
  const viewBox = \`0 0 \${contract.grid} \${contract.grid}\`
  const Icon = forwardRef(function PictarelIcon({ size = 24, color, accent, bold, title, children, ...rest }, ref) {
    const heavy = bold === true && (flags & 1) !== 0
    const tint = (flags & 2) !== 0 ? accent : undefined
    const props = { xmlns: 'http://www.w3.org/2000/svg', width: size, height: size, viewBox, fill: 'none', ...a11yAttributes(title, rest), ...rest, ref }
    if (color != null) props.color = color
    return createElement('svg', props, layers.map((layer, i) => createElement('path', reactAttributes(layerAttributes(layer, contract, heavy, tint), i))), children)
  })
  Icon.displayName = displayName
  return Icon
}
`

const TYPES = `${HEADER}import type { ForwardRefExoticComponent, RefAttributes, SVGProps } from 'react'

export interface PictarelIconProps extends Omit<SVGProps<SVGSVGElement>, 'ref' | 'color'> {
  /** Width and height. Default 24. */
  size?: number | string
  /** Color of the icon; default currentColor (inherits the text color). */
  color?: string
  /** Color of the accent layers, for icons that have some. Default: same color as the icon. */
  accent?: string
  /** Accessible name. Without it (or aria-label / aria-labelledby) the icon is decorative and aria-hidden. */
  title?: string
}

export interface PictarelBoldIconProps extends PictarelIconProps {
  /** Heavier stroke weight, available only on the glyphs the collection allows. */
  bold?: boolean
}

export type PictarelIcon<P extends PictarelIconProps = PictarelIconProps> = ForwardRefExoticComponent<P & RefAttributes<SVGSVGElement>>
`

const RUNTIME_TYPES = `${HEADER}import type { PictarelIcon } from './types.js'
export declare function createIcon(displayName: string, collection: string, layers: ReadonlyArray<readonly [string, number]>, flags: number): PictarelIcon
`

export function reactTarget({ groups, defaultCollection }) {
  const out = new Map()
  out.set('runtime.js', runtime(groups.map((g) => g.collection)))
  out.set('runtime.d.ts', RUNTIME_TYPES)
  out.set('types.d.ts', TYPES)
  for (const { collection, icons } of groups) {
    const id = collection.id
    const barrel = []
    const barrelTypes = []
    for (const i of icons) {
      out.set(`${id}/${i.name}.js`, `${HEADER}import { createIcon } from '../runtime.js'\n\nexport default /* @__PURE__ */ createIcon(${JSON.stringify(i.component)}, ${JSON.stringify(id)}, ${layersLiteral(i.layers)}, ${i.flags})\n`)
      const props = i.flags & 1 ? 'PictarelBoldIconProps' : 'PictarelIconProps'
      out.set(`${id}/${i.name}.d.ts`, `${HEADER}import type { PictarelIcon, ${props} } from '../types.js'\n\ndeclare const ${i.component}: PictarelIcon<${props}>\nexport default ${i.component}\n`)
      barrel.push(`export { default as ${i.component} } from './${i.name}.js'`)
      barrelTypes.push(`export { default as ${i.component} } from './${i.name}.js'`)
    }
    out.set(`${id}/index.js`, `${HEADER}${barrel.join('\n')}\n`)
    out.set(`${id}/index.d.ts`, `${HEADER}export type { PictarelIcon, PictarelIconProps, PictarelBoldIconProps } from '../types.js'\n${barrelTypes.join('\n')}\n`)
  }
  out.set('index.js', `${HEADER}export * from './${defaultCollection}/index.js'\n`)
  out.set('index.d.ts', `${HEADER}export * from './${defaultCollection}/index.js'\n`)
  return out
}
