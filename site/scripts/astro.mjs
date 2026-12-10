#!/usr/bin/env node
// Runs the Astro CLI with its anonymous usage telemetry turned off, on every
// machine and in CI: the portal sends nothing anywhere while it is built.
import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'

const manifest = createRequire(import.meta.url).resolve('astro/package.json')
const { bin } = JSON.parse(readFileSync(manifest, 'utf8'))
const cli = join(dirname(manifest), typeof bin === 'string' ? bin : bin.astro)
const run = spawnSync(process.execPath, [cli, ...process.argv.slice(2)], {
  stdio: 'inherit',
  env: { ...process.env, ASTRO_TELEMETRY_DISABLED: '1' },
})
process.exit(run.status ?? 1)
