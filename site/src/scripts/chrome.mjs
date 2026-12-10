// Site chrome: theme toggle and mobile navigation. No storage other than the
// theme choice, kept in this browser only.
const root = document.documentElement

for (const button of document.querySelectorAll('[data-theme-toggle]')) {
  button.addEventListener('click', () => {
    const next = root.dataset.theme === 'dark' ? 'light' : 'dark'
    root.dataset.theme = next
    try { localStorage.setItem('pictarel-theme', next) } catch {}
  })
}

// Follow the system while the visitor has not chosen.
const media = window.matchMedia('(prefers-color-scheme: dark)')
media.addEventListener?.('change', (e) => {
  let stored = null
  try { stored = localStorage.getItem('pictarel-theme') } catch {}
  if (!stored) root.dataset.theme = e.matches ? 'dark' : 'light'
})

const toggle = document.querySelector('[data-menu-toggle]')
const nav = document.getElementById('site-nav')
if (toggle && nav) {
  const label = toggle.querySelector('[data-menu-label]')
  const set = (open) => {
    nav.dataset.open = String(open)
    toggle.setAttribute('aria-expanded', String(open))
    if (label) label.textContent = open ? toggle.dataset.closeLabel : toggle.dataset.openLabel
  }
  toggle.addEventListener('click', () => set(nav.dataset.open !== 'true'))
  nav.addEventListener('click', (e) => { if (e.target.closest('a')) set(false) })
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && nav.dataset.open === 'true') { set(false); toggle.focus() }
  })
}
