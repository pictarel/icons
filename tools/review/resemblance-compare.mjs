#!/usr/bin/env node
// Compares two raw resemblance measurements (resemblance.mjs) of the Registre, taken in
// the same environment (same Chromium, same reference packages, same parameters), and
// writes a Markdown report: classification counts, the icons whose master changed, the
// cases that enter or leave review, and every per-icon class change.
//
//   node tools/review/resemblance-compare.mjs <before.json> <after.json> [--out report.md] [--json out.json]
//
// It refuses to compare measurements whose method or references differ: the scores would
// not be comparable. Names and scores only; no reference drawing is copied.
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { classify, rowsOf } from './resemblance-report.mjs'

const REVIEW = new Set(['near', 'marked'])

export function compare(before, after) {
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)
  if (!same(before.method, after.method)) throw new Error('methods differ: the measurements are not comparable')
  const refs = (r) => r.references.map(({ id, pkg, version, icons }) => ({ id, pkg, version, icons }))
  if (!same(refs(before), refs(after))) throw new Error('reference libraries differ: the measurements are not comparable')
  const A = classify(before), B = classify(after)
  const rowsA = new Map(rowsOf(before).map((r) => [r.name, r])), rowsB = new Map(rowsOf(after).map((r) => [r.name, r]))
  const bestA = new Map(before.icons.map((i) => [i.name, i.best])), bestB = new Map(after.icons.map((i) => [i.name, i.best]))
  const changedMaster = [...bestB.keys()].filter((n) => bestA.has(n) && !same(bestA.get(n), bestB.get(n)))
  const classChanges = [...rowsB.values()].filter((r) => rowsA.get(r.name)?.category !== r.category)
    .map((r) => ({ name: r.name, before: rowsA.get(r.name)?.category ?? 'absent', after: r.category, top_before: rowsA.get(r.name)?.top ?? null, top_after: r.top }))
  const review = (rows) => new Set([...rows.values()].filter((r) => REVIEW.has(r.category)).map((r) => r.name))
  const reviewA = review(rowsA), reviewB = review(rowsB)
  return {
    registre_sha256: { before: before.registre_sha256, after: after.registre_sha256 },
    references: refs(after),
    counts: { before: A.counts, after: B.counts },
    changed: changedMaster.sort().map((n) => ({ name: n, before: rowsA.get(n), after: rowsB.get(n) })),
    entered_review: [...reviewB].filter((n) => !reviewA.has(n)).sort(),
    left_review: [...reviewA].filter((n) => !reviewB.has(n)).sort(),
    class_changes: classChanges.sort((a, b) => (a.name < b.name ? -1 : 1)),
  }
}

export function markdown(c, title = 'Resemblance: before and after') {
  const cats = ['convention', 'near', 'marked', 'close', 'distinct']
  const m = (r) => r ? `${r.category} ${r.top.toFixed(3)}${r.matches[0] ? ` (${r.matches[0].library} ${r.matches[0].icon})` : ''}` : '-'
  return [
    `# ${title}`, '',
    `Registre before \`${c.registre_sha256.before}\`, after \`${c.registre_sha256.after}\`.`,
    `References: ${c.references.map((r) => `${r.pkg}@${r.version} (${r.icons})`).join(', ')}.`, '',
    '| Class | Before | After |', '|---|---|---|',
    ...cats.map((k) => `| ${k} | ${c.counts.before[k] ?? 0} | ${c.counts.after[k] ?? 0} |`), '',
    '## Icons whose measurement changed', '',
    '| Icon | Before | After |', '|---|---|---|',
    ...c.changed.map((x) => `| \`${x.name}\` | ${m(x.before)} | ${m(x.after)} |`), '',
    `Entered review (near or marked): ${c.entered_review.length ? c.entered_review.map((n) => `\`${n}\``).join(', ') : 'none'}.`,
    `Left review: ${c.left_review.length ? c.left_review.map((n) => `\`${n}\``).join(', ') : 'none'}.`, '',
    '## Class changes', '',
    ...(c.class_changes.length ? ['| Icon | Before | After |', '|---|---|---|', ...c.class_changes.map((x) => `| \`${x.name}\` | ${x.before} ${x.top_before ?? ''} | ${x.after} ${x.top_after} |`)] : ['None.']),
    '',
  ].join('\n')
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2)
  const opt = (n) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : undefined }
  const [a, b] = args.filter((x, i) => !x.startsWith('--') && !['--out', '--json'].includes(args[i - 1]))
  if (!a || !b) { console.error('usage: resemblance-compare.mjs <before.json> <after.json> [--out report.md] [--json out.json]'); process.exit(2) }
  const c = compare(JSON.parse(readFileSync(a, 'utf8')), JSON.parse(readFileSync(b, 'utf8')))
  const md = markdown(c)
  if (opt('--out')) writeFileSync(opt('--out'), md); else process.stdout.write(md)
  if (opt('--json')) writeFileSync(opt('--json'), `${JSON.stringify(c, null, 1)}\n`)
}
