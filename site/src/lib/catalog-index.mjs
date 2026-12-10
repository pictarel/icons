// Search index of the catalog and its ranking. Pure functions, shared by the build
// (to write data/catalog.json), the browser (to search) and the unit tests.

export const KINDS = ['default', 'filled', 'signal', 'mirror']
export const kindOf = (icon) => (icon.derived ? 'mirror' : icon.variant === 'default' ? 'default' : icon.variant)

/** Catalog order: family order of the catalog, then concept, default drawing first. */
export function catalogOrder(icons, familyIds) {
  const rank = new Map((familyIds ?? [...new Set(icons.map((i) => i.family))]).map((f, i) => [f, i]))
  const kindRank = (i) => KINDS.indexOf(kindOf(i))
  return [...icons].sort((a, b) =>
    (rank.get(a.family) ?? 99) - (rank.get(b.family) ?? 99) ||
    (a.derived?.from ?? a.concept).localeCompare(b.derived?.from ?? b.concept) ||
    kindRank(a) - kindRank(b) ||
    a.name.localeCompare(b.name))
}

/** Lowercase, accents removed, punctuation as spaces: "Rôle-based" -> "role based". */
export function normalize(text) {
  return String(text ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
    .replace(/[’'`]/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim()
}

/**
 * Compact index: no geometry. One row per icon:
 * [name, familyIndex, kind, flags, labelEn, labelFr, meaningEn, meaningFr, termsEn, termsFr, related]
 * flags: 1 bold allowed, 2 accent layers. terms: keywords and synonyms, deduplicated.
 */
export function buildIndex({ icons, families, version, contract }) {
  const famIndex = new Map(families.map((f, i) => [f.id, i]))
  const terms = (i, loc) => [...new Set([...(i.keywords?.[loc] ?? []), ...(i.synonyms?.[loc] ?? [])])].join('|')
  return {
    schema: 'pictarel.portal-index/1',
    version,
    contract,
    families: families.map((f) => [f.id, f.labels.en, f.labels.fr]),
    icons: catalogOrder(icons, families.map((f) => f.id)).map((i) => [
      i.name,
      famIndex.get(i.family),
      KINDS.indexOf(kindOf(i)),
      (i.bold ? 1 : 0) | (i.accent ? 2 : 0),
      i.labels.en,
      i.labels.fr,
      i.meaning.en,
      i.meaning.fr,
      terms(i, 'en'),
      terms(i, 'fr'),
      [i.concept, ...(i.related ?? [])].join('|'),
    ]),
  }
}

/** Prepares the rows of an index for fast repeated queries. */
export function prepare(index) {
  return index.icons.map((row, order) => {
    const [name, fam, kind, flags, labelEn, labelFr, meaningEn, meaningFr, termsEn, termsFr, related] = row
    const [concept, ...neighbors] = related.split('|')
    const family = index.families[fam]
    const nameN = normalize(name)
    const labels = [normalize(labelEn), normalize(labelFr)]
    const termList = [...termsEn.split('|'), ...termsFr.split('|')].filter(Boolean).map(normalize)
    return {
      name, order, kind, flags, family: family[0],
      nameN, conceptN: normalize(concept),
      labels,
      head: new Set(`${nameN} ${labels.join(' ')}`.split(' ')),
      termList,
      termWords: new Set(termList.join(' ').split(' ')),
      rest: ` ${normalize(`${meaningEn} ${meaningFr} ${family[1]} ${family[2]} ${neighbors.join(' ')}`)} `,
    }
  })
}

const startsAny = (words, w) => { for (const x of words) if (x.startsWith(w)) return true; return false }

/**
 * Score of one prepared row for a normalized query; 0 means no match.
 * Exact identifiers and labels first, then prefixes, terms, and full-text matches.
 */
export function score(row, q, words) {
  if (!q) return 1
  let s = 0
  if (row.nameN === q || row.conceptN === q) s = 1000
  else if (row.labels.includes(q)) s = 900
  else if (row.nameN.startsWith(q)) s = 700
  else if (row.labels.some((l) => l.startsWith(q))) s = 650
  else if (row.termList.includes(q)) s = 600
  else if (words.every((w) => startsAny(row.head, w))) s = 500
  else if (words.every((w) => startsAny(row.head, w) || startsAny(row.termWords, w))) s = 400
  else if (words.every((w) => startsAny(row.head, w) || startsAny(row.termWords, w) || row.rest.includes(` ${w}`))) s = 200
  else return 0
  // Default drawings before their variants at equal relevance.
  return s - (row.kind === 0 ? 0 : 1)
}

/**
 * Filters and ranks. Returns names in display order.
 * @param {ReturnType<typeof prepare>} rows
 * @param {{query?: string, family?: string, kind?: string}} filters
 */
export function search(rows, { query = '', family = '', kind = 'all' } = {}) {
  const q = normalize(query)
  const words = q ? q.split(' ') : []
  const out = []
  for (const row of rows) {
    if (family && row.family !== family) continue
    if (kind === 'bold' ? !(row.flags & 1) : kind !== 'all' && KINDS[row.kind] !== kind) continue
    const s = score(row, q, words)
    if (s > 0) out.push([s, row.order, row.name])
  }
  if (q) out.sort((a, b) => b[0] - a[0] || a[1] - b[1])
  return out.map((r) => r[2])
}
