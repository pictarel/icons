// The README shows what the library really contains: artwork generated from the current
// masters, numbers and words read in the catalog, links and images that exist.
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import { REPO_ROOT, buildDistribution, componentName, loadRegistry } from '../../../packages/core/src/index.mjs'
import { ART_DIR, CHIPS, WALL, readmeArt, staleArt } from '../art.mjs'

const readme = readFileSync(join(REPO_ROOT, 'README.md'), 'utf8')
const dist = buildDistribution(loadRegistry(REPO_ROOT))
const { icons } = JSON.parse(dist.get('registre/icons.json'))
const { families } = JSON.parse(dist.get('families.json'))
const byName = new Map(icons.map((i) => [i.name, i]))
const en = (n) => n.toLocaleString('en-US')

test('the artwork is what the generator writes from the current masters', () => {
  assert.deepEqual(staleArt(), [], 'run: node tools/readme/art.mjs')
})

test('the artwork carries no script, no link, no font, and stops moving for reduced motion', () => {
  for (const [name, svg] of readmeArt()) {
    assert.doesNotMatch(svg, /<script|<foreignObject|href=|url\(|@import|font-family|<text/i, name)
    if (svg.includes('animation')) assert.match(svg, /prefers-reduced-motion:reduce\)\{\*\{animation:none/, name)
    assert.doesNotMatch(svg, /infinite/, `${name}: one entrance, never a loop`)
    assert.doesNotMatch(svg, /opacity/, `${name}: nothing starts hidden, any frame can be the one captured`)
  }
})

test('the wall shows two-ink icons, each once', () => {
  const names = Object.values(WALL).flat()
  assert.equal(new Set(names).size, names.length)
  assert.deepEqual(new Set(Object.values(WALL).map((r) => r.length)), new Set([12]))
  const twoInks = Object.entries(WALL).filter(([ink]) => ink !== 'one').flatMap(([, row]) => row)
  assert.deepEqual(twoInks.filter((n) => !byName.get(n)?.accent), [])
})

test('the numbers are those of the catalog', () => {
  assert.ok(readme.includes(`**${en(icons.length)} open-source icons`))
  assert.ok(readme.includes(`In ${en(icons.filter((i) => i.accent).length)} icons, a second one`))
  assert.ok(readme.includes(`the ${families.length} families`))
})

test('names, words and components are those of the catalog', () => {
  const rows = [...readme.matchAll(/^\| <img src="docs\/art\/icon-([a-z0-9-]+)\.svg"[^|]*\| `([^`]+)` \| ([^|]+) \| ([^|]+) \| ([^|]+) \|$/gm)]
  assert.deepEqual(rows.map((r) => r[1]).sort(), Object.keys(CHIPS).sort())
  for (const [, file, name, labelEn, labelFr, words] of rows) {
    const icon = byName.get(name)
    assert.equal(file, name)
    assert.deepEqual([labelEn, labelFr], [icon.labels.en, icon.labels.fr])
    const [wordEn, wordFr] = words.split(', ')
    assert.ok(icon.keywords.en.includes(wordEn) && icon.keywords.fr.includes(wordFr), `${name}: ${words}`)
  }
  assert.ok(byName.get('lock').keywords.en.includes('lock') && byName.get('lock').keywords.fr.includes('verrou'))
  assert.ok(readme.includes(`import { ${componentName('git-branch')} } from '@pictarel/react'`))
})

test('every image and link of the repository exists, and every image is used', () => {
  const headings = new Set([...readme.matchAll(/^#+ (.+)$/gm)].map((m) => m[1].toLowerCase().replace(/[^\p{L}\p{N} -]/gu, '').replaceAll(' ', '-')))
  const targets = [...readme.matchAll(/\]\(([^)\s]+)\)|(?:src|srcset)="([^"]+)"/g)].map((m) => m[1] ?? m[2])
  for (const target of targets) {
    if (target.startsWith('https://')) continue
    if (target.startsWith('#')) assert.ok(headings.has(target.slice(1)), target)
    else assert.ok(existsSync(join(REPO_ROOT, target)), target)
  }
  for (const name of readmeArt().keys()) assert.ok(targets.includes(`${ART_DIR}/${name}`), `${name} is not shown`)
  assert.equal([...readme.matchAll(/<img /g)].length, [...readme.matchAll(/<img [^>]*\balt="/g)].length, 'every image has an alt')
})
