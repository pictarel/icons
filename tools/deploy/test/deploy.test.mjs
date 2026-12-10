// Release script and precompression. The script is bash with GNU tools, as on the
// production server; it runs on Linux only (CI), and is skipped elsewhere.
import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, readlinkSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { gunzipSync, brotliDecompressSync } from 'node:zlib'
import { precompress } from '../precompress.mjs'

const script = new URL('../pictarel-release.sh', import.meta.url).pathname
const linux = process.platform === 'linux'
const sha = (b) => createHash('sha256').update(b).digest('hex')
const ID1 = 'a'.repeat(40), ID2 = 'b'.repeat(40), ID3 = 'c'.repeat(40)

function tarball(dir, files, extra = []) {
  const src = join(dir, `src-${Math.random().toString(16).slice(2)}`)
  mkdirSync(src)
  for (const [name, body] of Object.entries(files)) {
    mkdirSync(join(src, name, '..'), { recursive: true })
    writeFileSync(join(src, name), body)
  }
  for (const fn of extra) fn(src)
  const out = `${src}.tar.gz`
  execFileSync('tar', ['-czf', out, '-C', src, '.'])
  return readFileSync(out)
}
const site = (id) => ({ 'index.html': `<h1>${id}</h1>`, '404.html': 'nf', 'release.json': `{ "commit": "${id}" }` })

// Received releases are read-only on purpose; make them writable again to remove the fixture.
const cleanup = (dir) => { spawnSync('chmod', ['-R', 'u+w', dir]); rmSync(dir, { recursive: true, force: true }) }

function run(root, args, input) {
  const r = spawnSync('bash', [script, ...args], { input, env: { ...process.env, PICTAREL_ROOT: root, PICTAREL_KEEP: '1' } })
  return { code: r.status, out: r.stdout.toString(), err: r.stderr.toString() }
}

test('releases are received, switched atomically, rolled back and pruned', { skip: !linux }, () => {
  const dir = mkdtempSync(join(tmpdir(), 'pictarel-release-'))
  const root = join(dir, 'srv')
  try {
    for (const id of [ID1, ID2, ID3]) {
      const tar = tarball(dir, site(id))
      assert.equal(run(root, ['receive', id, sha(tar)], tar).code, 0)
    }
    assert.equal(run(root, ['activate', ID1]).code, 0)
    assert.equal(readlinkSync(join(root, 'current')), `releases/${ID1}`)
    assert.ok(lstatSync(join(root, 'current')).isSymbolicLink())
    assert.equal(run(root, ['activate', ID2]).code, 0)
    assert.equal(readFileSync(join(root, 'current', 'index.html'), 'utf8'), `<h1>${ID2}</h1>`)
    assert.equal(run(root, ['current']).out.trim(), ID2)
    // Rollback with no argument returns to the release live before.
    assert.equal(run(root, ['rollback']).code, 0)
    assert.equal(run(root, ['current']).out.trim(), ID1)
    assert.equal(run(root, ['rollback', ID2]).code, 0)
    assert.equal(run(root, ['current']).out.trim(), ID2)
    // Activating prunes beyond KEEP, never the live or the previous release.
    assert.equal(run(root, ['activate', ID3]).code, 0)
    assert.ok(existsSync(join(root, 'releases', ID3)) && existsSync(join(root, 'releases', ID2)))
    assert.match(readFileSync(join(root, 'deploy.log'), 'utf8'), /activate c{40}/)
    // The forced-command form reads the operation from SSH_ORIGINAL_COMMAND.
    const r = spawnSync('bash', [script], { env: { ...process.env, PICTAREL_ROOT: root, SSH_ORIGINAL_COMMAND: 'current' } })
    assert.equal(r.stdout.toString().trim(), ID3)
  } finally { cleanup(dir) }
})

test('a release is refused on checksum, unsafe content, missing pages, foreign commit or bad id', { skip: !linux }, () => {
  const dir = mkdtempSync(join(tmpdir(), 'pictarel-release-'))
  const root = join(dir, 'srv')
  try {
    const good = tarball(dir, site(ID1))
    assert.match(run(root, ['receive', ID1, 'f'.repeat(64)], good).err, /checksum mismatch/)
    const link = tarball(dir, site(ID1), [(src) => symlinkSync('/etc/passwd', join(src, 'leak'))])
    assert.match(run(root, ['receive', ID1, sha(link)], link).err, /links or special files/)
    const no404 = tarball(dir, { 'index.html': 'x', 'release.json': `{ "commit": "${ID1}" }` })
    assert.match(run(root, ['receive', ID1, sha(no404)], no404).err, /no 404.html/)
    const other = tarball(dir, site(ID2))
    assert.match(run(root, ['receive', ID1, sha(other)], other).err, /does not name commit/)
    assert.match(run(root, ['receive', '../x', sha(good)], good).err, /40-character commit SHA/)
    assert.match(run(root, ['activate', ID1]).err, /has not been received/)
    assert.match(run(root, ['rollback']).err, /no previous release/)
    assert.match(run(root, ['rm', '-rf', '/']).err, /unknown operation/)
    assert.ok(!existsSync(join(root, 'releases', ID1)), 'nothing refused is kept')
  } finally { cleanup(dir) }
})

test('precompression writes smaller, faithful, deterministic variants of text files only', () => {
  const dir = mkdtempSync(join(tmpdir(), 'pictarel-precompress-'))
  try {
    const html = '<p>Registre</p>'.repeat(200)
    writeFileSync(join(dir, 'index.html'), html)
    writeFileSync(join(dir, 'tiny.css'), 'a{}')
    writeFileSync(join(dir, 'font.woff2'), Buffer.alloc(4096, 7))
    precompress(dir)
    assert.equal(brotliDecompressSync(readFileSync(join(dir, 'index.html.br'))).toString(), html)
    assert.equal(gunzipSync(readFileSync(join(dir, 'index.html.gz'))).toString(), html)
    assert.ok(!existsSync(join(dir, 'tiny.css.br')), 'tiny files are left alone')
    assert.ok(!existsSync(join(dir, 'font.woff2.br')), 'binary formats are left alone')
    const first = sha(readFileSync(join(dir, 'index.html.gz')))
    precompress(dir)
    assert.equal(sha(readFileSync(join(dir, 'index.html.gz'))), first)
  } finally { rmSync(dir, { recursive: true, force: true }) }
})

test('workflows pin actions to a full SHA; publishing workflows start only by hand', () => {
  const dir = new URL('../../../.github/workflows/', import.meta.url)
  for (const name of readdirSync(dir)) {
    const text = readFileSync(new URL(name, dir), 'utf8')
    for (const [, ref] of text.matchAll(/uses:\s*([^\s#]+)/g)) assert.match(ref, /@[0-9a-f]{40}$/, `${name}: ${ref}`)
  }
  for (const name of ['pages.yml', 'portal-server.yml', 'release.yml']) {
    const on = readFileSync(new URL(name, dir), 'utf8').match(/^on:\n((?:[ ].*\n)+)/m)[1]
    assert.match(on, /^  workflow_dispatch:/m, name)
    assert.doesNotMatch(on, /^  (push|pull_request|schedule|workflow_run|release):/m, `${name} must not start by itself`)
  }
  const server = readFileSync(new URL('portal-server.yml', dir), 'utf8')
  assert.match(server, /default: build/)
  assert.match(server, /github\.ref == 'refs\/heads\/main'/)
  assert.match(server, /name: portal-production/)
})
