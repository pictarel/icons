// Framework snippets of the playground. They use only the public API of the
// packages (named root import for React and Vue, deep import for Svelte as its
// README recommends) and only the props the icon supports.
import { safeColor, safeSize } from './svg.mjs'

/** Props worth writing: defaults are omitted, unsupported ones are dropped. */
export function snippetProps({ size, color, accent, bold }, { accent: hasAccent, bold: boldAllowed }) {
  const props = []
  const s = safeSize(size)
  if (s !== 24) props.push(['size', s])
  const c = safeColor(color)
  if (c) props.push(['color', c])
  const a = safeColor(accent)
  if (a && hasAccent) props.push(['accent', a])
  if (bold && boldAllowed) props.push(['bold', true])
  return props
}

const jsx = (props) => props.map(([k, v]) => (v === true ? ` ${k}` : typeof v === 'number' ? ` ${k}={${v}}` : ` ${k}="${v}"`)).join('')
const vue = (props) => props.map(([k, v]) => (v === true ? ` ${k}` : typeof v === 'number' ? ` :${k}="${v}"` : ` ${k}="${v}"`)).join('')

export function snippet(framework, { name, component }, props) {
  switch (framework) {
    case 'react':
      return `import { ${component} } from '@pictarel/react'\n// one module: import ${component} from '@pictarel/react/registre/${name}'\n\nexport function Example() {\n  return <${component}${jsx(props)} />\n}\n`
    case 'vue':
      return `<script setup>\nimport { ${component} } from '@pictarel/vue'\n// one module: import ${component} from '@pictarel/vue/registre/${name}'\n</script>\n\n<template>\n  <${component}${vue(props)} />\n</template>\n`
    case 'svelte':
      return `<script>\n  import ${component} from '@pictarel/svelte/registre/${name}'\n</script>\n\n<${component}${jsx(props)} />\n`
    default:
      throw new Error(`unknown framework ${framework}`)
  }
}

/** Two lines to paste from the catalog: the import and the element. */
export function shortSnippet(framework, { name, component }, props) {
  switch (framework) {
    case 'react':
      return `import { ${component} } from '@pictarel/react'\n\n<${component}${jsx(props)} />\n`
    case 'vue':
      return `import { ${component} } from '@pictarel/vue'\n\n<${component}${vue(props)} />\n`
    case 'svelte':
      return `import ${component} from '@pictarel/svelte/registre/${name}'\n\n<${component}${jsx(props)} />\n`
    default:
      throw new Error(`unknown framework ${framework}`)
  }
}
