// The second ink: chosen on the cover, applied to the whole portal through the data-ink
// attribute, kept in this browser only. The field is wiped from the strips to the left
// while the accent layers of the wall change along the same diagonal (CSS delays).
import { DEFAULT_INK, INKS } from '../lib/inks.mjs'

const root = document.documentElement
const ids = INKS.map((i) => i.id)
export const currentInk = () => (ids.includes(root.dataset.ink) ? root.dataset.ink : DEFAULT_INK)

const still = window.matchMedia('(prefers-reduced-motion: reduce)')
const buttons = [...document.querySelectorAll('[data-ink-choice]')]
const field = document.querySelector('[data-field]')

const mark = () => { for (const b of buttons) b.setAttribute('aria-pressed', String(b.dataset.inkChoice === currentInk())) }

/** Prints the portal in another ink and remembers it. */
export function setInk(id) {
  if (!ids.includes(id) || id === currentInk()) return
  const before = field && getComputedStyle(field).backgroundColor
  root.dataset.ink = id
  try { localStorage.setItem('pictarel-ink', id) } catch {}
  mark()
  document.dispatchEvent(new CustomEvent('pictarel:ink', { detail: id }))
  if (!field?.animate || still.matches) return
  const old = document.createElement('span')
  old.className = 'flood'
  old.style.backgroundColor = before
  field.prepend(old)
  old.animate([{ clipPath: 'inset(0 0 0 0)' }, { clipPath: 'inset(0 100% 0 0)' }], { duration: 720, easing: 'cubic-bezier(0.65, 0, 0.15, 1)', fill: 'forwards' })
    .finished.catch(() => {}).then(() => old.remove())
  // The emblem goes back through the press: its second plate slides into register again.
  for (const p of field.querySelectorAll('.emblem [data-kz-tone]')) {
    p.animate([{ transform: 'translate(2.2px, -1.6px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 620, delay: 260, easing: 'cubic-bezier(0.16, 1, 0.3, 1)', fill: 'backwards' })
  }
}
buttons.forEach((b, i) => {
  b.addEventListener('click', () => setInk(b.dataset.inkChoice))
  b.addEventListener('keydown', (e) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]
    if (!step) return
    e.preventDefault()
    buttons[(i + step + buttons.length) % buttons.length].focus()
  })
})
mark()

// Install command of the cover.
const install = document.querySelector('[data-install]')
if (install) {
  const code = install.querySelector('[data-install-code]')
  const status = install.querySelector('[data-install-status]')
  const packages = [...install.querySelectorAll('[data-package]')]
  for (const b of packages) b.addEventListener('click', () => {
    for (const o of packages) o.setAttribute('aria-pressed', String(o === b))
    code.textContent = `npm install @pictarel/${b.dataset.package}`
  })
  let timer = 0
  install.querySelector('[data-install-copy]').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(code.textContent)
      install.dataset.state = 'done'
      status.textContent = install.dataset.copied
    } catch {
      status.textContent = install.dataset.failed
    }
    clearTimeout(timer)
    timer = setTimeout(() => { delete install.dataset.state; status.textContent = '' }, 1800)
  })
}
