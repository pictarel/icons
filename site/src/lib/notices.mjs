// Third-party material served by the portal, read at build time from the installed
// packages: the notice shown is the license file of the exact version that is served.
// The npm packages @pictarel/svg, react, vue and svelte contain no third-party material.
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const FONTS = [
  { family: 'Inter', pkg: '@fontsource/inter', use: { en: 'interface text', fr: 'texte de l’interface' } },
  { family: 'Instrument Serif', pkg: '@fontsource/instrument-serif', use: { en: 'display headings', fr: 'grands titres' } },
  { family: 'IBM Plex Mono', pkg: '@fontsource/ibm-plex-mono', use: { en: 'code and figures', fr: 'code et chiffres' } },
]

export function fontNotices(siteRoot = process.cwd()) {
  return FONTS.map(({ family, pkg, use }) => {
    const dir = join(siteRoot, 'node_modules', pkg)
    const license = join(dir, 'LICENSE')
    if (!existsSync(license)) throw new Error(`${pkg}: LICENSE not found; the portal cannot serve a font without its notice`)
    const text = readFileSync(license, 'utf8').replace(/\r\n/g, '\n').trim()
    if (!/SIL Open Font License,? Version 1\.1/.test(text)) throw new Error(`${pkg}: LICENSE is not the SIL Open Font License 1.1`)
    const { version } = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'))
    return { family, pkg, version, use, text }
  })
}
