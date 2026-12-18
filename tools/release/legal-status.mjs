// Legal conditions of the publication gate (docs/legal/status.json). Each condition is
// validated by the owners with a date, in a reviewed pull request; until every condition
// carries one, the release rehearsal reports a blocker and the publish job refuses to run.
// Fails closed: a missing, unreadable or malformed file is itself a blocker.
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

export const LEGAL_STATUS = 'docs/legal/status.json'
const DATE = /^\d{4}-\d{2}-\d{2}$/

export function legalBlockers(status) {
  if (!status || status.schema !== 'pictarel.legal-status/1') return [`${LEGAL_STATUS}: unknown schema`]
  if (!Array.isArray(status.conditions) || status.conditions.length === 0) return [`${LEGAL_STATUS}: no condition listed`]
  const blockers = []
  const seen = new Set()
  for (const c of status.conditions) {
    if (!c || typeof c.id !== 'string' || !/^[a-z0-9-]+$/.test(c.id) || typeof c.condition !== 'string' || !c.condition.trim()) {
      blockers.push(`${LEGAL_STATUS}: malformed condition ${JSON.stringify(c?.id ?? c)}`)
      continue
    }
    if (seen.has(c.id)) blockers.push(`${LEGAL_STATUS}: condition ${c.id} listed twice`)
    seen.add(c.id)
    if (c.validated === null || c.validated === undefined) blockers.push(`legal condition not validated: ${c.id}`)
    else if (typeof c.validated !== 'string' || !DATE.test(c.validated) || Number.isNaN(Date.parse(c.validated))) blockers.push(`${LEGAL_STATUS}: condition ${c.id} has an invalid date ${JSON.stringify(c.validated)}`)
  }
  return blockers
}

export function readLegalBlockers(root) {
  const file = join(root, LEGAL_STATUS)
  if (!existsSync(file)) return [`${LEGAL_STATUS} is missing`]
  try { return legalBlockers(JSON.parse(readFileSync(file, 'utf8'))) } catch (e) { return [`${LEGAL_STATUS}: ${e.message}`] }
}
