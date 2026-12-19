// Release script and precompression. The script is bash with GNU tools, as on the
// production server; it runs on Linux only (CI), and is skipped elsewhere.
import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, linkSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, readlinkSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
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
  // Same reproducible form as the workflow: one fixed date for every file.
  execFileSync('tar', ['--sort=name', '--mtime=@0', '--owner=0', '--group=0', '--numeric-owner', '-czf', out, '-C', src, '.'])
  return readFileSync(out)
}
const site = (id) => ({ 'index.html': `<h1>${id}</h1>`, '404.html': 'nf', 'release.json': `{ "commit": "${id}" }` })

// Received releases are read-only on purpose; make them writable again to remove the fixture.
const cleanup = (dir) => { spawnSync('chmod', ['-R', 'u+w', dir]); rmSync(dir, { recursive: true, force: true }) }

function run(root, args, input) {
  const r = spawnSync('bash', [script, ...args], { input, env: { ...process.env, PICTAREL_ROOT: root, PICTAREL_KEEP: '0' } })
  return { code: r.status, out: r.stdout.toString(), err: r.stderr.toString() }
}

test('releases are received, switched atomically, rolled back and pruned', { skip: !linux }, () => {
  const dir = mkdtempSync(join(tmpdir(), 'pictarel-release-'))
  const root = join(dir, 'srv')
  const ok = (args, input) => { const r = run(root, args, input); assert.equal(r.code, 0, `${args.join(' ')}: ${r.err}`); return r.out.trim() }
  const receive = (id) => { const tar = tarball(dir, site(id)); ok(['receive', id, sha(tar)], tar) }
  try {
    receive(ID1); ok(['activate', ID1])
    assert.equal(readlinkSync(join(root, 'current')), `releases/${ID1}`)
    assert.ok(lstatSync(join(root, 'current')).isSymbolicLink())
    receive(ID2)
    assert.equal(ok(['current']), ID1, 'a received release is not live until activated')
    ok(['activate', ID2])
    assert.equal(readFileSync(join(root, 'current', 'index.html'), 'utf8'), `<h1>${ID2}</h1>`)
    // Rollback with no argument returns to the release live before; with an id, to that one.
    ok(['rollback']); assert.equal(ok(['current']), ID1)
    ok(['rollback', ID2]); assert.equal(ok(['current']), ID2)
    // A release received but not activated yet survives pruning (KEEP is 0 in this test).
    receive(ID3)
    ok(['activate', ID2])
    assert.ok(existsSync(join(root, 'releases', ID3)))
    ok(['activate', ID3])
    // Now ID3 is live, ID2 previous, ID1 older than both: pruned.
    assert.ok(existsSync(join(root, 'releases', ID2)))
    assert.ok(!existsSync(join(root, 'releases', ID1)))
    assert.match(readFileSync(join(root, 'deploy.log'), 'utf8'), /prune a{40}/)
    assert.match(ok(['list']), new RegExp(`${ID3} live`))
    // The forced-command form reads the operation from SSH_ORIGINAL_COMMAND.
    const r = spawnSync('bash', [script], { env: { ...process.env, PICTAREL_ROOT: root, PICTAREL_TEST_ALLOW_ENV: '1', SSH_ORIGINAL_COMMAND: 'current' } })
    assert.equal(r.stdout.toString().trim(), ID3)
    // Without the test switch, a forced command ignores PICTAREL_ROOT: it never reads this fixture.
    const forced = spawnSync('bash', [script], { env: { ...process.env, PICTAREL_ROOT: root, SSH_ORIGINAL_COMMAND: 'current' } })
    assert.notEqual(forced.stdout.toString().trim(), ID3)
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

test('nothing from the client reaches outside the release: paths, links, archive size, arguments', { skip: !linux }, () => {
  const dir = mkdtempSync(join(tmpdir(), 'pictarel-release-'))
  const root = join(dir, 'srv')
  const outside = join(dir, 'outside')
  try {
    // A hard link to a file outside the archive.
    const hard = tarball(dir, site(ID1), [(src) => { writeFileSync(join(src, 'a.txt'), 'a'); linkSync(join(src, 'a.txt'), join(src, 'b.txt')) }])
    assert.match(run(root, ['receive', ID1, sha(hard)], hard).err, /links or special files/)
    // A parent-directory entry, written by tar itself from a crafted name.
    const src = join(dir, 'dotdot'); mkdirSync(join(src, 'x'), { recursive: true })
    for (const [n, b] of Object.entries(site(ID1))) writeFileSync(join(src, n), b)
    writeFileSync(join(dir, 'escape'), 'x')
    const dotdot = join(dir, 'dotdot.tar.gz')
    execFileSync('tar', ['-P', '-czf', dotdot, '-C', src, '.', '-C', join(src, 'x'), '../../escape']) // -P keeps the name as given
    const dd = readFileSync(dotdot)
    assert.match(run(root, ['receive', ID1, sha(dd)], dd).err, /unsafe path/)
    // Declared sizes beyond the unpack limit are refused before extraction.
    const big = tarball(dir, { ...site(ID1), 'zeros.bin': Buffer.alloc(4096) })
    const small = spawnSync('bash', [script, 'receive', ID1, sha(big)], { input: big, env: { ...process.env, PICTAREL_ROOT: root, PICTAREL_MAX_UNPACKED: '1024' } })
    assert.match(small.stderr.toString(), /unpacks to more than 1024 bytes/)
    // Arguments through the forced command: extra words, paths, shell syntax and globs are refused.
    const forced = (cmd) => spawnSync('bash', [script], { env: { ...process.env, PICTAREL_ROOT: root, PICTAREL_TEST_ALLOW_ENV: '1', SSH_ORIGINAL_COMMAND: cmd } }).stderr.toString()
    assert.match(forced(`activate ${ID1} ${outside}`), /usage: activate/)
    assert.match(forced('rollback ../../etc'), /40-character commit SHA/)
    assert.match(forced('rollback $(touch ' + outside + ')'), /usage: rollback|40-character commit SHA/)
    assert.match(forced('activate *'), /40-character commit SHA/)
    assert.match(forced(`receive ${ID1.toUpperCase()} ${'f'.repeat(64)}`), /40-character commit SHA/)
    assert.ok(!existsSync(outside), 'no argument executes or writes anything')
    // A locale sent by the client does not widen the accepted characters.
    const lc = spawnSync('bash', [script], { env: { ...process.env, LC_ALL: 'en_US.UTF-8', PICTAREL_ROOT: root, PICTAREL_TEST_ALLOW_ENV: '1', SSH_ORIGINAL_COMMAND: `activate ${'A'.repeat(40)}` } })
    assert.match(lc.stderr.toString(), /40-character commit SHA/)
    assert.ok(!existsSync(join(root, 'releases', ID1)), 'nothing refused is kept')
    assert.deepEqual(readdirSync(join(root, 'incoming')), [], 'no partial reception left behind')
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

test('portal files are dated by their commit: the ETag nginx derives from it changes with each release', () => {
  const workflow = readFileSync(new URL('../../../.github/workflows/portal-server.yml', import.meta.url), 'utf8')
  assert.match(workflow, /tar --sort=name --mtime="@\$\(git log -1 --format=%ct\)"/)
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
