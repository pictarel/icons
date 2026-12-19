// The virtual host of tools/deploy/nginx, loaded by a real nginx on a local port: every
// kind of file is served with the type a browser needs. Security headers include nosniff,
// so a wrong type turns a page into a download.
import assert from 'node:assert/strict'
import { spawn, spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { gzipSync } from 'node:zlib'

const nginx = process.platform === 'linux' && spawnSync('nginx', ['-v']).status === 0
const vhost = readFileSync(new URL('../nginx/pictarel.conf', import.meta.url), 'utf8')
const headers = new URL('../nginx/pictarel-headers.conf', import.meta.url).pathname

const freePort = () => new Promise((resolve) => {
  const s = createServer().listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => resolve(port)) })
})

// The HTTPS server block as shipped, without what needs the production server: TLS, HTTP/2, paths.
function localConfig(dir, port) {
  const start = vhost.lastIndexOf('\nserver {')
  const block = vhost.slice(start)
    .replace(/^\s*listen \[::\].*$/m, '')
    .replace('listen 443 ssl;', `listen 127.0.0.1:${port};`)
    .replace(/^\s*(http2|ssl_certificate|ssl_certificate_key) .*$/gm, '')
    .replace(/^\s*include \/etc\/letsencrypt\/.*$/m, '')
    .replaceAll('/etc/nginx/snippets/pictarel-headers.conf', headers)
    .replace('/srv/pictarel/current', join(dir, 'root'))
    .replaceAll('/var/log/nginx/', `${dir}/`)
  const shared = vhost.slice(0, vhost.indexOf('\nserver {'))
  const temp = ['client_body', 'proxy', 'fastcgi', 'uwsgi', 'scgi'].map((n) => `${n}_temp_path ${dir}/${n};`).join('\n')
  // Same two lines as the production server's nginx.conf.
  return `daemon off; pid ${dir}/pid; error_log ${dir}/error.log; events {}
http { include /etc/nginx/mime.types; default_type application/octet-stream; ${temp}
${shared}
${block}
}`
}

test('nginx is available on CI', { skip: !(process.env.CI && process.platform === 'linux') }, () => assert.ok(nginx))

test('pages and files are served with their own content type', { skip: !nginx }, async () => {
  const dir = mkdtempSync(join(tmpdir(), 'pictarel-nginx-'))
  const files = {
    'index.html': ['/', /^text\/html; charset=utf-8$/],
    'docs/react/index.html': ['/docs/react/', /^text\/html; charset=utf-8$/],
    'svg/check.svg': ['/svg/check.svg', /^image\/svg\+xml/],
    'data/icons.json': ['/data/icons.json', /^application\/json/],
    'release.json': ['/release.json', /^application\/json/],
    'sitemap.xml': ['/sitemap.xml', /^(text|application)\/xml/],
    'robots.txt': ['/robots.txt', /^text\/plain/],
    '_assets/a.css': ['/_assets/a.css', /^text\/css/],
    '_assets/a.js': ['/_assets/a.js', /^(text|application)\/javascript/],
    '_assets/a.woff2': ['/_assets/a.woff2', /^(font\/woff2|application\/font-woff2)/],
  }
  for (const name of [...Object.keys(files), '404.html']) {
    mkdirSync(join(dir, 'root', name, '..'), { recursive: true })
    writeFileSync(join(dir, 'root', name), name)
    writeFileSync(join(dir, 'root', `${name}.gz`), gzipSync(name))
  }
  const port = await freePort()
  writeFileSync(join(dir, 'nginx.conf'), localConfig(dir, port))
  const server = spawn('nginx', ['-e', join(dir, 'error.log'), '-c', join(dir, 'nginx.conf')], { stdio: ['ignore', 'ignore', 'pipe'] })
  let err = ''
  server.stderr.on('data', (d) => { err += d })
  const exited = new Promise((resolve) => server.on('exit', resolve))
  try {
    const get = (path) => fetch(`http://127.0.0.1:${port}${path}`)
    let up = false
    for (let i = 0; i < 50 && !up && server.exitCode === null; i++) {
      up = await get('/').then(() => true, () => false)
      if (!up) await new Promise((r) => setTimeout(r, 100))
    }
    assert.ok(up, `nginx did not start: ${err}`)
    for (const [name, [path, type]] of Object.entries(files)) {
      const r = await get(path)
      assert.equal(r.status, 200, path)
      assert.match(r.headers.get('content-type') ?? '', type, path)
      assert.equal(r.headers.get('x-content-type-options'), 'nosniff', path)
      assert.equal(await r.text(), name, path)
    }
    const missing = await get('/nothing-here/')
    assert.equal(missing.status, 404)
    assert.match(missing.headers.get('content-type') ?? '', /^text\/html/)
  } finally {
    server.kill('SIGTERM')
    await exited
    rmSync(dir, { recursive: true, force: true })
  }
})
