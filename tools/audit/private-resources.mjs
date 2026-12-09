#!/usr/bin/env node
// Refuses tracked files that carry resources which must never enter this
// repository: private catalog fields of the historical source, conversation or
// design-tool links, credentials, keys, personal addresses, binary captures.
// Run on every pull request; prints findings and exits 1 if any.
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'

// Patterns are assembled from parts so this file does not match itself.
const j = (...parts) => new RegExp(parts.join(''), 'i')
const RULES = [
  ['private catalog field', j('"(', ['code', 'refs'].join('_'), '|', ['legacy', 'symbols'].join('_'), '|', ['occurrences', 'web'].join('_'), ')"\\s*:')],
  ['conversation link', j('chat', '(gpt\\.com|\\.openai\\.com)/')],
  ['design-tool share link', j('figma\\.com/(design|file|board|proto)/[A-Za-z0-9]{10,}')],
  ['private key', j('-----BEGIN [A-Z ]*', 'PRIVATE KEY-----')],
  ['access token', j('\\b(gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,}|npm_[A-Za-z0-9]{36}|xox[abp]-[A-Za-z0-9-]{10,}|AKIA[0-9A-Z]{16})\\b')],
  ['IPv4 address', /\b(?!0\.0\.0\.0)(?:25[0-5]|2[0-4]\d|1?\d?\d)(?:\.(?:25[0-5]|2[0-4]\d|1?\d?\d)){3}\b/],
  ['e-mail address', /\b[A-Za-z0-9._%+-]+@(?!example\.(?:com|org)\b)[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/],
  ['local user path', j('([A-Z]:\\\\Users\\\\|/home/[a-z]|/Users/[A-Za-z])')],
]
// Version strings such as 1.2.3.4 do not occur; the DCO text cites no address.
const BINARY = /\.(png|jpe?g|gif|webp|psd|fig|sketch|pdf|zip)$/i
const SKIP = new Set(['tools/audit/private-resources.mjs'])

// Default: every tracked file. With arguments: only those files (used by the self-test).
const files = process.argv.length > 2 ? process.argv.slice(2) : execFileSync('git', ['ls-files', '-z'], { encoding: 'utf8' }).split('\0').filter(Boolean)
const findings = []
for (const file of files) {
  if (SKIP.has(file)) continue
  if (BINARY.test(file)) {
    findings.push(`${file}: binary capture or archive is not allowed in the repository`)
    continue
  }
  const text = readFileSync(file, 'utf8')
  text.split('\n').forEach((line, i) => {
    for (const [label, re] of RULES) if (re.test(line)) findings.push(`${file}:${i + 1}: ${label}`)
  })
}
for (const f of findings) console.error(f)
console.log(findings.length ? `FAILED: ${findings.length} finding(s) in ${files.length} tracked files` : `OK: ${files.length} tracked files, no private resource found`)
process.exit(findings.length ? 1 : 0)
