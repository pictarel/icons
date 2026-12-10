// Patterns of resources that must never leave this repository, shared by the
// tracked-file scan (private-resources.mjs) and the release tarball check.
// Patterns are assembled from parts so this file does not match itself.
const j = (...parts) => new RegExp(parts.join(''), 'i')

export const RULES = [
  ['private catalog field', j('"(', ['code', 'refs'].join('_'), '|', ['legacy', 'symbols'].join('_'), '|', ['occurrences', 'web'].join('_'), ')"\\s*:')],
  ['conversation link', j('chat', '(gpt\\.com|\\.openai\\.com)/')],
  ['design-tool share link', j('figma\\.com/(design|file|board|proto)/[A-Za-z0-9]{10,}')],
  ['private key', j('-----BEGIN [A-Z ]*', 'PRIVATE KEY-----')],
  ['access token', j('\\b(gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,}|npm_[A-Za-z0-9]{36}|xox[abp]-[A-Za-z0-9-]{10,}|AKIA[0-9A-Z]{16})\\b')],
  ['IPv4 address', /\b(?!0\.0\.0\.0)(?:25[0-5]|2[0-4]\d|1?\d?\d)(?:\.(?:25[0-5]|2[0-4]\d|1?\d?\d)){3}\b/],
  ['e-mail address', /\b[A-Za-z0-9._%+-]+@(?![Ee][Xx][Aa][Mm][Pp][Ll][Ee]\.(?:[Cc][Oo][Mm]|[Oo][Rr][Gg])\b)[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/],
  ['local user path', j('([A-Z]:\\\\Users\\\\|/home/[a-z]|/Users/[A-Za-z])')],
]

// Product names of other repositories: allowed in this repository's history notes,
// never inside a published package.
export const PRODUCT_NAMES = [
  ['other product name', j('\\b(', ['kad', 'ryza'].join(''), '|', ['tey', 'vane'].join(''), '|', ['scola', 'pay'].join(''), ')\\b')],
]

/** Findings for one text, as "line: label". */
export function scanText(text, rules = RULES) {
  const findings = []
  text.split('\n').forEach((line, i) => {
    for (const [label, re] of rules) if (re.test(line)) findings.push(`${i + 1}: ${label}`)
  })
  return findings
}
