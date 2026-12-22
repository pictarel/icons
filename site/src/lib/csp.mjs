// Content Security Policy of the portal, emitted by Astro as a <meta> element on
// every page (GitHub Pages cannot send headers). Defence in depth: the build audit
// already refuses third-party loads and inline handlers; the policy makes the browser
// refuse them too, should a document ever slip one through.
import { createHash } from 'node:crypto'
import { DEFAULT_INK, INKS } from './inks.mjs'

// The only inline script: applies the theme and the chosen ink before first paint, so
// neither flashes. Kept on one line so the hash below matches the emitted bytes exactly.
// A stored value is never trusted: only the listed ids reach the document. A page
// transition the browser gives up on (resize, slow page) is not an error of the page.
export const THEME_SCRIPT = `(function(){var e=document.documentElement,s=null,i=null;try{s=localStorage.getItem('pictarel-theme');i=localStorage.getItem('pictarel-ink')}catch(x){}var d=s?s==='dark':window.matchMedia('(prefers-color-scheme: dark)').matches;e.dataset.theme=d?'dark':'light';function q(){}function w(v){var t=v.viewTransition;if(t){t.ready.catch(q);t.finished.catch(q);t.updateCallbackDone.catch(q)}}window.addEventListener('pageswap',w);window.addEventListener('pagereveal',w);e.dataset.ink=${JSON.stringify(INKS.map((i) => i.id)).replaceAll('"', "'")}.includes(i)?i:'${DEFAULT_INK}'})()`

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
