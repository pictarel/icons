import assert from 'node:assert/strict'
import { test } from 'node:test'
import { DEFAULT_CONTRACT, IconError, masterSvg, normalize, resolveContract } from '../src/contract.mjs'
import { absolutize, mirrorX, parsePath, serialize } from '../src/path.mjs'

const S = 'stroke="currentColor" stroke-width="1.75" stroke-linecap="square" stroke-linejoin="round"'
const svg = (body, root = 'xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none"') => `<svg ${root}>${body}</svg>`
const ok = (body) => normalize(svg(body), 't.svg')
const refused = (body, pattern, root) => assert.throws(() => normalize(svg(body, root), 't.svg'), (e) => e instanceof IconError && pattern.test(e.message))

test('accepts a canonical master and is idempotent', () => {
  const { layers } = ok(`<path d="M4 12H20" ${S}/><circle cx="12" cy="12" r="2" fill="currentColor" data-kz-tone="accent"/>`)
  const master = masterSvg(layers)
  assert.equal(masterSvg(normalize(master, 'm.svg').layers), master)
  assert.equal(layers[1].tone, 'accent')
  assert.ok(master.endsWith('</svg>\n') && !master.includes('\r'))
})

test('converts simple shapes to paths, circles as two half arcs', () => {
  const { layers } = ok(`<rect x="4" y="4" width="16" height="16" rx="2" ${S}/><circle cx="12" cy="12" r="3" fill="currentColor"/><line x1="4" y1="4" x2="20" y2="20" ${S}/>`)
  assert.equal(layers.length, 3)
  assert.equal((layers[1].d.match(/A/g) || []).length, 2)
})

test('accent marking through an accent-* group id', () => {
  const { layers } = ok(`<g id="accent-dot"><circle cx="12" cy="12" r="2" fill="currentColor"/></g><path d="M4 4H20" ${S}/>`)
  assert.equal(layers[0].tone, 'accent')
  assert.equal(layers[1].tone, undefined)
})

test('security: refuses active content and external references', () => {
  refused('<script>alert(1)</script>', /unrecognized content/)
  refused('<script/>', /<script> is not allowed/)
  refused('<foreignObject width="10" height="10"></foreignObject>', /foreignObject/)
  refused('<style>path{fill:red}</style>', /unrecognized content/)
  refused('<style/>', /<style> is not allowed/)
  refused(`<path d="M4 4H20" ${S} onload="alert(1)"/>`, /event handler/)
  refused(`<path d="M4 4H20" ${S} ONCLICK="x"/>`, /event handler/)
  refused('<use href="#a"/>', /links are not allowed|<use>/)
  refused(`<path d="M4 4H20" ${S} xlink:href="x"/>`, /links are not allowed/)
  refused(`<path d="M4 4H20" stroke="url(#g)" stroke-width="1.75"/>`, /forbidden value|not supported/)
  refused(`<path d="M4 4H20" ${S} data-name="javascript:alert(1)"/>`, /forbidden value/)
  refused(`<path d="M4 4H20" ${S} data-name="data:text/html,x"/>`, /forbidden value/)
  refused(`<path d="M4 4H20" ${S} style="fill:red"/>`, /style is not allowed/)
  refused(`<path d="M4 4H20" ${S} class="x"/>`, /class is not allowed/)
  refused(`<path d="M4 4H20" ${S} transform="scale(2)"/>`, /transform/)
  refused(`<path d="M4 4H20" ${S} opacity=".5"/>`, /opacity/)
  refused(`<svg viewBox="0 0 24 24"><path d="M4 4H20" ${S}/></svg>`, /nested <svg>/)
  refused(`<image href="x.png"/>`, /links are not allowed|<image>/)
  refused(`<path d="M4 4H20" ${S} foo="1"/>`, /attribute foo is not supported/)
  refused(`<path d="M4 4H20" ${S} d="M1 1H2"/>`, /duplicate attribute/)
})

test('security: refuses DOCTYPE, entities and CDATA (XXE, billion laughs)', () => {
  for (const text of [
    `<!DOCTYPE svg [<!ENTITY x SYSTEM "file:///etc/passwd">]>${svg(`<path d="M4 4H20" ${S}/>`)}`,
    `<!ENTITY a "aaaa">${svg(`<path d="M4 4H20" ${S}/>`)}`,
    svg(`<![CDATA[<script>x</script>]]><path d="M4 4H20" ${S}/>`),
  ]) assert.throws(() => normalize(text, 't.svg'), /DOCTYPE, entity or CDATA/)
})

test('security: only a leading XML declaration; no other processing instruction or character reference', () => {
  const body = `<path d="M4 4H20" ${S}/>`
  assert.equal(normalize(`<?xml version="1.0" encoding="UTF-8"?>\n${svg(body)}`, 't.svg').layers.length, 1)
  assert.throws(() => normalize(`<?xml-stylesheet href="https://example.org/x.css"?>${svg(body)}`, 't.svg'), /processing instructions/)
  assert.throws(() => normalize(svg(`<?php echo 1 ?>${body}`), 't.svg'), /processing instructions/)
  assert.throws(() => normalize(`${svg(body)}<?xml version="1.0"?>`, 't.svg'), /processing instructions/)
  refused(`<path d="M4 4H20" ${S} data-name="&#106;avascript:x"/>`, /character reference/)
  refused(`<path d="M4 4H20" stroke="&#x75;rl(#a)" stroke-width="1.75"/>`, /character reference/)
  refused(`<path d="M4 4H20" ${S} data-name="a<b"/>`, /character reference or markup/)
})

test('refuses malformed documents', () => {
  assert.throws(() => normalize(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><g><path d="M4 4H20" ${S}/></svg>`, 't.svg'), /unbalanced|unclosed/)
  assert.throws(() => normalize('text only', 't.svg'), /unrecognized content|no <svg>/)
  assert.throws(() => normalize(`<g><path d="M4 4H20" ${S}/></g>`, 't.svg'), /root element must be <svg>/)
  refused(`<path d="M4 4H20" ${S}/>`, /viewBox/, 'xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"')
  refused(`<path d="M4 4H20" ${S}/>`, /width/, 'xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="48"')
  refused(`<path d="M4 4H20" ${S}/>`.repeat(200), /too large/)
})

test('enforces the Registre stroke contract', () => {
  refused('<path d="M4 4H20" stroke="currentColor" stroke-width="2"/>', /stroke width 2: 1.75 expected/)
  refused('<path d="M4 4H20" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/>', /linecap/)
  refused('<path d="M4 4H20" stroke="currentColor" stroke-width="1.75" stroke-linejoin="miter"/>', /linejoin/)
  refused('<path d="M4 4H20" stroke="currentColor" stroke-width="1.75" fill="currentColor"/>', /both filled and stroked/)
  refused(`<path d="M0 4H20" ${S}/>`, /leaves the 24 x 24 grid/)
  refused(`<path d="M4 4H20" ${S} data-kz-tone="primary"/>`, /only "accent" exists/)
  refused('<path d="M4 12A4 4 0 1 0 4.1 12" stroke="currentColor" stroke-width="1.75"/>', /two half arcs/)
  refused('<path d="" stroke="currentColor" stroke-width="1.75"/>', /without a d attribute/)
  refused('<path d="L4 4" stroke="currentColor" stroke-width="1.75"/>', /path without an initial command|starts with M/)
  refused('<path d="M4 4H20" fill="none" stroke="none"/>', /no visible path/)
})

test('warns, without refusing, outside the optical area', () => {
  const { warnings } = ok(`<path d="M1 12H20" ${S}/>`)
  assert.equal(warnings.length, 1)
})

test('contract is data: a collection can declare another profile', () => {
  const facetteLike = resolveContract({ stroke: { width: 1.5, linecap: 'round' }, toneAttribute: 'data-tone' })
  const text = svg('<path d="M4 4H20" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" data-tone="accent"/><path d="M4 8H20" stroke="currentColor" stroke-width="1.5"/>')
  const { layers } = normalize(text, 'f.svg', facetteLike)
  assert.equal(layers[0].tone, 'accent')
  assert.match(masterSvg(layers, facetteLike), /stroke-width="1.5" stroke-linecap="round"/)
  assert.throws(() => normalize(text, 'f.svg', DEFAULT_CONTRACT), /attribute data-tone is not supported/)
  assert.throws(() => normalize(text.replaceAll(' data-tone="accent"', ''), 'f.svg', DEFAULT_CONTRACT), /stroke width/)
  assert.throws(() => resolveContract({ toneAttribute: 'onload' }), /data-\* attribute/)
  assert.throws(() => resolveContract({ grid: 32 }), /grid 32/)
})

// The only shape a master can take once normalized: the security guarantee shipped to
// applications that inline it.
const CANONICAL = /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="0 0 24 24" fill="none">\n(  <path( data-kz-tone="accent")? d="[MLHVCSQTAZ0-9 .-]+" (fill="currentColor"( fill-rule="evenodd")?|stroke="currentColor" stroke-width="1\.75" stroke-linecap="square" stroke-linejoin="round")\/>\n)+<\/svg>\n$/

test('property: hostile mutations of real masters are refused or normalized to the canonical grammar', async () => {
  const { readdirSync, readFileSync } = await import('node:fs')
  const dir = new URL('../../../collections/registre/svg/', import.meta.url)
  const masters = readdirSync(dir).sort().slice(0, 120).map((f) => readFileSync(new URL(f, dir), 'utf8'))
  const payloads = [
    '<script>alert(1)</script>', '<script/>', ' onload="alert(1)"', ' href="javascript:alert(1)"', ' xlink:href="data:x"',
    '<!ENTITY x "y">', '<![CDATA[x]]>', '<?xml-stylesheet href="x"?>', '<foreignObject/>', ' style="fill:url(#a)"',
    '<use href="#a"/>', ' fill="url(#a)"', '<image href="x"/>', ' transform="scale(9)"', '<a href="x"><path d="M1 1H2"/></a>',
    ' data-name="&#106;s:"', '<!-- x -->', '<g>', '</g>', '<svg>', '"', "'", '>', '<', ' d="M0 0L999 999"', '\u0000',
  ]
  const r = rng(424242)
  let accepted = 0
  for (let i = 0; i < 3000; i++) {
    const m = masters[Math.floor(r() * masters.length)]
    const at = Math.floor(r() * m.length)
    const text = m.slice(0, at) + payloads[Math.floor(r() * payloads.length)] + m.slice(at)
    let result
    try { result = normalize(text, `m${i}.svg`) } catch (err) {
      assert.ok(err instanceof IconError, `case ${i}: non-contract error ${err?.constructor?.name}: ${err?.message}`)
      continue
    }
    let master
    try { master = masterSvg(result.layers) } catch (err) { assert.ok(err instanceof IconError); continue }
    accepted++
    assert.match(master, CANONICAL, `case ${i}: accepted output outside the canonical grammar`)
  }
  assert.ok(accepted > 0, 'the generator should also produce harmless mutations (comments)')
})

// Property-based checks with a seeded generator: no dependency, reproducible failures.
function rng(seed) {
  let s = seed >>> 0
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32 }
}
const coord = (r) => Math.round((3 + r() * 18) * 20) / 20

test('property: normalization is idempotent and mirroring twice is the identity', () => {
  const r = rng(20261206)
  for (let i = 0; i < 400; i++) {
    let d = `M${coord(r)} ${coord(r)}`
    const n = 1 + Math.floor(r() * 6)
    for (let k = 0; k < n; k++) {
      const pick = r()
      if (pick < 0.3) d += `L${coord(r)} ${coord(r)}`
      else if (pick < 0.45) d += `H${coord(r)}`
      else if (pick < 0.6) d += `V${coord(r)}`
      else if (pick < 0.8) d += `Q${coord(r)} ${coord(r)} ${coord(r)} ${coord(r)}`
      else d += `C${coord(r)} ${coord(r)} ${coord(r)} ${coord(r)} ${coord(r)} ${coord(r)}`
    }
    const { layers } = normalize(svg(`<path d="${d}" ${S}/>`), `p${i}.svg`)
    const master = masterSvg(layers)
    assert.equal(masterSvg(normalize(master, 'again.svg').layers), master, `seed case ${i}: ${d}`)
    const abs = absolutize(parsePath(layers[0].d, (m) => { throw new Error(m) }))
    assert.equal(serialize(mirrorX(mirrorX(abs))), serialize(abs), `mirror case ${i}`)
  }
})
