// The portal's own address may sit under the company domain (owners' decision, 2026-12-17).
// The build audit allows that exact host where it appears as an address, and nothing else:
// the bare word, another subdomain or another spelling stays a private name.
export function ownHostRemover(site) {
  let host = ''
  try { host = site ? new URL(site).host.toLowerCase() : '' } catch { host = '' }
  if (!host) return (text) => text
  const escaped = host.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const re = new RegExp(`(?<![\\w.-])(?:https?:\\/\\/)?${escaped}(?![\\w.-])`, 'gi')
  return (text) => text.replace(re, '')
}
