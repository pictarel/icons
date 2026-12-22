// Static portal. The same build serves two deployments:
//   GitHub Pages project site  https://pictarel.github.io/icons/   (default)
//   a future custom domain     PICTAREL_SITE=https://example.org PICTAREL_BASE=/
// Every internal URL goes through import.meta.env.BASE_URL, so nothing is hard-coded.
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'astro/config'
import { unified } from '@astrojs/markdown-remark'
import { rewriteRepoLinks } from './src/lib/repo-links.mjs'
import { focusablePre } from './src/lib/rehype-pre.mjs'
import { sanitizeHtml } from './src/lib/rehype-sanitize.mjs'
import { CSP_DIRECTIVES, THEME_SCRIPT_HASH } from './src/lib/csp.mjs'

const site = process.env.PICTAREL_SITE ?? 'https://pictarel.github.io'
const base = process.env.PICTAREL_BASE ?? '/icons/'

export default defineConfig({
  site,
  base,
  trailingSlash: 'always',
  build: { format: 'directory', assets: '_assets' },
  compressHTML: true,
  // No telemetry from the dev server either.
  devToolbar: { enabled: false },
  // Repository documents keep their links working on the portal (see repo-links.mjs).
  // Code is shown in the portal ink, without a highlighting theme: same contrast
  // in both themes, no extra CSS or JS.
  markdown: { syntaxHighlight: false, processor: unified({ rehypePlugins: [sanitizeHtml, rewriteRepoLinks, focusablePre] }) },
  // Hash-based policy in a <meta> element on every page (see src/lib/csp.mjs).
  security: { csp: { algorithm: 'SHA-256', directives: CSP_DIRECTIVES, scriptDirective: { hashes: [THEME_SCRIPT_HASH] } } },
  vite: {
    // The site reads the catalog and masters through @pictarel/core, one level up.
    server: { fs: { allow: [fileURLToPath(new URL('..', import.meta.url))] } },
    // One stylesheet for every page: the next page finds it in cache, so the browser accepts
    // the transition between pages (a stylesheet still loading makes Chromium refuse it).
    build: { sourcemap: false, cssCodeSplit: false },
  },
})
