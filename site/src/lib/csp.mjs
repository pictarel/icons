// Content Security Policy of the portal, emitted by Astro as a <meta> element on
// every page (GitHub Pages cannot send headers). Defence in depth: the build audit
// already refuses third-party loads and inline handlers; the policy makes the browser
// refuse them too, should a document ever slip one through.
import { createHash } from 'node:crypto'

// The only inline script: picks the theme before first paint. Kept on one line so
// the hash below matches the emitted bytes exactly.
export const THEME_SCRIPT = "(function(){var s=null;try{s=localStorage.getItem('pictarel-theme')}catch(e){}var d=s?s==='dark':window.matchMedia('(prefers-color-scheme: dark)').matches;document.documentElement.dataset.theme=d?'dark':'light'})()"

export const THEME_SCRIPT_HASH = `sha256-${createHash('sha256').update(THEME_SCRIPT).digest('base64')}`

// Astro adds script-src and style-src with 'self' and the hashes of what it emits.
export const CSP_DIRECTIVES = [
  "default-src 'none'",
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'self'",
  "base-uri 'none'",
  "form-action 'none'",
]
