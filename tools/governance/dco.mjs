#!/usr/bin/env node
// Developer Certificate of Origin check for the commits of a pull request.
//
//   node tools/governance/dco.mjs <base-sha> <head-sha> [--enforce]
//
// Every non-merge commit in base..head must carry a "Signed-off-by: Name <email>"
// trailer whose e-mail matches the commit author's (case-insensitive). Without
// --enforce, missing sign-offs are reported and the exit code is 0: the DCO is
// prepared, not adopted (docs/legal/DCO.md). CI passes --enforce only when the
// repository variable DCO_REQUIRED is "true".
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const SIGN_OFF = /^Signed-off-by:\s*(.+?)\s*<([^<>\s]+@[^<>\s]+)>\s*$/gim
const SHA = /^[0-9a-f]{7,64}$/i

/** Sign-offs of a commit message: [{ name, email }]. */
export function signOffs(message) {
  return [...message.matchAll(SIGN_OFF)].map((m) => ({ name: m[1], email: m[2].toLowerCase() }))
}

/**
 * @param {{ sha: string, author: string, email: string, parents: number, message: string }[]} commits
 * @returns {{ sha: string, problem: string }[]}
 */
export function dcoProblems(commits) {
  const problems = []
  for (const c of commits) {
    if (c.parents > 1) continue
    const offs = signOffs(c.message)
    if (!offs.length) problems.push({ sha: c.sha, problem: 'no Signed-off-by trailer' })
    else if (!offs.some((o) => o.email === c.email.toLowerCase())) problems.push({ sha: c.sha, problem: `no sign-off by the author <${c.email}>` })
  }
  return problems
}

export function readCommits(base, head) {
  if (!SHA.test(base) || !SHA.test(head)) throw new Error('base and head must be commit SHAs')
  const raw = execFileSync('git', ['log', '--format=%H%x00%P%x00%an%x00%ae%x00%B%x1e', `${base}..${head}`], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })
  return raw.split('\x1e').map((r) => r.replace(/^\n/, '')).filter(Boolean).map((r) => {
    const [sha, parents, author, email, message] = r.split('\0')
    return { sha, parents: parents.trim() ? parents.trim().split(' ').length : 0, author, email, message }
  })
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [base, head] = process.argv.slice(2).filter((a) => !a.startsWith('--'))
  const enforce = process.argv.includes('--enforce')
  let commits
  try { commits = readCommits(base ?? '', head ?? '') } catch (err) {
    console.error(`usage: dco.mjs <base-sha> <head-sha> [--enforce]\n${err.message}`)
    process.exit(2)
  }
  const problems = dcoProblems(commits)
  for (const p of problems) console.log(`${p.sha.slice(0, 12)}: ${p.problem}`)
  const summary = `${commits.length} commit(s), ${problems.length} without a valid sign-off`
  if (!problems.length) console.log(`OK: ${summary}`)
  else if (enforce) { console.error(`FAILED: ${summary} (see docs/legal/DCO.md: git commit -s)`); process.exit(1) }
  else console.log(`REPORT ONLY: ${summary}; the DCO is not enforced yet (repository variable DCO_REQUIRED)`)
}
