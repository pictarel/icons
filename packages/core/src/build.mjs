// Deterministic generators. Same masters and catalog -> same bytes: sorted order,
// no timestamps, no environment input. Outputs are built in memory as a Map of
// relative path -> content, then written or compared.
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { masterSvg, normalize, toNodes } from './contract.mjs'
import { json, sha256 } from './hash.mjs'
import { absolutize, mirrorX, parsePath, serialize } from './path.mjs'
import { distributionVersion } from './registry.mjs'
import { reactTarget } from './targets/react.mjs'
import { ICON_ACCENT, ICON_BOLD, iconFlags, targetIcons } from './targets/shared.mjs'
import { svelteTarget } from './targets/svelte.mjs'
import { vueTarget } from './targets/vue.mjs'

/** Normalized nodes of every master of a collection, plus generated mirrors. */
export function collectionIcons(collection) {
  const icons = new Map()
  for (const [file, info] of [...collection.files].sort(([a], [b]) => (a < b ? -1 : 1))) {
    const raw = readFileSync(join(collection.svgDir, file))
    const { layers } = normalize(raw.toString('utf8'), file, collection.contract)
    icons.set(file.slice(0, -4), { ...info, file, nodes: toNodes(layers), master: raw.toString('utf8'), derived: null })
  }
  for (const [id, d] of [...collection.derived].sort(([a], [b]) => (a < b ? -1 : 1))) {
    const src = icons.get(d.from)
    const fail = (m) => { throw new Error(`${id}: ${m}`) }
    const nodes = src.nodes.map((l) => ({ ...l, d: serialize(mirrorX(absolutize(parsePath(l.d, fail)))) }))
    icons.set(id, { concept: d.from, variant: 'default', lot: src.lot, file: `${id}.svg`, nodes, master: masterSvg(nodes, collection.contract), derived: { kind: d.kind, from: d.from }, text: d.labels ? d : null })
  }
  return new Map([...icons].sort(([a], [b]) => (a < b ? -1 : 1)))
}

/** collections/<id>/manifest.json: one entry per master. Committed and drift-checked. */
export function manifestFor(collection, catalog) {
  const files = []
  for (const [file, info] of [...collection.files].sort(([a], [b]) => (a < b ? -1 : 1))) {
    const raw = readFileSync(join(collection.svgDir, file))
    const { layers } = normalize(raw.toString('utf8'), file, collection.contract)
    files.push({
      file,
      concept: info.concept,
      variant: info.variant,
      family: catalog.concepts.get(info.concept)?.family,
      lot: info.lot,
      bytes: raw.length,
      sha256: sha256(raw),
      layers: layers.length,
      accent_layers: layers.filter((l) => l.tone === 'accent').length,
    })
  }
  return json({ schema: 'pictarel.manifest/1', collection: collection.id, count: files.length, files })
}

function sprite(collection, icons) {
  const { stroke, grid, toneAttribute } = collection.contract
  const symbols = [...icons].map(([name, icon]) => {
    const paths = icon.nodes.map((l) => {
      const tone = l.tone ? ` ${toneAttribute}="accent"` : ''
      return l.paint === 'fill'
        ? `<path${tone} d="${l.d}" fill="currentColor"${l.evenodd ? ' fill-rule="evenodd"' : ''}/>`
        : `<path${tone} d="${l.d}" fill="none" stroke="currentColor" stroke-width="${stroke.width}" stroke-linecap="${stroke.linecap}" stroke-linejoin="${stroke.linejoin}"/>`
    }).join('')
    return `  <symbol id="pictarel-${collection.id}-${name}" viewBox="0 0 ${grid} ${grid}">${paths}</symbol>`
  })
  return `<svg xmlns="http://www.w3.org/2000/svg">\n${symbols.join('\n')}\n</svg>\n`
}

/**
 * Builds the SVG distribution (packages/svg/dist) for every active collection.
 * @returns {Map<string, string>} relative path -> content
 */
/** Concepts linked only because the drawings look alike (typed `visual-neighbour`). */
const lookalikesOf = (concept) => (concept.relationships ?? []).filter((r) => r.type === 'visual-neighbour').map((r) => r.target)
/** A link that is only visual: typed `visual-neighbour` and not also `compare`. */
const onlyLookalike = (concept, id) => lookalikesOf(concept).includes(id) && !(concept.relationships ?? []).some((r) => r.type === 'compare' && r.target === id)

export function buildDistribution(registry) {
  const version = distributionVersion(registry.root)
  const out = new Map()
  const { catalog } = registry
  const active = [...registry.collections.values()].filter((c) => c.meta.status === 'active')
  out.set('families.json', json({
    schema: 'pictarel.families/1',
    version,
    families: catalog.families.families.map((f) => ({ ...f, concepts: [...catalog.concepts.values()].filter((c) => c.family === f.id).length })),
  }))
  out.set('index.json', json({
    schema: 'pictarel.index/1',
    version,
    concepts: catalog.concepts.size,
    collections: active.map((c) => ({ id: c.id, name: c.meta.name, status: c.meta.status, icons: c.files.size + c.derived.size, masters: c.files.size })),
  }))
  for (const collection of active) {
    const icons = collectionIcons(collection)
    const base = collection.id
    for (const [name, icon] of icons) out.set(`${base}/svg/${name}.svg`, icon.master)
    out.set(`${base}/sprite.svg`, sprite(collection, icons))
    const { stroke, grid, toneAttribute } = collection.contract
    out.set(`${base}/nodes.json`, json({
      schema: 'pictarel.nodes/1',
      version,
      collection: base,
      contract: { grid, stroke, toneAttribute, boldStrokeWidth: collection.meta.variants?.generated?.bold?.strokeWidth ?? null },
      icons: Object.fromEntries([...icons].map(([name, icon]) => [name, icon.nodes])),
    }))
    out.set(`${base}/icons.json`, json({
      schema: 'pictarel.icons/1',
      version,
      collection: base,
      count: icons.size,
      icons: [...icons].map(([name, icon]) => {
        const concept = catalog.concepts.get(icon.concept)
        const flags = iconFlags(collection, name, icon)
        return {
          name,
          concept: icon.concept,
          variant: icon.variant,
          family: concept.family,
          // A generated mirror with text of its own does not borrow its source's wording.
          labels: (icon.text ?? concept).labels,
          meaning: (icon.text ?? concept).meaning,
          usage: (icon.text ?? concept).usage,
          keywords: icon.text ? icon.text.keywords ?? { en: [], fr: [] } : concept.keywords,
          synonyms: icon.text ? { en: [], fr: [] } : concept.synonyms,
          // Semantic neighbours only; concepts that merely look alike are listed apart.
          related: icon.text ? [icon.concept] : concept.related.filter((id) => !onlyLookalike(concept, id)),
          lookalikes: icon.text ? [] : lookalikesOf(concept),
          // Same capability flags as the framework packages: one rule for every distribution.
          accent: Boolean(flags & ICON_ACCENT),
          bold: Boolean(flags & ICON_BOLD),
          ...(icon.derived ? { derived: icon.derived } : {}),
          sha256: sha256(icon.master),
        }
      }),
    }))
  }
  return new Map([...out].sort(([a], [b]) => (a < b ? -1 : 1)))
}

/** packages/<pkg>/dist.sha256: fingerprint of every file of a package dist (drift guard). */
export function distLock(outputs) {
  return [...outputs].map(([path, content]) => `${sha256(content)}  ${path}`).join('\n') + '\n'
}

/** Collection exported at the root of framework packages; others get a subpath. */
export const DEFAULT_COLLECTION = 'registre'

/** Distribution packages, in a fixed order. */
export const PACKAGES = ['react', 'svelte', 'svg', 'vue']

/** Fingerprint file of a package. */
export const lockPath = (pkg) => `packages/${pkg}/dist.sha256`

const sorted = (m) => new Map([...m].sort(([a], [b]) => (a < b ? -1 : 1)))

/**
 * Every distribution package, generated from the same normalized icons: no
 * framework package carries geometry of its own.
 * @returns {Map<string, Map<string, string>>} package -> (dist path -> content)
 */
export function buildPackages(registry, packages = PACKAGES) {
  const active = [...registry.collections.values()].filter((c) => c.meta.status === 'active')
  if (!active.length) throw new Error('no active collection')
  const defaultCollection = active.some((c) => c.id === DEFAULT_COLLECTION) ? DEFAULT_COLLECTION : active[0].id
  let input
  const frameworks = () => (input ??= { groups: targetIcons(active, collectionIcons), defaultCollection })
  const targets = { react: () => sorted(reactTarget(frameworks())), svelte: () => sorted(svelteTarget(frameworks())), svg: () => buildDistribution(registry), vue: () => sorted(vueTarget(frameworks())) }
  return new Map(PACKAGES.filter((p) => packages.includes(p)).map((p) => [p, targets[p]()]))
}

/** Distribution packages present in a repository (packages/<pkg>/package.json exists). */
export const presentPackages = (root) => PACKAGES.filter((p) => existsSync(join(root, 'packages', p, 'package.json')))
