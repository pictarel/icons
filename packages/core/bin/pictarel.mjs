#!/usr/bin/env node
// Pictarel command line. Exit codes: 0 success, 1 refused or failed check, 2 usage error.
import { existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { PACKAGES, buildPackages, distLock, lockPath, manifestFor } from '../src/build.mjs'
import { checkRepository } from '../src/check.mjs'
import { UsageError, checkDelivery } from '../src/delivery.mjs'
import { json } from '../src/hash.mjs'
import { importDelivery } from '../src/import.mjs'
import { REPO_ROOT, loadRegistry } from '../src/registry.mjs'

const HELP = `pictarel <command> [options]

Commands:
  check                         Full repository check (catalog, masters, provenance,
                                manifests, reproducible distribution). What CI runs.
  validate --strict             Strict per-lot verdicts for every collection.
  validate <dir> --lot <lot> [--collection registre] [--strict] [--report <file>]
                                Judge a delivery folder against a registered lot.
  import <dir> --lot <lot> --source <name> --delivery-version <v> [--collection registre]
                                Strictly validate, then write canonical masters and provenance.
  manifest                      Regenerate collection manifests and packages/<pkg>/dist.sha256.
  build [--package <pkg>] [--out <dir>]
                                Write distribution packages (${PACKAGES.join(', ')}) to
                                packages/<pkg>/dist, replacing it; with --out, to an empty
                                <dir>/<pkg> (or <dir> itself with --package).
  report                        Print the validation report as Markdown.

Options:
  --root <dir>                  Repository root (default: this checkout).
  --verbose                     Print warnings.
  --help                        Show this help.

Exit codes: 0 success, 1 refused or failed check, 2 usage error.`

const argv = process.argv.slice(2)
const VALUE_OPTS = new Set(['--lot', '--collection', '--report', '--source', '--delivery-version', '--out', '--root', '--package'])
const FLAGS = new Set(['--strict', '--verbose', '--help'])
const opts = {}
const positional = []
for (let i = 0; i < argv.length; i++) {
  const a = argv[i]
  if (VALUE_OPTS.has(a)) {
    if (argv[i + 1] === undefined || argv[i + 1].startsWith('--')) usage(`${a} needs a value`)
    opts[a.slice(2)] = argv[++i]
  } else if (FLAGS.has(a)) opts[a.slice(2)] = true
  else if (a.startsWith('--')) usage(`unknown option ${a}`)
  else positional.push(a)
}
const [command, ...args] = positional
const root = opts.root ? resolve(opts.root) : REPO_ROOT

function usage(message) {
  if (message) console.error(`error: ${message}\n`)
  console.error(HELP)
  process.exit(2)
}

function printCheck(result) {
  for (const e of result.errors) console.error(`error: ${e}`)
  if (opts.verbose) for (const w of result.warnings) console.log(`warning: ${w}`)
  for (const c of result.collections) {
    const complete = c.lots.filter((l) => l.verdict === 'LOT COMPLETE').length
    console.log(`collection ${c.id} (${c.status}): ${c.stats.masters} masters, ${c.lots.length} lots, ${complete} complete, ${c.stats.warnings} master(s) with warnings`)
  }
  console.log(`catalog: ${result.concepts} concepts`)
  if (result.distribution) console.log(`distribution: ${result.distribution.packages.map((p) => `${p.name} ${p.files}`).join(', ')} files, reproducible`)
  console.log(result.errors.length ? `FAILED: ${result.errors.length} error(s)` : 'OK: repository is consistent')
}

function reportMarkdown(result) {
  const lines = ['# Pictarel validation report', '', `Concepts: ${result.concepts}. Errors: ${result.errors.length}. Warnings: ${result.warnings.length}.`, '']
  for (const c of result.collections) {
    lines.push(`## Collection ${c.id} (${c.status})`, '', `${c.stats.masters} masters. Masters with optical-area warnings: ${c.stats.warnings}.`, '', '| Lot | Title | Expected | Conforming | Verdict |', '|---|---|---:|---:|---|')
    for (const l of c.lots) lines.push(`| ${l.lot} | ${l.title} | ${l.expected} | ${l.conforming} | ${l.verdict} |`)
    lines.push('')
  }
  if (result.distribution) lines.push(`Distribution: ${result.distribution.files} files, reproducible build verified.`, '')
  if (result.warnings.length) lines.push('## Warnings', '', ...result.warnings.map((w) => `- ${w}`), '')
  if (result.errors.length) lines.push('## Errors', '', ...result.errors.map((e) => `- ${e}`), '')
  return `${lines.join('\n')}`
}

function printDelivery(result) {
  for (const r of result.report) {
    const state = r.errors.length ? 'REFUSED' : r.warnings.length ? 'REVIEW' : 'OK'
    console.log(`${state.padEnd(8)} ${r.file}${r.errors.length ? `: ${r.errors.join('; ')}` : ''}${r.warnings.length ? ` | ${r.warnings.join('; ')}` : ''}`)
  }
  console.log(`\n${result.mode} mode, ${result.collection.id}/${result.lot}: ${result.conforming.length} conforming of ${result.expected.length} expected, ${result.refused.length} refused, ${result.missing.length} missing`)
  if (result.missing.length) console.log(`Missing${result.mode === 'strict' ? ' (blocking)' : ''}: ${result.missing.join(', ')}`)
  console.log(`Verdict: ${result.verdict}${result.failures.length ? `: ${result.failures.join(', ')}` : ''}`)
}

try {
  switch (command) {
    case undefined:
      usage(opts.help ? '' : 'missing command')
      break
    case 'check': {
      const result = checkRepository(root)
      printCheck(result)
      process.exit(result.errors.length ? 1 : 0)
    }
    case 'report': {
      const result = checkRepository(root)
      process.stdout.write(reportMarkdown(result))
      process.exit(result.errors.length ? 1 : 0)
    }
    case 'validate': {
      if (!args.length) {
        if (!opts.strict) usage('validate without a folder needs --strict (repository mode)')
        const result = checkRepository(root)
        for (const c of result.collections) {
          console.log(`\ncollection ${c.id}`)
          for (const l of c.lots) console.log(`  ${l.verdict.padEnd(12)} ${l.lot.padEnd(7)} ${String(l.conforming).padStart(3)}/${String(l.expected).padEnd(3)} ${l.title}`)
        }
        for (const e of result.errors) console.error(`error: ${e}`)
        console.log(result.errors.length ? `\nFAILED: ${result.errors.length} error(s)` : '\nOK: every lot of every collection is complete and conforming')
        process.exit(result.errors.length ? 1 : 0)
      }
      if (!opts.lot) usage('validate <dir> needs --lot')
      const result = checkDelivery(resolve(args[0]), loadRegistry(root), opts.collection ?? 'registre', opts.lot, { strict: Boolean(opts.strict) })
      printDelivery(result)
      if (opts.report) {
        const { collection, report, ...rest } = result
        writeFileSync(resolve(opts.report), json({ ...rest, collection: collection.id, expected: rest.expected.length, conforming: rest.conforming.map((r) => r.file), refused: rest.refused.map((r) => r.file), outOfScope: rest.outOfScope.map((r) => r.file), report: report.map(({ master, ...r }) => r) }))
      }
      process.exit(result.failures.length ? 1 : 0)
    }
    case 'import': {
      if (!args.length || !opts.lot || !opts.source || !opts['delivery-version']) usage('import needs <dir>, --lot, --source and --delivery-version')
      const result = importDelivery(resolve(args[0]), loadRegistry(root), opts.collection ?? 'registre', opts.lot, { source: opts.source, deliveryVersion: opts['delivery-version'] })
      printDelivery(result)
      if (result.failures.length) process.exit(1)
      console.log(`Imported ${result.written.length} master(s)${result.replaced?.length ? `, replaced: ${result.replaced.join(', ')}` : ''}. Next: npm run manifest && npm run check`)
      process.exit(0)
    }
    case 'manifest': {
      const registry = loadRegistry(root)
      for (const c of registry.collections.values()) {
        writeFileSync(join(c.dir, 'manifest.json'), manifestFor(c, registry.catalog))
        console.log(`collections/${c.id}/manifest.json (${c.files.size} masters)`)
      }
      for (const [pkg, outputs] of buildPackages(loadRegistry(root))) {
        writeFileSync(join(root, lockPath(pkg)), distLock(outputs))
        console.log(`${lockPath(pkg)} (${outputs.size} files)`)
      }
      process.exit(0)
    }
    case 'build': {
      if (opts.package && !PACKAGES.includes(opts.package)) usage(`unknown package ${opts.package} (expected one of: ${PACKAGES.join(', ')})`)
      const built = buildPackages(loadRegistry(root))
      for (const [pkg, outputs] of built) {
        if (opts.package && pkg !== opts.package) continue
        let out
        if (opts.out) {
          out = resolve(opts.package ? opts.out : join(opts.out, pkg))
          if (existsSync(out) && readdirSync(out).length) throw new Error(`${out} is not empty; --out needs an empty or missing directory`)
        } else {
          // packages/<pkg>/dist is generated and ignored by git: replace it so no stale file can be packed.
          out = join(root, 'packages', pkg, 'dist')
          rmSync(out, { recursive: true, force: true })
        }
        for (const [path, content] of outputs) {
          const target = join(out, path)
          mkdirSync(dirname(target), { recursive: true })
          writeFileSync(target, content)
        }
        console.log(`@pictarel/${pkg}: ${outputs.size} files written to ${out}`)
      }
      process.exit(0)
    }
    default:
      usage(`unknown command ${command}`)
  }
} catch (err) {
  if (err instanceof UsageError) usage(err.message)
  console.error(`error: ${err.message}`)
  process.exit(1)
}
