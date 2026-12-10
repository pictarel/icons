#!/usr/bin/env node
// Measures the built portal in a real Chromium: transferred bytes by type on the
// first load, JavaScript before interaction, LCP and CLS, time to the first search
// result, plus raw and compressed sizes of the data files. Prints JSON and a table.
// Usage: node scripts/measure.mjs [--url http://localhost:4321/icons/] [--runs 5]
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { brotliCompressSync, gzipSync } from 'node:zlib'
import { chromium } from '@playwright/test'

const args = process.argv.slice(2)
const opt = (name, fallback) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : fallback }
const url = opt('--url', `http://localhost:${process.env.PORT ?? 4321}${process.env.PICTAREL_BASE ?? '/icons/'}`)
const runs = Number(opt('--runs', 5))
const dist = opt('--dist', 'dist')
const median = (xs) => { const s = [...xs].sort((a, b) => a - b); return s[Math.floor(s.length / 2)] }

// Static sizes.
const size = (p) => { const b = readFileSync(p); return { raw: b.length, gzip: gzipSync(b, { level: 9 }).length, brotli: brotliCompressSync(b).length } }
const geometryDir = join(dist, 'data/geometry')
const geometry = readdirSync(geometryDir).map((f) => ({ f, ...size(join(geometryDir, f)) }))
const files = {
  'index.html (home, en)': size(join(dist, 'index.html')),
  'data/catalog.json': size(join(dist, 'data/catalog.json')),
  'data/geometry (largest family)': geometry.sort((a, b) => b.raw - a.raw)[0],
  'data/geometry (all families)': geometry.reduce((t, g) => ({ raw: t.raw + g.raw, gzip: t.gzip + g.gzip, brotli: t.brotli + g.brotli }), { raw: 0, gzip: 0, brotli: 0 }),
}
const walk = (d) => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? walk(p) : [p] })
const all = walk(dist)
files['build total'] = { raw: all.reduce((t, p) => t + statSync(p).size, 0), files: all.length }

// Browser measurements.
const browser = await chromium.launch()
const samples = []
for (let i = 0; i < runs; i++) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
  const page = await context.newPage()
  const bytes = { script: 0, stylesheet: 0, document: 0, font: 0, fetch: 0, other: 0 }
  let loaded = false
  const scripts = []
  page.on('response', async (r) => {
    if (loaded) return
    const type = r.request().resourceType()
    if (type === 'script') scripts.push(new URL(r.url()).pathname)
    const len = Number(r.headers()['content-length']) || (await r.body().catch(() => Buffer.alloc(0))).length
    bytes[type in bytes ? type : type === 'xhr' ? 'fetch' : 'other'] += len
  })
  await page.addInitScript(() => {
    window.__cls = 0
    window.__lcp = 0
    new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value }).observe({ type: 'layout-shift', buffered: true })
    new PerformanceObserver((l) => { const e = l.getEntries().at(-1); if (e) window.__lcp = e.startTime }).observe({ type: 'largest-contentful-paint', buffered: true })
  })
  await page.goto(url, { waitUntil: 'load' })
  loaded = true
  const nav = await page.evaluate(() => { const n = performance.getEntriesByType('navigation')[0]; return { dcl: n.domContentLoadedEventEnd, load: n.loadEventEnd } })
  await page.waitForLoadState('networkidle')
  // Time from typing to the first ranked result, index already warm.
  const search = page.locator('[data-search]')
  const t0 = Date.now()
  await search.fill('paiement')
  await page.waitForFunction(() => !document.querySelector('[data-tiles] li[data-name="payment"]')?.hidden && document.querySelector('[data-tiles] li:not([hidden])'))
  const searchMs = Date.now() - t0
  const pure = await page.evaluate(async () => {
    const t = performance.now()
    const input = document.querySelector('[data-search]')
    for (const q of ['a', 'ar', 'arr', 'arro', 'arrow']) { input.value = q; input.dispatchEvent(new Event('input')) }
    await new Promise((r) => setTimeout(r, 80))
    return performance.now() - t - 80
  })
  const vitals = await page.evaluate(() => ({ cls: window.__cls, lcp: window.__lcp }))
  samples.push({ ...nav, ...vitals, searchMs, typingBurstMs: pure, bytes, scripts })
  await context.close()
}
await browser.close()

const result = {
  url,
  runs,
  median: {
    domContentLoadedMs: Math.round(median(samples.map((s) => s.dcl))),
    loadMs: Math.round(median(samples.map((s) => s.load))),
    lcpMs: Math.round(median(samples.map((s) => s.lcp))),
    cls: Number(median(samples.map((s) => s.cls)).toFixed(4)),
    searchToResultMs: median(samples.map((s) => s.searchMs)),
    firstLoadBytes: samples[0].bytes,
    initialScripts: samples[0].scripts.map((p) => ({ path: p, ...size(join(dist, p.slice(new URL(url).pathname.length))) })),
  },
  files,
}
console.log(JSON.stringify(result, null, 2))
