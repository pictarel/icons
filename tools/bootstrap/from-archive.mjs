#!/usr/bin/env node
// One-time, reproducible bootstrap of the Registre collection from the reviewed
// design archive (Pictarel-Registre-1250-Review.zip, extracted) and the historical
// Kadryza Icons provenance records of lots 1 to 3.
//
//   node tools/bootstrap/from-archive.mjs --archive <extracted dir> --archive-sha256 <hex>
//        --legacy-provenance <dir with lot-1.json lot-2.json lot-3.json> [--check]
//
// It never copies the archive as is. It selects the masters, the semantic fields of
// each concept and the fingerprints; review material, screenshots, tool copies and
// working notes stay out of the repository. Before writing, it verifies:
//   - every line of the archive SHA256SUMS, and every per-lot SHA256SUMS entry of a master;
//   - every manifest fingerprint against the delivered bytes;
//   - every master is canonical once normalized to LF (contract normalizer);
//   - the legacy provenance fingerprints of lots 1 to 3 equal the LF masters;
//   - equivalence: the catalog rebuilt from the new layout matches the archive catalog.
// --check writes nothing and fails if the repository differs from what it would write.
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { masterSvg, normalize } from '../../packages/core/src/contract.mjs'
import { json, lf, sha256 } from '../../packages/core/src/hash.mjs'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..')
const args = process.argv.slice(2)
const opt = (n) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : undefined }
const archive = opt('--archive')
const archiveSha = opt('--archive-sha256')
const legacy = opt('--legacy-provenance')
const check = args.includes('--check')
if (!archive || !legacy || !/^[0-9a-f]{64}$/.test(archiveSha ?? '')) {
  console.error('usage: node tools/bootstrap/from-archive.mjs --archive <dir> --archive-sha256 <hex> --legacy-provenance <dir> [--check]')
  process.exit(2)
}
const ARCHIVE_NAME = 'Pictarel-Registre-1250-Review.zip'
const DELIVERY = '1250-review'
const DECISION_DATE = '2026-12-06'
const fail = (m) => { console.error(`bootstrap refused: ${m}`); process.exit(1) }
const readJson = (p) => JSON.parse(readFileSync(p, 'utf8'))

// --- 1. Archive integrity ----------------------------------------------------------
const sums = readFileSync(join(archive, 'SHA256SUMS'), 'utf8').trim().split('\n')
for (const line of sums) {
  const m = /^([0-9a-f]{64}) [ *](.+)$/.exec(line.trim())
  if (!m) fail(`SHA256SUMS: unreadable line "${line}"`)
  if (sha256(readFileSync(join(archive, m[2]))) !== m[1]) fail(`SHA256SUMS: ${m[2]} does not match`)
}
const aCatalog = readJson(join(archive, 'catalog.json'))
const aManifest = readJson(join(archive, 'manifest.json'))
const svgFiles = readdirSync(join(archive, 'svg')).filter((f) => f.endsWith('.svg')).sort()
if (aManifest.count !== svgFiles.length || aManifest.files.length !== svgFiles.length) fail('manifest count differs from svg/')
const delivered = new Map()
for (const e of aManifest.files) {
  const raw = readFileSync(join(archive, 'svg', e.file))
  if (sha256(raw) !== e.sha256) fail(`manifest fingerprint differs for ${e.file}`)
  delivered.set(e.file, { raw, entry: e })
}
// Per-lot SHA256SUMS (autonomous deliveries) must agree for every master they list.
let lotSums = 0
const revue = join(archive, 'revue')
for (const d of readdirSync(revue).filter((n) => /^OS-\d\d$/.test(n))) {
  const p = join(revue, d, 'SHA256SUMS')
  if (!existsSync(p)) continue
  for (const line of readFileSync(p, 'utf8').trim().split('\n')) {
    const m = /^([0-9a-f]{64}) [ *]svg\/(.+\.svg)$/.exec(line.trim())
    if (!m) continue
    if (!delivered.has(m[2])) fail(`${d}/SHA256SUMS lists ${m[2]}, absent from svg/`)
    if (sha256(delivered.get(m[2]).raw) !== m[1]) fail(`${d}/SHA256SUMS differs for ${m[2]}`)
    lotSums++
  }
}
const lotArchives = readJson(join(revue, 'empreintes-archives-autonomes.json'))

// --- 2. Legacy provenance (lots 1 to 3) ---------------------------------------------
const legacyLots = ['lot-1', 'lot-2', 'lot-3'].map((l) => readJson(join(legacy, `${l}.json`)))
const legacyLotOf = new Map()
for (const p of legacyLots) for (const e of p.files) legacyLotOf.set(e.file, { lot: p.lot, entry: e })

// --- 3. Masters: LF canonical form -------------------------------------------------
const masters = new Map()
for (const file of svgFiles) {
  const text = lf(delivered.get(file).raw.toString('utf8'))
  const { layers } = normalize(text, file)
  if (masterSvg(layers) !== text) fail(`${file} is not canonical`)
  masters.set(file, { text, layers })
  const old = legacyLotOf.get(file)
  if (old && old.entry.master_sha256 !== sha256(text)) fail(`${file}: legacy master fingerprint differs from the archive master`)
}
for (const f of legacyLotOf.keys()) if (!masters.has(f)) fail(`legacy master ${f} is missing from the archive`)

// --- 4. Catalog ---------------------------------------------------------------------
const FAMILY_EN = {
  core: 'Interface & navigation', finance: 'Finance & commerce', dev: 'Developer tools', infra: 'Infrastructure & cloud',
  security: 'Security & identity', communication: 'Communication & collaboration', files: 'Files & media', data: 'Data & analytics',
  devices: 'Devices & connectivity', access: 'Accessibility', ai: 'Artificial intelligence', design: 'Design & creation',
  media: 'Multimedia', edu: 'Education', science: 'Science & research', health: 'Health & care', transport: 'Transport & logistics',
  maps: 'Maps & cartography', energy: 'Environment & energy', industry: 'Industry & engineering', home: 'Smart home',
  work: 'Productivity', architecture: 'Architecture & construction', food: 'Food & cooking', agri: 'Agriculture',
  sport: 'Sport & activities', music: 'Music & sound', travel: 'Hospitality & travel', law: 'Law & administration',
  fashion: 'Fashion & clothing', electronics: 'Electronics', math: 'Mathematics', games: 'Games & entertainment',
  arts: 'Arts & heritage', people: 'Human resources', market: 'Marketing', events: 'Events & performances',
}
const families = Object.entries(aCatalog.families).map(([id, fr]) => {
  if (!FAMILY_EN[id]) fail(`family ${id} has no English label`)
  return { id, labels: { en: FAMILY_EN[id], fr } }
})
const conceptsByFamily = new Map(families.map((f) => [f.id, []]))
for (const c of aCatalog.active_concepts) {
  if (c.domain !== c.category) fail(`${c.id}: domain and category differ`)
  if (!conceptsByFamily.has(c.domain)) fail(`${c.id}: unknown family ${c.domain}`)
  conceptsByFamily.get(c.domain).push({
    id: c.id,
    labels: { en: c.label_en, fr: c.label_fr },
    meaning: { fr: c.meaning },
    usage: { fr: c.usage_fr },
    keywords: c.keywords,
    synonyms: c.synonyms,
    related: c.related,
    ...(c.subcategory ? { subcategory: c.subcategory } : {}),
    ...(c.relationships ? { relationships: c.relationships } : {}),
  })
}
// Identifiers kept out of Pictarel. Historical product-specific concepts: their former
// labels and descriptions are deliberately not reproduced.
const RESERVED = ['accessibility-service', 'balance-probe', 'battery-charging', 'battery-level', 'cloud-sync', 'gateway-device',
  'gateway-offline-phone', 'gateway-update-readiness', 'maintenance-wrench', 'qr-scan', 'sim-card', 'sim-dual-slot', 'stop-square', 'ussd-dialpad']
const policy = {
  schema: 'pictarel.policy/1',
  reserved: RESERVED.map((id) => ({ id, reason: 'Historical product-specific concept, archived before Pictarel. Not produced under this identifier; a generic concept needs a catalog decision first.' })),
  reactivations: [
    { id: 'share', date: DECISION_DATE, scope: 'Generic use: open the sharing options of an item. Reactivated for general-purpose interfaces; this does not reactivate any archived product-specific concept.' },
    { id: 'cloud-connected', date: DECISION_DATE, scope: 'Generic use: a cloud service connection is available. Reactivated for general-purpose interfaces; this does not reactivate any archived product-specific concept.' },
  ],
  homonyms: [
    { locale: 'fr', label: 'Fondu enchaîné', ids: ['audio-crossfade', 'cross-dissolve'], note: 'Audio crossfade and video cross-dissolve share the French term; families (music, media) and English labels disambiguate.' },
  ],
  close_pairs: [
    { ids: ['book-docs', 'book-open'], guidance: 'Silhouettes are close and say little about the exact function. book-docs opens reference documentation; book-open reads a chapter. When both commands appear together, keep their functional labels visible.' },
    { ids: ['shipment', 'truck'], guidance: 'shipment follows the routing of a physical order; truck tracks road freight. When both appear together, keep their functional labels visible.' },
  ],
}

// --- 5. Collection: drawings, lots, provenance ---------------------------------------
const lotOfFile = (file) => {
  if (legacyLotOf.has(file)) return legacyLotOf.get(file).lot
  const lot = delivered.get(file).entry.lot
  if (!/^os-\d\d$/.test(lot)) fail(`${file}: unexpected archive lot ${lot}`)
  return lot
}
const drawings = {}
for (const c of [...aCatalog.active_concepts].sort((a, b) => (a.id < b.id ? -1 : 1))) {
  const variants = {}
  for (const v of [...c.variants.independent_drawings].sort((a, b) => (a === 'default' ? -1 : b === 'default' ? 1 : a < b ? -1 : 1))) {
    const file = v === 'default' ? `${c.id}.svg` : `${c.id}--${v}.svg`
    if (!c.variants.files.includes(file)) fail(`${c.id}: ${file} missing from variants.files`)
    variants[v] = lotOfFile(file)
  }
  if (c.variants.files.length !== Object.keys(variants).length) fail(`${c.id}: files and drawings differ`)
  const g = c.variants.generated ?? {}
  const generated = {}
  if (g.accent) generated.accent = true
  if (g.bold) generated.bold = true
  if (g['css-pulse']) generated.pulse = true
  if (g.mirror) { if (g.mirror.axis !== 'x') fail(`${c.id}: mirror axis`); generated.mirror = { id: g.mirror.id } }
  for (const k of Object.keys(g)) if (!['accent', 'bold', 'css-pulse', 'mirror'].includes(k)) fail(`${c.id}: unknown generated variant ${k}`)
  drawings[c.id] = { variants, ...(Object.keys(generated).length ? { generated } : {}) }
}
// Archive lot labels must agree with the legacy split (1.1.0 = lots 1 and 2, 3a/3b = lot 3).
for (const [file, { lot }] of legacyLotOf) {
  const a = delivered.get(file).entry.lot
  if (!((a === '1.1.0' && (lot === 'lot-1' || lot === 'lot-2')) || (/^3[ab]$/.test(a) && lot === 'lot-3'))) fail(`${file}: archive lot ${a} vs legacy ${lot}`)
}
const OS_TITLES = [
  'Open-source extension 01', 'Open-source extension 02', 'Open-source extension 03', 'Open-source extension 04',
  'Advanced navigation and forms', 'Creative tools and media playback', 'Learning, laboratory and research',
  'Health, care pathways and equipment', 'Mobility and supply chain', 'Maps, weather and resources',
  'Engineering, buildings and smart home', 'Development, infrastructure and security', 'Artificial intelligence, data and visualization',
  'Teamwork, personal equipment and accessibility', 'Text editing and typesetting', 'Spreadsheets and cell operations',
  'Topologies, distributed systems and graphs', 'Statistical analysis and series tracking', 'Electronics and schematics',
  'Mathematics and geometry instruments', 'Cooking, service and food preparation', 'Building, plans and construction',
  'Accounting and business management', 'Instruments, stage and sound production', 'Compilation, testing and developer tools',
  'Identity, privacy and access governance', 'Model training and operations', 'Services, storage and observability',
  'Sport, training and active leisure', 'Agriculture, livestock and crop production', 'Hospitality and traveller services',
  'Administration, law and human resources', 'Clothing, textiles and accessories', 'Board games and play',
  'Vector operations and path finishing', 'Navigation, surveying and map reading', 'Astronomy, observation and space missions',
  'Museums, collections and heritage', 'Photography, set and editing', 'Events and venue operations',
  'Marketing, distribution and customer journey', 'Metrology, tooling and manufacturing', 'Ports, railways and terminals',
  'Water, power and heat networks',
]
const lots = [
  { id: 'lot-1', title: { en: 'Lot 1: product interface foundations' }, origin: 'Kadryza Icons 1.0.0 to 1.1.0 (historical name)' },
  { id: 'lot-2', title: { en: 'Lot 2: product interface extension' }, origin: 'Kadryza Icons 1.1.0 (historical name)' },
  { id: 'lot-3', title: { en: 'Lot 3: security, identity and state signals' }, origin: 'Kadryza Icons 1.2.0 (historical name)' },
  ...OS_TITLES.map((t, i) => ({ id: `os-${String(i + 1).padStart(2, '0')}`, title: { en: `OS-${String(i + 1).padStart(2, '0')}: ${t}` }, origin: `${ARCHIVE_NAME} (design review, December 2026)` })),
]
const collection = {
  schema: 'pictarel.collection/1',
  id: 'registre',
  name: 'Registre',
  status: 'active',
  coverage: 'complete',
  description: 'Precise line icons: 1.75 stroke on a 24 grid, square caps, round joins, small solid anchors that carry the meaning, optional accent layer.',
  contract: {
    grid: 24,
    stroke: { width: 1.75, linecap: 'square', linejoin: 'round' },
    liveArea: { target: [2, 22], optical: [1, 23] },
    maxMasterBytes: 2048,
    toneAttribute: 'data-kz-tone',
    accentLayerPrefix: 'accent',
    minGap: 1.75,
    anchorRadius: [0.4, 0.7],
    minRenderSize: 16,
  },
  variants: {
    drawn: {
      filled: { accent: false, description: 'Solid version of a status glyph, drawn as an independent master.' },
      signal: { accent: false, fill: false, renderStrokeWidth: 2.25, description: 'The sign alone, strokes only, rendered at 14 to 16 px with the 2.25 weight; color comes from the state.' },
    },
    generated: {
      accent: { description: 'Layers marked with the tone attribute take the accent color; monochrome stays legible.' },
      bold: { strokeWidth: 2.25, fill: false, description: 'Heavier weight computed for a few glyphs; strokes only.' },
      mirror: { axis: 'x', description: 'Exact horizontal mirror computed at build time; never drawn.' },
      pulse: { description: 'CSS animation of the accent layer, disabled under prefers-reduced-motion.' },
    },
  },
  lots,
}
const usedLots = new Set(Object.values(drawings).flatMap((d) => Object.values(d.variants)))
for (const l of usedLots) if (!lots.some((x) => x.id === l)) fail(`lot ${l} has no registration`)

const archiveRef = { source: ARCHIVE_NAME, sha256: archiveSha, result: 'masters byte-identical after LF normalization' }
const provenance = new Map()
for (const p of legacyLots) {
  const { lot, files, revisions, ...rest } = p
  provenance.set(lot, { schema: 'pictarel.provenance/1', collection: 'registre', lot, ...rest, recorded_by: 'Kadryza Icons 1.2.0 (historical name)', verified_against: [archiveRef], count: files.length, files, ...(revisions ? { revisions } : {}) })
}
const archiveOfLot = new Map()
for (const [name, sha] of Object.entries(lotArchives)) {
  const m = /(?:Lot|OS)-(\d+)\.zip$/.exec(name)
  if (!m) fail(`unreadable lot archive name ${name}`)
  archiveOfLot.set(`os-${m[1].padStart(2, '0')}`, { name, sha256: sha })
}
for (const lot of lots.filter((l) => l.id.startsWith('os-'))) {
  const files = svgFiles.filter((f) => lotOfFile(f) === lot.id).map((file) => {
    const { raw } = delivered.get(file)
    const { text, layers } = masters.get(file)
    return { file, source: ARCHIVE_NAME, delivery_version: DELIVERY, delivered_sha256: sha256(raw), master_sha256: sha256(text), master_bytes: Buffer.byteLength(text), layers: layers.length, accent_layers: layers.filter((l) => l.tone === 'accent').length }
  })
  provenance.set(lot.id, {
    schema: 'pictarel.provenance/1',
    collection: 'registre',
    lot: lot.id,
    last_import: { source: ARCHIVE_NAME, delivery_version: DELIVERY },
    archive: { name: ARCHIVE_NAME, sha256: archiveSha },
    ...(archiveOfLot.has(lot.id) ? { lot_archive: archiveOfLot.get(lot.id) } : {}),
    validated: 'strict lot validation: LOT COMPLETE (pictarel validate --strict)',
    count: files.length,
    files,
  })
}

// --- 6. Equivalence oracle: rebuild the archive catalog semantics --------------------
const rebuilt = new Map()
for (const [family, list] of conceptsByFamily) for (const c of list) rebuilt.set(c.id, { family, c })
let compared = 0
for (const a of aCatalog.active_concepts) {
  const r = rebuilt.get(a.id)
  if (!r) fail(`oracle: ${a.id} lost`)
  const d = drawings[a.id]
  const back = {
    id: a.id, label_fr: r.c.labels.fr, label_en: r.c.labels.en, domain: r.family, category: r.family, meaning: r.c.meaning.fr,
    usage_fr: r.c.usage.fr, keywords: r.c.keywords, synonyms: r.c.synonyms, related: r.c.related,
    ...(r.c.subcategory ? { subcategory: r.c.subcategory } : {}), ...(r.c.relationships ? { relationships: r.c.relationships } : {}),
  }
  for (const k of Object.keys(back)) if (JSON.stringify(back[k]) !== JSON.stringify(a[k])) fail(`oracle: ${a.id}.${k} differs`)
  const extra = Object.keys(a).filter((k) => !(k in back) && !['lot', 'variants'].includes(k))
  if (extra.length) fail(`oracle: ${a.id} has unmapped fields ${extra.join(', ')}`)
  const drawn = Object.keys(d.variants).sort()
  if (JSON.stringify(drawn) !== JSON.stringify([...a.variants.independent_drawings].sort())) fail(`oracle: ${a.id} drawn variants differ`)
  const g = a.variants.generated ?? {}
  const gd = d.generated ?? {}
  if (Boolean(g.accent) !== Boolean(gd.accent) || Boolean(g.bold) !== Boolean(gd.bold) || Boolean(g['css-pulse']) !== Boolean(gd.pulse) || (g.mirror?.id ?? null) !== (gd.mirror?.id ?? null)) fail(`oracle: ${a.id} generated variants differ`)
  compared++
}
if (rebuilt.size !== aCatalog.active_concepts.length) fail('oracle: concept count differs')

// --- 7. Write or compare ------------------------------------------------------------
const outputs = new Map()
outputs.set('catalog/families.json', json({ schema: 'pictarel.families/1', families }))
for (const [family, list] of conceptsByFamily) {
  list.sort((a, b) => (a.id < b.id ? -1 : 1))
  outputs.set(`catalog/concepts/${family}.json`, json({ schema: 'pictarel.concepts/1', family, concepts: list }))
}
outputs.set('catalog/policy.json', json(policy))
outputs.set('collections/registre/collection.json', json(collection))
outputs.set('collections/registre/drawings.json', json({ schema: 'pictarel.drawings/1', collection: 'registre', concepts: drawings }))
for (const [lot, p] of provenance) outputs.set(`collections/registre/provenance/${lot}.json`, json(p))
for (const [file, { text }] of masters) outputs.set(`collections/registre/svg/${file}`, text)

let differences = 0
for (const [rel, content] of outputs) {
  const target = join(ROOT, rel)
  if (check) {
    if (!existsSync(target) || lf(readFileSync(target, 'utf8')) !== content) { console.error(`differs: ${rel}`); differences++ }
  } else {
    mkdirSync(dirname(target), { recursive: true })
    writeFileSync(target, content)
  }
}
console.log(`archive: ${sums.length} SHA256SUMS lines, ${delivered.size} manifest fingerprints, ${lotSums} per-lot master fingerprints verified`)
console.log(`masters: ${masters.size} canonical (LF); legacy lots 1-3: ${legacyLotOf.size} fingerprints equal`)
console.log(`catalog: ${rebuilt.size} concepts in ${families.length} families; oracle: ${compared} concepts equivalent to the archive catalog`)
console.log(`collection registre: ${lots.length} lots, ${provenance.size} provenance records`)
if (check) {
  console.log(differences ? `CHECK FAILED: ${differences} file(s) differ` : 'CHECK OK: repository equals the bootstrap output')
  process.exit(differences ? 1 : 0)
}
console.log(`${outputs.size} files written. Next: npm run manifest && npm run check`)
