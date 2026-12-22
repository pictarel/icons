#!/usr/bin/env node
// Serves the built portal as GitHub Pages would: under its base path, with
// directory indexes, 404.html for unknown paths and correct content types.
// Usage: node scripts/serve.mjs dist [--port 4321] [--base /icons/]
import { createReadStream, existsSync, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, join, normalize, resolve, sep } from 'node:path'

const args = process.argv.slice(2)
const opt = (name, fallback) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : fallback }
const root = resolve(args.find((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--')) ?? 'dist')
const port = Number(opt('--port', process.env.PORT ?? 4321))
const base = opt('--base', process.env.PICTAREL_BASE ?? '/icons/')
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml',
}

function send(res, file, status = 200) {
  res.writeHead(status, {
    'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream',
    // Hashed assets are cached for good, as in production (docs/hosting.md): transitions
    // between pages depend on the stylesheet being at hand.
    'Cache-Control': file.includes(`${sep}_assets${sep}`) ? 'public, max-age=31536000, immutable' : 'no-cache',
    'X-Content-Type-Options': 'nosniff',
  })
  createReadStream(file).pipe(res)
}

createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost')
  let path = decodeURIComponent(url.pathname)
  if (base !== '/' && (path === base.slice(0, -1))) { res.writeHead(301, { Location: base }); return res.end() }
  if (!path.startsWith(base)) return send(res, join(root, '404.html'), 404)
  const target = normalize(join(root, path.slice(base.length)))
  if (target !== root && !target.startsWith(root + sep)) return send(res, join(root, '404.html'), 404)
  if (existsSync(target) && statSync(target).isDirectory()) {
    if (!path.endsWith('/')) { res.writeHead(301, { Location: `${path}/${url.search}` }); return res.end() }
    const index = join(target, 'index.html')
    return existsSync(index) ? send(res, index) : send(res, join(root, '404.html'), 404)
  }
  if (existsSync(target)) return send(res, target)
  send(res, join(root, '404.html'), 404)
}).listen(port, 'localhost', () => console.log(`Pictarel portal: http://localhost:${port}${base}`))
