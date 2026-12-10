// Rehype plugin for repository Markdown rendered in the portal (CHANGELOG.md,
// CONTRIBUTING.md, docs/*.md). Relative links there point to files of the
// repository, not to pages: known documents map to their portal page, any other
// path goes to the repository itself. Absolute links, anchors and the portal's own
// documentation (site/src/content) are left alone.
import { dirname, relative, resolve, sep } from 'node:path'

// The site is built and tested from site/: the repository is its parent.
const REPO_ROOT = process.env.PICTAREL_REPO ?? resolve(process.cwd(), '..')
const SITE_ROOT = resolve(REPO_ROOT, 'site')
const PAGES = new Map([
  ['CHANGELOG.md', 'changelog/'],
  ['CONTRIBUTING.md', 'contribute/'],
  ['docs/svg-contract.md', 'guide/'],
  ['docs/icon-guide.md', 'contribute/'],
  ['docs/frameworks.md', 'docs/'],
])
export const REPOSITORY = 'https://github.com/pictarel/icons'

function visit(node, fn) {
  fn(node)
  for (const child of node.children ?? []) visit(child, fn)
}

/** Portal or repository URL of a link found in a repository file. Exported for tests. */
export function mapRepoLink(href, sourceFile, base) {
  if (/^(?:[a-z][a-z0-9+.-]*:|#|\/)/i.test(href)) return href
  const [path, hash] = href.split('#')
  const target = relative(REPO_ROOT, resolve(dirname(sourceFile), path)).split(sep).join('/')
  if (target.startsWith('..')) return href
  const anchor = hash ? `#${hash}` : ''
  const page = PAGES.get(target)
  return page ? `${base}${page}${anchor}` : `${REPOSITORY}/blob/main/${target}${anchor}`
}

export function rewriteRepoLinks() {
  const base = process.env.PICTAREL_BASE ?? '/icons/'
  return (tree, file) => {
    const source = file?.path ? resolve(file.path) : ''
    if (!source || source.startsWith(SITE_ROOT + sep) || !source.startsWith(REPO_ROOT + sep)) return
    visit(tree, (node) => {
      if (node.type !== 'element') return
      // The portal page owns the h1: repository headings move one level down.
      const level = /^h([1-5])$/.exec(node.tagName)
      if (level) node.tagName = `h${Number(level[1]) + 1}`
      if (node.tagName !== 'a') return
      const href = node.properties?.href
      if (typeof href === 'string') node.properties.href = mapRepoLink(href, source, base)
    })
  }
}
