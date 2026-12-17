// Sitemap of every localized page, with its language alternates. Absolute URLs come
// from the configured site and base, so the same build works on the GitHub Pages
// address and on a future custom domain.
import type { APIRoute } from 'astro'
import { getCollection } from 'astro:content'
import { icons } from '../lib/data.mjs'
import { LOCALES, docId, localized } from '../lib/i18n.mjs'

export const GET: APIRoute = async ({ site }) => {
  const base = import.meta.env.BASE_URL
  const abs = (path: string) => new URL(`${base}${path}`, site).href
  const docs = [...new Set((await getCollection('docs')).map((e) => docId(e.id).page))]
  const paths = [
    '',
    'guide/',
    'changelog/',
    'contribute/',
    'notices/',
    ...docs.map((page) => (page === 'index' ? 'docs/' : `docs/${page}/`)),
    ...icons.map((i) => `icon/${i.name}/`),
  ]
  const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;')
  const urls = paths.flatMap((path) => LOCALES.map((lang: string) => {
    const links = LOCALES.map((l: string) => `    <xhtml:link rel="alternate" hreflang="${l}" href="${esc(abs(localized(l, path)))}"/>`).join('\n')
    return `  <url>\n    <loc>${esc(abs(localized(lang, path)))}</loc>\n${links}\n  </url>`
  }))
  const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join('\n')}\n</urlset>\n`
  return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } })
}
