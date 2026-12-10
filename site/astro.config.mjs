// Static portal. The same build serves two deployments:
//   GitHub Pages project site  https://pictarel.github.io/icons/   (default)
//   a future custom domain     PICTAREL_SITE=https://example.org PICTAREL_BASE=/
// Every internal URL goes through import.meta.env.BASE_URL, so nothing is hard-coded.
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'astro/config'
import { unified } from '@astrojs/markdown-remark'
import { rewriteRepoLinks } from './src/lib/repo-links.mjs'
import { focusablePre } from './src/lib/rehype-pre.mjs'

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
  markdown: { syntaxHighlight: false, processor: unified({ rehypePlugins: [rewriteRepoLinks, focusablePre] }) },
  vite: {
    // The site reads the catalog and masters through @pictarel/core, one level up.
    server: { fs: { allow: [fileURLToPath(new URL('..', import.meta.url))] } },
    build: { sourcemap: false },
  },
})
