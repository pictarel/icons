// robots.txt with the absolute sitemap URL. Crawlers read robots.txt only at the root
// of a host: under the GitHub Pages project path (/icons/) this file is informative;
// on a custom domain served at the root it takes effect.
import type { APIRoute } from 'astro'

export const GET: APIRoute = ({ site }) => {
  const sitemap = new URL(`${import.meta.env.BASE_URL}sitemap.xml`, site).href
  return new Response(`User-agent: *\nAllow: /\n\nSitemap: ${sitemap}\n`, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
}
