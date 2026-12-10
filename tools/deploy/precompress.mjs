#!/usr/bin/env node
// Writes .br and .gz siblings for the text files of a built portal, so the web
// server sends compressed files from disk (nginx gzip_static/brotli_static, Caddy
// file_server precompressed) and compresses nothing per request.
// Deterministic: maximum levels, no timestamp in the gzip header, sorted walk.
// A compressed file is kept only when it is smaller than the original.
//
//   node tools/deploy/precompress.mjs site/dist
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { brotliCompressSync, constants, gzipSync } from 'node:zlib'

export const COMPRESSIBLE = /\.(html|css|js|mjs|json|svg|xml|txt|webmanifest|map)$/i
// Below this size the framing overhead outweighs the gain.
const MIN_BYTES = 256

function* walk(dir) {
  for (const name of readdirSync(dir).sort()) {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) yield* walk(path)
    else yield path
  }
}

/** Compressed variants of one buffer, keeping only those smaller than it. */
export function variants(buf) {
  const out = []
  if (buf.length < MIN_BYTES) return out
  const br = brotliCompressSync(buf, { params: { [constants.BROTLI_PARAM_QUALITY]: 11, [constants.BROTLI_PARAM_SIZE_HINT]: buf.length } })
  if (br.length < buf.length) out.push(['.br', br])
  const gz = gzipSync(buf, { level: 9 })
  if (gz.length < buf.length) out.push(['.gz', gz])
  return out
}

export function precompress(root) {
  let files = 0, written = 0, before = 0, after = 0
  for (const path of [...walk(root)]) {
    if (!COMPRESSIBLE.test(path)) continue
    const buf = readFileSync(path)
    files++
    before += buf.length
    const v = variants(buf)
    for (const [ext, data] of v) { writeFileSync(path + ext, data); written++ }
    after += v.find(([ext]) => ext === '.br')?.[1].length ?? buf.length
  }
  return { files, written, before, after }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const root = process.argv[2]
  if (!root) { console.error('usage: precompress.mjs <dir>'); process.exit(2) }
  const r = precompress(root)
  console.log(`precompressed ${r.files} text files, ${r.written} variants; brotli ${r.before} -> ${r.after} bytes`)
}
