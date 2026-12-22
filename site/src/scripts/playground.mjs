// Detail page playground: size, color, accent and bold, only where the icon
// supports them. State is shareable through the URL (?size=&color=&accent=&bold=).
import { safeColor, safeSize, svgElement, svgString } from '../lib/svg.mjs'
import { snippet, snippetProps } from '../lib/snippets.mjs'
import { INKS, inkHex } from '../lib/inks.mjs'
import { currentInk, setInk } from './ink.mjs'

const root = document.querySelector('[data-playground]')
const dataEl = document.querySelector('script[data-icon]')
if (root && dataEl) init(root, JSON.parse(dataEl.textContent))

function init(root, icon) {
  // Swatch colors through the CSSOM: the CSP allows no inline style attribute.
  for (const el of root.querySelectorAll('.swatch')) {
    const value = safeColor(el.dataset.color ?? el.dataset.accent)
    if (value) el.style.setProperty('--sw', value)
  }
  const params = new URLSearchParams(location.search)
  // Without ?accent= the drawing starts in the ink of the portal. ?accent=none is one ink.
  const asked = params.get('accent')
  const startAccent = asked === 'none' ? '' : safeColor(asked) ?? inkHex(currentInk())
  let accentChosen = asked === 'none' || Boolean(safeColor(asked))
  const state = {
    size: safeSize(params.get('size')),
    color: safeColor(params.get('color')) ?? '',
    accent: icon.accent ? startAccent : '',
    bold: icon.bold && params.get('bold') === '1',
    tab: 'svg',
  }
  const codeEl = root.querySelector('[data-code]')
  const note = root.querySelector('[data-code-note]')
  const errorEl = root.querySelector('[data-hex-error]')

  const options = (size) => ({ size, color: state.color, accent: state.accent, bold: state.bold, boldAllowed: icon.bold })
  const customSvg = () => svgString(icon.layers, icon.contract, { ...options(state.size), export: true, pretty: true })

  const render = () => {
    for (const el of root.querySelectorAll('[data-preview]')) {
      el.replaceChildren(svgElement(icon.layers, icon.contract, options(240), { class: 'pi pi-raw' }))
    }
    for (const el of root.querySelectorAll('[data-preview-size]')) {
      el.replaceChildren(svgElement(icon.layers, icon.contract, options(Number(el.dataset.previewSize)), { class: 'pi pi-raw' }))
    }
    for (const b of root.querySelectorAll('[data-size]')) b.setAttribute('aria-pressed', String(Number(b.dataset.size) === state.size))
    for (const b of root.querySelectorAll('[data-color]')) b.setAttribute('aria-pressed', String(b.dataset.color === state.color))
    for (const b of root.querySelectorAll('[data-accent]')) b.setAttribute('aria-pressed', String(b.dataset.accent === state.accent))
    root.querySelector('[data-bold]')?.setAttribute('aria-checked', String(state.bold))
    renderCode()
    syncUrl()
  }

  const renderCode = () => {
    let text
    if (state.tab === 'master') {
      text = icon.master
      note.textContent = note.dataset.noteMaster
    } else if (state.tab === 'svg') {
      text = customSvg()
      note.textContent = note.dataset.noteCustom
    } else {
      text = snippet(state.tab, icon, snippetProps(state, icon))
      note.textContent = note.dataset.notePackage
    }
    codeEl.textContent = text
  }

  const syncUrl = () => {
    const p = new URLSearchParams(location.search)
    const set = (k, v) => (v ? p.set(k, v) : p.delete(k))
    set('size', state.size !== 24 ? String(state.size) : '')
    set('color', state.color)
    // Written only once chosen, so a shared link shows the same colors to everyone.
    set('accent', icon.accent && accentChosen ? state.accent || 'none' : '')
    set('bold', state.bold ? '1' : '')
    const qs = p.toString()
    history.replaceState(history.state, '', `${location.pathname}${qs ? `?${qs}` : ''}${location.hash}`)
  }

  for (const b of root.querySelectorAll('[data-size]')) b.addEventListener('click', () => { state.size = Number(b.dataset.size); render() })
  for (const b of root.querySelectorAll('[data-color]')) b.addEventListener('click', () => { state.color = b.dataset.color; clearHex('color'); render() })
  for (const b of root.querySelectorAll('[data-accent]')) b.addEventListener('click', () => {
    state.accent = b.dataset.accent
    accentChosen = true
    clearHex('accent')
    // The swatches are the inks of the portal: the page is printed in the chosen one.
    setInk(INKS.find((i) => i.hex === state.accent).id)
    render()
  })
  root.querySelector('[data-bold]')?.addEventListener('click', () => { state.bold = !state.bold; render() })
  // Phone layout: one preview at a time; the choice is presentational and is not kept in the URL.
  const stages = root.querySelector('[data-stage-shown]')
  for (const b of root.querySelectorAll('[data-stage]')) b.addEventListener('click', () => {
    stages.dataset.stageShown = b.dataset.stage
    for (const o of root.querySelectorAll('[data-stage]')) o.setAttribute('aria-pressed', String(o === b))
  })

  const hexInputs = Object.fromEntries([...root.querySelectorAll('[data-hex]')].map((el) => [el.dataset.hex, el]))
  const clearHex = (key) => { const el = hexInputs[key]; if (el) { el.value = ''; el.removeAttribute('aria-invalid') } ; updateError() }
  const updateError = () => { errorEl.hidden = !Object.values(hexInputs).some((el) => el.getAttribute('aria-invalid') === 'true') }
  for (const [key, el] of Object.entries(hexInputs)) {
    if (state[key] && !root.querySelector(`[data-${key}="${state[key]}"]`)) el.value = state[key]
    el.addEventListener('input', () => {
      const raw = el.value.trim()
      const value = safeColor(raw.startsWith('#') ? raw : `#${raw}`)
      if (!raw) { el.removeAttribute('aria-invalid'); updateError(); return }
      if (!value) { el.setAttribute('aria-invalid', 'true'); updateError(); return }
      el.removeAttribute('aria-invalid')
      updateError()
      state[key] = value
      if (key === 'accent') accentChosen = true
      render()
    })
  }

  // Tabs (automatic activation, arrow keys).
  const tabs = [...root.querySelectorAll('[role="tab"]')]
  const panel = root.querySelector('[role="tabpanel"]')
  const selectTab = (tab, focus) => {
    for (const t of tabs) {
      const on = t === tab
      t.setAttribute('aria-selected', String(on))
      t.tabIndex = on ? 0 : -1
    }
    panel.setAttribute('aria-labelledby', tab.id)
    state.tab = tab.dataset.tab
    if (focus) tab.focus()
    renderCode()
  }
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => selectTab(t, false))
    t.addEventListener('keydown', (e) => {
      const next = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key]
      if (next === undefined) return
      e.preventDefault()
      selectTab(tabs[(next + tabs.length) % tabs.length], true)
    })
  })

  // Copy and download.
  const copyButton = root.querySelector('[data-copy]')
  const copyText = copyButton.querySelector('[data-copy-text]')
  const status = root.querySelector('[data-copy-status]')
  copyButton.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(codeEl.textContent)
      copyText.textContent = icon.strings.copied
      copyButton.dataset.state = 'done'
    } catch {
      copyText.textContent = icon.strings.failed
    }
    status.textContent = copyText.textContent
    setTimeout(() => { copyText.textContent = icon.strings.copy; delete copyButton.dataset.state }, 1600)
  })
  root.querySelector('[data-download-custom]').addEventListener('click', () => {
    const url = URL.createObjectURL(new Blob([customSvg()], { type: 'image/svg+xml' }))
    const a = document.createElement('a')
    a.href = url
    a.download = `${icon.name}-custom.svg`
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  })

  render()
}
