#!/usr/bin/env node
// Classifies the raw resemblance measurement (resemblance.mjs) into cases for review.
//
//   node tools/review/resemblance-report.mjs <resemblance.json> [--out <summary.json>]
//
// A score is the Dice overlap of two 32 px renders (1 px tolerance). The classes say
// where to look, never whether a drawing is original or copied:
//   convention   several libraries draw nearly the same shape: the symbol itself
//   near         one library is almost pixel-identical: review first
//   marked       one library is clearly closer than all others: review
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

// Calibrated on the 2026-12-10 run (1,250 icons, nine libraries): the best score per
// library has a median of 0.83, a 90th percentile of 0.91 and a 99th of 0.97. Thin
// strokes at 32 px with a 1 px tolerance overlap a lot by construction, so only the
// upper tail means anything.
export const THRESHOLDS = {
  near: 0.97, // about the 99th percentile: almost the same pixels
  close: 0.93, // above the 90th percentile: same shape, details differ
  convention_libraries: 3, // this many libraries at or above `close`: a shared convention
  margin: 0.05, // `marked`: the closest library leads the second by at least this much
}

const quantile = (sorted, q) => sorted[Math.min(sorted.length - 1, Math.floor(q * sorted.length))]

/** One classified row per measured icon (shared by the summary and the before/after comparison). */
export function rowsOf(raw, t = THRESHOLDS) {
  return raw.icons.filter((i) => i.best).map((i) => {
    const matches = Object.entries(i.best).map(([library, m]) => ({ library, icon: m.name, score: m.score }))
      .sort((a, b) => b.score - a.score || (a.library < b.library ? -1 : 1))
    const top = matches[0]?.score ?? 0
    const second = matches[1]?.score ?? 0
    const closeLibs = matches.filter((m) => m.score >= t.close).length
    const category = closeLibs >= t.convention_libraries ? 'convention'
      : top >= t.near ? 'near'
        : top >= t.close && top - second >= t.margin ? 'marked'
          : top >= t.close ? 'close'
            : 'distinct'
    return { name: i.name, category, top, second, close_libraries: closeLibs, matches: matches.filter((m) => m.score >= t.close).slice(0, 4) }
  })
}

export function classify(raw, t = THRESHOLDS) {
  const lib = (id) => raw.references.find((r) => r.id === id)
  const rows = rowsOf(raw, t)
  const tops = rows.map((r) => r.top).sort((a, b) => a - b)
  const count = (c) => rows.filter((r) => r.category === c).length
  return {
    schema: 'pictarel.resemblance-summary/1',
    method: raw.method,
    thresholds: t,
    references: raw.references.map((r) => ({ ...r, license: lib(r.id).license })),
    registre_sha256: raw.registre_sha256,
    measured: rows.length,
    unrendered: raw.icons.filter((i) => i.error).map((i) => i.name),
    distribution: Object.fromEntries([0.1, 0.25, 0.5, 0.75, 0.9, 0.99].map((q) => [`p${q * 100}`, quantile(tops, q)])),
    counts: { convention: count('convention'), near: count('near'), marked: count('marked'), close: count('close'), distinct: count('distinct') },
    review: rows.filter((r) => r.category === 'near' || r.category === 'marked')
      .sort((a, b) => b.top - a.top || (a.name < b.name ? -1 : 1))
      .map(({ name, category, top, second, matches }) => ({ name, category, top, second, matches })),
    conventions: rows.filter((r) => r.category === 'convention').map((r) => r.name).sort(),
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const [input] = process.argv.slice(2)
  const i = process.argv.indexOf('--out')
  if (!input) { console.error('usage: resemblance-report.mjs <resemblance.json> [--out <summary.json>]'); process.exit(2) }
  const summary = classify(JSON.parse(readFileSync(input, 'utf8')))
  const text = `${JSON.stringify(summary, null, 2)}\n`
  if (i > 0) writeFileSync(process.argv[i + 1], text)
  else process.stdout.write(text)
  console.error(`measured ${summary.measured}: ${JSON.stringify(summary.counts)}; distribution of best scores ${JSON.stringify(summary.distribution)}`)
}
