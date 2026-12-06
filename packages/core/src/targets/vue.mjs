// @pictarel/vue: one ES module per icon, a render-function component (no SFC, no
// compiler needed by consumers). Vue 3.3+; SSR and hydration safe (no ids, no state).
import { contractsSource, HEADER, layersLiteral, RUNTIME_FUNCTIONS } from './shared.mjs'

const runtime = (collections) => `${HEADER}import { defineComponent, h } from 'vue'

${contractsSource(collections)}
${RUNTIME_FUNCTIONS}
export function createIcon(name, collection, layers, flags) {
  const contract = CONTRACTS[collection]
  const viewBox = \`0 0 \${contract.grid} \${contract.grid}\`
  return defineComponent({
    name,
    props: {
      size: { type: [Number, String], default: 24 },
      color: { type: String, default: undefined },
      accent: { type: String, default: undefined },
      bold: { type: Boolean, default: false },
      title: { type: String, default: undefined },
    },
    setup(props, { attrs, slots }) {
      return () => {
        const heavy = props.bold && (flags & 1) !== 0
        const tint = (flags & 2) !== 0 ? props.accent : undefined
        const root = { xmlns: 'http://www.w3.org/2000/svg', width: props.size, height: props.size, viewBox, fill: 'none', ...a11yAttributes(props.title, attrs) }
        if (props.color != null) root.color = props.color
        const paths = layers.map((layer) => h('path', layerAttributes(layer, contract, heavy, tint)))
        return h('svg', root, slots.default ? [...paths, ...slots.default()] : paths)
      }
    },
  })
}
`

const TYPES = `${HEADER}import type { DefineComponent, SVGAttributes } from 'vue'

/** Icon props; other SVG attributes (class, style, aria-*, data-*, listeners) fall through to the root <svg>. */
export interface PictarelIconProps extends Omit<SVGAttributes, 'color'> {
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

export type PictarelIcon<P extends PictarelIconProps = PictarelIconProps> = DefineComponent<P>
`

const RUNTIME_TYPES = `${HEADER}import type { PictarelIcon } from './types.js'
export declare function createIcon(name: string, collection: string, layers: ReadonlyArray<readonly [string, number]>, flags: number): PictarelIcon
`

export function vueTarget({ groups, defaultCollection }) {
  const out = new Map()
  out.set('runtime.js', runtime(groups.map((g) => g.collection)))
  out.set('runtime.d.ts', RUNTIME_TYPES)
  out.set('types.d.ts', TYPES)
  for (const { collection, icons } of groups) {
    const id = collection.id
    const barrel = []
    for (const i of icons) {
      out.set(`${id}/${i.name}.js`, `${HEADER}import { createIcon } from '../runtime.js'\n\nexport default /* @__PURE__ */ createIcon(${JSON.stringify(i.component)}, ${JSON.stringify(id)}, ${layersLiteral(i.layers)}, ${i.flags})\n`)
      const props = i.flags & 1 ? 'PictarelBoldIconProps' : 'PictarelIconProps'
      out.set(`${id}/${i.name}.d.ts`, `${HEADER}import type { PictarelIcon, ${props} } from '../types.js'\n\ndeclare const ${i.component}: PictarelIcon<${props}>\nexport default ${i.component}\n`)
      barrel.push(`export { default as ${i.component} } from './${i.name}.js'`)
    }
    out.set(`${id}/index.js`, `${HEADER}${barrel.join('\n')}\n`)
    out.set(`${id}/index.d.ts`, `${HEADER}export type { PictarelIcon, PictarelIconProps, PictarelBoldIconProps } from '../types.js'\n${barrel.join('\n')}\n`)
  }
  out.set('index.js', `${HEADER}export * from './${defaultCollection}/index.js'\n`)
  out.set('index.d.ts', `${HEADER}export * from './${defaultCollection}/index.js'\n`)
  return out
}
