// Markdown rendered on the portal includes repository documents that any pull request
// can change (CHANGELOG, CONTRIBUTING, guides). Raw HTML in them is reduced to inert
// markup: active or embedding elements are dropped, event handlers, inline styles and
// script-capable URLs are removed. Ordinary Markdown output is left untouched.
const DROP = new Set([
  'script', 'style', 'iframe', 'frame', 'frameset', 'object', 'embed', 'applet', 'link', 'meta', 'base',
  'form', 'input', 'button', 'select', 'textarea', 'option', 'template', 'svg', 'math', 'portal', 'noscript',
  'audio', 'video', 'source', 'track', 'canvas', 'dialog',
])
const URL_PROPS = new Set(['href', 'src', 'srcSet', 'action', 'formAction', 'poster', 'cite', 'data', 'xLinkHref'])
const SAFE_URL = /^(?:https?:|mailto:|#|\/|\.{0,2}\/|[^:/?#]*(?:[/?#]|$))/i

export function sanitizeUrl(value) {
  const v = String(value).replace(/[\u0000- \u007f]+/g, '')
  return SAFE_URL.test(v) ? value : null
}

export function sanitizeTree(tree) {
  const clean = (node) => {
    if (!node.children) return
    node.children = node.children.filter((child) => {
      if (child.type === 'raw') return false
      if (child.type !== 'element') return true
      if (DROP.has(child.tagName)) return false
      const props = child.properties ?? {}
      for (const key of Object.keys(props)) {
        if (/^on/i.test(key) || key === 'style') delete props[key]
        else if (URL_PROPS.has(key) && sanitizeUrl(props[key]) === null) delete props[key]
      }
      clean(child)
      return true
    })
  }
  clean(tree)
  return tree
}

export function sanitizeHtml() {
  return (tree) => { sanitizeTree(tree) }
}
