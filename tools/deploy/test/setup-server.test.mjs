// Server setup script, run against a test directory with the system commands replaced by
// stubs (nginx, systemctl, certbot, useradd, chown, runuser, getent, hostname, sshd, curl).
// Bash with GNU tools, as on the production server: Linux only (CI), skipped elsewhere.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { chmodSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readlinkSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'

const script = new URL('../setup-server.sh', import.meta.url).pathname
const release = new URL('../pictarel-release.sh', import.meta.url).pathname
const linux = process.platform === 'linux'
const HOST = 'icons.example.net'
const KEY = 'ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIGv0bHlUZXN0S2V5Rm9yUGljdGFyZWxTZXR1cA pictarel-ci'

const STUBS = {
  nginx: `case "$1" in -v) echo "nginx version: nginx/1.30.9" >&2 ;; -t) echo "nginx -t" >> "$LOG"; exit "\${NGINX_T_EXIT:-0}" ;; esac`,
  systemctl: `echo "systemctl $*" >> "$LOG"; [ "$1" = is-active ] && echo active; exit 0`,
  certbot: `echo "certbot $*" >> "$LOG"; d="$PICTAREL_SETUP_PREFIX/etc/letsencrypt/live/${HOST}"; mkdir -p "$d"; echo cert > "$d/fullchain.pem"; echo key > "$d/privkey.pem"`,
  useradd: `echo "useradd $*" >> "$LOG"; touch "$STATE/user"`,
  id: `if [ "$1" = pictarel ] || [ "$2" = pictarel ]; then [ -e "$STATE/user" ] || exit 1; [ "$1" = -nG ] && echo "\${GROUPS_OF:-pictarel}"; exit 0; fi; exec /usr/bin/id "$@"`,
  chown: `echo "chown $*" >> "$LOG"`,
  runuser: `exit 1`,
  getent: `[ "$1" = ahosts ] && [ "$2" = "\${DNS_HOST:-none}" ] && echo "address-of-this-server STREAM $2"; exit 0`,
  hostname: `echo "address-of-this-server another-address"`,
  sshd: `echo "permituserenvironment no"`,
  curl: `printf 'HTTP/2 200\\r\\nstrict-transport-security: max-age=31536000\\r\\ncontent-security-policy: x\\r\\nx-content-type-options: nosniff\\r\\nreferrer-policy: strict-origin-when-cross-origin\\r\\n'`,
}

function fixture() {
  const dir = mkdtempSync(join(tmpdir(), 'pictarel-setup-'))
  const prefix = join(dir, 'root'), bin = join(dir, 'bin'), state = join(dir, 'state')
  for (const d of ['etc/nginx/sites-available', 'etc/nginx/sites-enabled', 'etc/nginx/snippets', 'etc/letsencrypt/live', 'var/www/certbot', 'usr/local/bin', 'srv', 'home']) mkdirSync(join(prefix, d), { recursive: true })
  mkdirSync(bin); mkdirSync(state)
  writeFileSync(join(prefix, 'etc/nginx/snippets/acme-challenge.conf'), 'location ^~ /.well-known/acme-challenge/ {\n  root /var/www/certbot;\n}\n')
  writeFileSync(join(prefix, 'etc/letsencrypt/options-ssl-nginx.conf'), 'ssl_protocols TLSv1.2 TLSv1.3;\n')
  // Another application already on the server: its files must never change.
  writeFileSync(join(prefix, 'etc/nginx/sites-available/other'), 'server { server_name other.example.net; }\n')
  writeFileSync(join(prefix, 'etc/nginx/sites-enabled/other'), 'server { server_name other.example.net; }\n')
  for (const [name, body] of Object.entries(STUBS)) {
    writeFileSync(join(bin, name), `#!/usr/bin/env bash\n${body}\n`)
    chmodSync(join(bin, name), 0o755)
  }
  const log = join(dir, 'log')
  writeFileSync(log, '')
  const run = (args, env = {}) => {
    writeFileSync(log, '')
    const r = spawnSync('bash', [script, ...args], {
      env: { ...process.env, PATH: `${bin}:${process.env.PATH}`, PICTAREL_SETUP_PREFIX: prefix, LOG: log, STATE: state, HOST, ...env },
    })
    return { code: r.status, out: r.stdout.toString(), err: r.stderr.toString(), log: readFileSync(log, 'utf8') }
  }
  const p = (rel) => join(prefix, rel)
  return { dir, prefix, run, p, cleanup: () => rmSync(dir, { recursive: true, force: true }) }
}

test('host names are checked before anything else', { skip: !linux }, () => {
  const f = fixture()
  try {
    for (const bad of ['portal.example.org', 'Icons.Example.net', 'localhost', 'a;b.example.net', '../x.example.net', '-x.example.net']) {
      const r = f.run(['preflight', bad])
      assert.notEqual(r.code, 0, bad)
    }
  } finally { f.cleanup() }
})

test('preflight changes nothing and reports conflicts with other sites', { skip: !linux }, () => {
  const f = fixture()
  try {
    let r = f.run(['preflight', HOST], { DNS_HOST: HOST })
    assert.equal(r.code, 0, r.out + r.err)
    assert.match(r.out, /preflight: OK/)
    assert.match(r.out, /certbot webroot \/var\/www\/certbot/)
    assert.doesNotMatch(r.log, /reload|useradd|certbot certonly/)
    // Another site already answers for the host: refused.
    writeFileSync(f.p('etc/nginx/sites-enabled/taken'), `server {\n  server_name www.example.net ${HOST};\n}\n`)
    r = f.run(['preflight', HOST])
    assert.notEqual(r.code, 0)
    assert.match(r.out, /taken answers for icons\.example\.net/)
    rmSync(f.p('etc/nginx/sites-enabled/taken'))
    // A commented line or a longer name does not count.
    writeFileSync(f.p('etc/nginx/sites-enabled/near'), `# server_name ${HOST};\nserver { server_name ${HOST}.other.org; }\n`)
    assert.equal(f.run(['preflight', HOST]).code, 0)
    // Pictarel's log format defined elsewhere: refused.
    writeFileSync(f.p('etc/nginx/sites-enabled/near'), 'log_format pictarel "$remote_addr";\n')
    assert.notEqual(f.run(['preflight', HOST]).code, 0)
    rmSync(f.p('etc/nginx/sites-enabled/near'))
    // The running configuration must already pass nginx -t.
    r = f.run(['preflight', HOST], { NGINX_T_EXIT: '1' })
    assert.notEqual(r.code, 0)
    assert.match(r.out, /nginx -t fails before any change/)
  } finally { f.cleanup() }
})

test('user: deploy key restricted to the release script, location owned by root', { skip: !linux }, () => {
  const f = fixture()
  try {
    const keyFile = join(f.dir, 'key.pub')
    for (const bad of ['ssh-rsa AAAAB3NzaC1yc2E x', `${KEY}\n${KEY}`, `command="sh" ${KEY}`, `${KEY} $(reboot)`]) {
      writeFileSync(keyFile, `${bad}\n`)
      assert.notEqual(f.run(['user', HOST, keyFile]).code, 0, bad)
    }
    writeFileSync(keyFile, `${KEY}\n`)
    let r = f.run(['user', HOST, keyFile])
    assert.equal(r.code, 0, r.out + r.err)
    assert.match(r.log, /useradd --system --user-group --no-create-home --home-dir \S+\/home\/pictarel --shell \/bin\/bash pictarel/)
    assert.equal(readFileSync(f.p('home/pictarel/.ssh/authorized_keys'), 'utf8'), `restrict,command="/usr/local/bin/pictarel-release" ${KEY}\n`)
    assert.equal(lstatSync(f.p('home/pictarel/.ssh/authorized_keys')).mode & 0o777, 0o644)
    assert.equal(lstatSync(f.p('home/pictarel/.ssh')).mode & 0o777, 0o755)
    assert.deepEqual(readFileSync(f.p('usr/local/bin/pictarel-release')), readFileSync(release))
    assert.match(r.log, /chown root:root \S+\/home\/pictarel \S+\/home\/pictarel\/\.ssh/)
    assert.match(r.log, /chown pictarel:pictarel \S+\/srv\/pictarel/)
    // Run again: the user is not created twice, the files are the same.
    r = f.run(['user', HOST, keyFile])
    assert.equal(r.code, 0, r.err)
    assert.doesNotMatch(r.log, /useradd/)
    // A user that belongs to another service's group is refused.
    assert.notEqual(f.run(['user', HOST, keyFile], { GROUPS_OF: 'pictarel www-data' }).code, 0)
  } finally { f.cleanup() }
})

test('http, cert, https: tested before every reload, other sites untouched', { skip: !linux }, () => {
  const f = fixture()
  const other = () => [readFileSync(f.p('etc/nginx/sites-available/other'), 'utf8'), readFileSync(f.p('etc/nginx/sites-enabled/other'), 'utf8')]
  const before = other()
  try {
    assert.notEqual(f.run(['https', HOST]).code, 0, 'no https without a certificate')
    assert.notEqual(f.run(['cert', HOST], { DNS_HOST: HOST }).code, 0, 'no certificate before the port 80 host')

    let r = f.run(['http', HOST])
    assert.equal(r.code, 0, r.err)
    assert.deepEqual(r.log.trim().split('\n'), ['nginx -t', 'systemctl reload nginx'])
    const http = readFileSync(f.p('etc/nginx/sites-available/pictarel-http.conf'), 'utf8')
    assert.match(http, new RegExp(`server_name ${HOST.replace(/\./g, '\\.')};`))
    assert.match(http, /include \/etc\/nginx\/snippets\/acme-challenge\.conf;/)
    assert.doesNotMatch(http, /listen 443|ssl_certificate|portal\.example\.org/)
    assert.equal(readlinkSync(f.p('etc/nginx/sites-enabled/pictarel-http.conf')), f.p('etc/nginx/sites-available/pictarel-http.conf'))

    assert.notEqual(f.run(['cert', HOST]).code, 0, 'no certificate request before the DNS record')
    // Several ACME accounts: certbot would ask; the account must be given and must exist.
    const accounts = (id) => mkdirSync(f.p(`etc/letsencrypt/accounts/acme-v02.api.letsencrypt.org/directory/${id}`), { recursive: true })
    accounts('a'.repeat(32)); accounts('b'.repeat(32))
    mkdirSync(f.p('etc/letsencrypt/renewal'), { recursive: true })
    writeFileSync(f.p('etc/letsencrypt/renewal/other.conf'), `account = ${'b'.repeat(32)}\n`)
    r = f.run(['cert', HOST], { DNS_HOST: HOST })
    assert.notEqual(r.code, 0)
    assert.match(r.err, /several ACME accounts/)
    assert.match(r.err, /b{32} \(1 certificates\)/)
    assert.doesNotMatch(r.log, /certbot/)
    assert.notEqual(f.run(['cert', HOST, 'c'.repeat(32)], { DNS_HOST: HOST }).code, 0, 'unknown account')
    assert.notEqual(f.run(['cert', HOST, '--staging'], { DNS_HOST: HOST }).code, 0, 'not an account id')
    r = f.run(['cert', HOST, 'b'.repeat(32)], { DNS_HOST: HOST })
    assert.equal(r.code, 0, r.err)
    assert.match(r.log, new RegExp(`--account ${'b'.repeat(32)}`))
    assert.match(r.log, new RegExp(`certbot certonly --webroot -w /var/www/certbot -d ${HOST.replace(/\./g, '\\.')} --non-interactive --keep-until-expiring`))
    r = f.run(['cert', HOST], { DNS_HOST: HOST })
    assert.doesNotMatch(r.log, /certbot/, 'an existing certificate is left to certbot.timer')

    // A failing nginx -t restores the previous files and reloads nothing.
    r = f.run(['https', HOST], { NGINX_T_EXIT: '1' })
    assert.notEqual(r.code, 0)
    assert.doesNotMatch(r.log, /reload/)
    assert.ok(existsSync(f.p('etc/nginx/sites-enabled/pictarel-http.conf')))
    assert.ok(!existsSync(f.p('etc/nginx/sites-enabled/pictarel.conf')))
    assert.ok(!existsSync(f.p('etc/nginx/sites-available/pictarel.conf')))
    assert.ok(!existsSync(f.p('etc/nginx/snippets/pictarel-headers.conf')))

    r = f.run(['https', HOST])
    assert.equal(r.code, 0, r.err)
    assert.deepEqual(r.log.trim().split('\n'), ['nginx -t', 'systemctl reload nginx'])
    const full = readFileSync(f.p('etc/nginx/sites-available/pictarel.conf'), 'utf8')
    assert.equal(full, readFileSync(new URL('../nginx/pictarel.conf', import.meta.url), 'utf8').replaceAll('portal.example.org', HOST))
    assert.ok(!existsSync(f.p('etc/nginx/sites-enabled/pictarel-http.conf')))
    assert.ok(!existsSync(f.p('etc/nginx/sites-available/pictarel-http.conf')))
    assert.deepEqual(readFileSync(f.p('etc/nginx/snippets/pictarel-headers.conf')), readFileSync(new URL('../nginx/pictarel-headers.conf', import.meta.url)))
    // http after https changes nothing.
    r = f.run(['http', HOST])
    assert.equal(r.code, 0)
    assert.equal(r.log, '')

    r = f.run(['remove', HOST])
    assert.equal(r.code, 0, r.err)
    assert.ok(!existsSync(f.p('etc/nginx/sites-enabled/pictarel.conf')))
    assert.ok(existsSync(f.p('etc/nginx/sites-available/pictarel.conf')), 'the file stays available for a later enable')
    assert.deepEqual(other(), before)
  } finally { f.cleanup() }
})

test('verify reports the key location, the files and the headers', { skip: !linux }, () => {
  const f = fixture()
  try {
    const keyFile = join(f.dir, 'key.pub')
    writeFileSync(keyFile, `${KEY}\n`)
    assert.notEqual(f.run(['verify', HOST]).code, 0, 'nothing set up yet')
    for (const step of [['user', HOST, keyFile], ['http', HOST], ['cert', HOST], ['https', HOST]]) assert.equal(f.run(step, { DNS_HOST: HOST }).code, 0, step[0])
    const r = f.run(['verify', HOST])
    assert.equal(r.code, 0, r.out + r.err)
    assert.match(r.out, /verify: OK/)
    writeFileSync(f.p('usr/local/bin/pictarel-release'), '#!/bin/sh\n')
    assert.notEqual(f.run(['verify', HOST]).code, 0, 'a changed release script is reported')
    writeFileSync(f.p('usr/local/bin/pictarel-release'), readFileSync(release))
    assert.equal(f.run(['verify', HOST]).code, 0)
    // A level of the key's location writable by others is reported.
    chmodSync(f.p('home/pictarel/.ssh'), 0o777)
    const w = f.run(['verify', HOST])
    assert.notEqual(w.code, 0)
    assert.match(w.out, /\.ssh is writable by its group or others \(777\)/)
  } finally { f.cleanup() }
})
