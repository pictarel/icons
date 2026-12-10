// Build-time data. Everything the portal shows comes from @pictarel/core: the same
// generator that writes packages/svg/dist (icons.json, nodes.json, families.json,
// masters). The site keeps no catalog of its own.
import { resolve } from 'node:path'
import { buildDistribution, encodeNodes, loadRegistry, renderContract } from '../../../packages/core/src/index.mjs'

// Bundled pages run from dist/.prerender: the repository root comes from the
// working directory (site/), never from the location of a bundled module.
export const REPO_ROOT = process.env.PICTAREL_REPO ?? resolve(process.cwd(), '..')
const registry = loadRegistry(REPO_ROOT)
const dist = buildDistribution(registry)
const read = (path) => {
  const text = dist.get(path)
  if (text === undefined) throw new Error(`distribution has no ${path}`)
  return JSON.parse(text)
}

export const COLLECTION = 'registre'
export const collection = registry.collections.get(COLLECTION)
export const contract = renderContract(collection)
export const svgContract = collection.contract
const iconsDoc = read(`${COLLECTION}/icons.json`)
const nodesDoc = read(`${COLLECTION}/nodes.json`)

export const version = iconsDoc.version
/** Families in catalog order, with their concept counts. */
export const families = read('families.json').families
export const familyById = new Map(families.map((f) => [f.id, f]))
/** Every icon of the collection: 1 250 masters and the generated mirrors. */
export const icons = iconsDoc.icons
export const byName = new Map(icons.map((i) => [i.name, i]))
export const masters = icons.filter((i) => !i.derived).length
export const policy = registry.catalog.policy
export const concepts = registry.catalog.concepts

/** Compact layers ([d, flags]) of one icon, as every framework package encodes them. */
export const layersOf = (name) => encodeNodes(nodesDoc.icons[name])
/** Exact bytes of the canonical master (or generated mirror) served as the download. */
export const masterOf = (name) => dist.get(`${COLLECTION}/svg/${name}.svg`)
/** Icon flags shared with the packages: 1 = bold allowed, 2 = has accent layers. */
export const flagsOf = (icon) => (icon.bold ? 1 : 0) | (icon.accent ? 2 : 0)

/** Every drawn or generated variant of a concept, default first. */
export function variantsOf(concept) {
  return icons.filter((i) => i.concept === concept || i.derived?.from === concept)
    .sort((a, b) => (a.variant === 'default' && !a.derived ? -1 : b.variant === 'default' && !b.derived ? 1 : a.name.localeCompare(b.name)))
}

/** Concepts documented as graphically close (catalog policy), for one concept. */
export function closeTo(concept) {
  return (policy.close_pairs ?? []).filter((p) => p.ids?.includes(concept)).map((p) => ({ id: p.ids.find((x) => x !== concept), guidance: p.guidance ?? '' }))
}

export const stats = {
  masters,
  icons: icons.length,
  mirrorNames: icons.filter((i) => i.derived).map((i) => i.name).sort(),
  concepts: concepts.size,
  families: families.length,
  accent: icons.filter((i) => i.accent).length,
  bold: icons.filter((i) => i.bold).length,
}
