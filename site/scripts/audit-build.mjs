#!/usr/bin/env node
// Audits the built portal before it can be published anywhere:
//   - only expected file types, no source maps;
//   - no private project name of the historical source and no private resource
//     (tools/audit/private-resources.mjs on every text file);
//   - no third-party request: no external script, stylesheet, font, image or frame,
//     no analytics or telemetry endpoint;
//   - every SVG served as a master is byte-identical to the package distribution;
//   - every internal link and asset resolves inside the build, under the base path.
// Usage: node scripts/audit-build.mjs dist [--base /icons/]
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { ownHostRemover } from './own-host.mjs'

const args = process.argv.slice(2)
const dist = resolve(args.find((a) => !a.startsWith('--')) ?? 'dist')
const baseArg = args.indexOf('--base')
const base = baseArg >= 0 ? args[baseArg + 1] : process.env.PICTAREL_BASE ?? '/icons/'
const REPO = resolve(fileURLToPath(new URL('../..', import.meta.url)))

if (!existsSync(dist)) {
  console.error(`audit: ${dist} does not exist; build first`)
  process.exit(2)
}

const TEXT = new Set(['.html', '.css', '.js', '.json', '.svg', '.txt', '.xml'])
const FONTS = new Set(['.woff2', '.woff'])
const extOf = (f) => (f.match(/\.[a-z0-9]+$/i)?.[0] ?? '').toLowerCase()
const walk = (dir) => readdirSync(dir).flatMap((name) => {
  const p = join(dir, name)
  return statSync(p).isDirectory() ? walk(p) : [p]
})
const files = walk(dist)
const rel = (f) => relative(dist, f).split(sep).join('/')
const findings = []
const fail = (file, message) => findings.push(`${rel(file)}: ${message}`)

// 1. File types.
for (const f of files) {
  const ext = extOf(f)
  if (ext === '.map') fail(f, 'source map in the build')
  else if (!TEXT.has(ext) && !FONTS.has(ext)) fail(f, `unexpected file type ${ext || '(none)'}`)
}

// 2. Private names and third-party requests in text files.
const j = (...parts) => new RegExp(parts.join(''), 'i')
const PRIVATE = [
  ['private project name', j('\\b(', ['kad', 'ryza'].join(''), '|', ['tey', 'vane'].join(''), '|', ['scola', 'pay'].join(''), ')\\b')],
  ['analytics or telemetry', j('(google-analytics|googletagmanager|gtag\\(|plausible\\.io|segment\\.(io|com)|mixpanel|posthog|hotjar|sentry\\.io|telemetry\\.astro)')],
]
// External loads: src/href of script, link, img, iframe, source; CSS url() and @import.
// Canonical and alternate links name the site's own pages and load nothing.
const NAVIGATION_LINKS = /<link\b[^>]*\brel="(?:canonical|alternate)"[^>]*>/gi
const EXTERNAL_HTML = /<(script|link|img|iframe|source|video|audio|embed|object)\b[^>]*\s(?:src|href|srcset|data)=["']?(?:https?:)?\/\//i
const EXTERNAL_CSS = /(?:url\(\s*["']?|@import\s+["']?)(?:https?:)?\/\//i
const EXTERNAL_JS = /\b(?:fetch|import|sendBeacon|XMLHttpRequest)\s*\(\s*["'`](?:https?:)?\/\//i
const textFiles = files.filter((f) => TEXT.has(extOf(f)))
// The configured origin (PICTAREL_SITE) is the site's own address, allowed as such.
const withoutOwnHost = ownHostRemover(process.env.PICTAREL_SITE)
for (const f of textFiles) {
  const text = readFileSync(f, 'utf8')
  for (const [label, re] of PRIVATE) if (re.test(withoutOwnHost(text))) fail(f, label)
  const ext = extOf(f)
  if (ext === '.html' && EXTERNAL_HTML.test(text.replace(NAVIGATION_LINKS, ''))) fail(f, 'loads a third-party resource')
  if ((ext === '.css' || ext === '.html') && EXTERNAL_CSS.test(text)) fail(f, 'CSS loads a third-party resource')
  if ((ext === '.js' || ext === '.html') && EXTERNAL_JS.test(text)) fail(f, 'script requests a third-party URL')
  // The portal may share a parent domain with other applications: it never reads or writes cookies
  // (a cookie set for the parent domain would reach them), and keeps no state beyond its own origin.
  if ((ext === '.js' || ext === '.html') && /\bdocument\.cookie\b|\bcookieStore\b|\bdocument\.domain\b|serviceWorker\.register/.test(text)) fail(f, 'cookie, document.domain or service worker use')
}

// 3. The repository scanner on every text file of the build.
try {
  execFileSync(process.execPath, [join(REPO, 'tools/audit/private-resources.mjs'), ...textFiles], { stdio: 'pipe', encoding: 'utf8' })
} catch (error) {
  for (const line of String(error.stderr ?? '').split('\n').filter(Boolean)) findings.push(`private-resources: ${line.replace(dist + sep, '')}`)
}

// 4. Masters served by the portal equal the distribution.
const { buildDistribution, loadRegistry } = await import(join(REPO, 'packages/core/src/index.mjs'))
const distribution = buildDistribution(loadRegistry())
const masters = [...distribution.keys()].filter((k) => /^registre\/svg\/[^/]+\.svg$/.test(k))
const sha = (s) => createHash('sha256').update(s).digest('hex')
let checked = 0
for (const key of masters) {
  const name = key.slice('registre/svg/'.length)
  const served = join(dist, 'svg', name)
  if (!existsSync(served)) { findings.push(`svg/${name}: master missing from the build`); continue }
  if (sha(readFileSync(served, 'utf8')) !== sha(distribution.get(key))) findings.push(`svg/${name}: differs from the distribution master`)
  checked++
}

// 5. Internal links and assets resolve.
const ATTR = /\s(?:href|src)="([^"#?]+)[^"]*"/g
let links = 0
const missing = new Set()
for (const f of files.filter((x) => extOf(x) === '.html')) {
  // Code samples are text, not links of the portal.
  const html = readFileSync(f, 'utf8').replace(/<pre[\s\S]*?<\/pre>/g, '')
  for (const [, url] of html.matchAll(ATTR)) {
    if (/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(url)) continue
    if (!url.startsWith('/')) continue
    links++
    if (!url.startsWith(base)) { missing.add(`${rel(f)} -> ${url} (outside base ${base})`); continue }
    const target = join(dist, decodeURIComponent(url.slice(base.length)))
    const ok = url.endsWith('/') ? existsSync(join(target, 'index.html')) : existsSync(target)
    if (!ok) missing.add(`${rel(f)} -> ${url}`)
  }
}
for (const m of [...missing].slice(0, 50)) findings.push(`broken link: ${m}`)
if (missing.size > 50) findings.push(`... and ${missing.size - 50} more broken links`)

// 6. Active content: every page carries the CSP; scripts are the bundled modules, JSON
// data blocks or the hashed theme script; no inline handler, script URL or embedding.
const { THEME_SCRIPT } = await import('../src/lib/csp.mjs')
const SCRIPT = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi
let pages = 0
for (const f of files.filter((x) => extOf(x) === '.html')) {
  const html = readFileSync(f, 'utf8').replace(/<pre[\s\S]*?<\/pre>/g, '')
  pages++
  const csp = html.match(/<meta http-equiv="content-security-policy" content="([^"]*)"/i)?.[1] ?? ''
  if (!/default-src 'none'/.test(csp)) fail(f, 'no content security policy')
  const scriptSrc = csp.match(/script-src ([^;]*)/)?.[1] ?? ''
  for (const [, attrs, body] of html.matchAll(SCRIPT)) {
    if (/\btype="application\/json"/.test(attrs)) continue
    const external = new RegExp(`\\bsrc="${base}_assets/[\\w.-]+\\.js"`).test(attrs) && !body.trim()
    // An inline script runs only if the policy carries its hash: check it here too.
    const hashed = !/\bsrc=/.test(attrs) && scriptSrc.includes(`'sha256-${createHash('sha256').update(body).digest('base64')}'`)
    if (!external && !hashed) fail(f, `script not allowed by the policy <script${attrs}>`)
    if (!attrs.trim() && body !== THEME_SCRIPT) fail(f, 'classic inline script other than the theme script')
  }
  const tags = html.replace(SCRIPT, '')
  if (/<[a-z][\w-]*\s[^>]*\son[a-z]+\s*=/i.test(tags)) fail(f, 'inline event handler')
  if (/\s(?:href|src|action|formaction)\s*=\s*["']?\s*(?:javascript|vbscript|data):/i.test(tags)) fail(f, 'script-capable URL')
  if (/<(?:iframe|object|embed|frame|form|base)\b/i.test(tags)) fail(f, 'embedding or form element')
}

// 7. Sitemap: every listed URL is a page of this build, every indexable page is listed,
// and robots.txt points to it.
const sitemapFile = join(dist, 'sitemap.xml')
const listed = new Set()
if (!existsSync(sitemapFile)) findings.push('sitemap.xml: missing')
else {
  const xml = readFileSync(sitemapFile, 'utf8')
  for (const [, loc] of xml.matchAll(/<loc>([^<]+)<\/loc>/g)) {
    const { pathname } = new URL(loc)
    if (!pathname.startsWith(base) || !existsSync(join(dist, decodeURIComponent(pathname.slice(base.length)), 'index.html'))) findings.push(`sitemap.xml: ${loc} is not a page of the build`)
    listed.add(pathname)
  }
  for (const f of files.filter((x) => extOf(x) === '.html' && x.endsWith(`${sep}index.html`))) {
    if (/<meta name="robots" content="noindex"/.test(readFileSync(f, 'utf8'))) continue
    const page = `${base}${rel(f).replace(/index\.html$/, '')}`
    if (!listed.has(page)) findings.push(`sitemap.xml: ${page} is not listed`)
  }
  const robots = existsSync(join(dist, 'robots.txt')) ? readFileSync(join(dist, 'robots.txt'), 'utf8') : ''
  if (!/^Sitemap: \S+\/sitemap\.xml$/m.test(robots)) findings.push('robots.txt: missing or without the sitemap')
}

for (const f of findings) console.error(f)
const summary = `${files.length} files, ${textFiles.length} scanned, ${pages} pages with CSP and no active content, ${listed.size} sitemap URLs, ${checked} masters identical, ${links} internal links (base ${base})`
console.log(findings.length ? `FAILED: ${findings.length} finding(s); ${summary}` : `OK: ${summary}`)
process.exit(findings.length ? 1 : 0)
