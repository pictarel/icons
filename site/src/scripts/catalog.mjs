// Catalog enhancement: search, filters, shareable URL state, lazy geometry and the
// inspector. The server-rendered grid works without this script (tiles are links).
import { prepare, search } from '../lib/catalog-index.mjs'
import { svgElement, svgString } from '../lib/svg.mjs'
import { shortSnippet, snippetProps } from '../lib/snippets.mjs'
import { DEFAULT_INK, inkHex } from '../lib/inks.mjs'
import { currentInk } from './ink.mjs'
import { componentName } from '../../../packages/core/src/targets/shared.mjs'

const root = document.querySelector('[data-catalog]')
if (root) init(root)

function init(root) {
  const lang = document.documentElement.dataset.lang || 'en'
  const strings = JSON.parse(root.querySelector('[data-strings]').textContent)
  const nf = new Intl.NumberFormat(lang === 'fr' ? 'fr-FR' : 'en-US')
  const total = Number(root.dataset.total)
  const list = root.querySelector('[data-tiles]')
  // One list per family, plus a flat one for ranked results: a search moves its tiles there.
  const results = list.querySelector('[data-results]')
  const groups = [...list.querySelectorAll('[data-group]')].map((el) => {
    const ul = el.querySelector('ul')
    return { el, ul, items: [...ul.children], count: el.querySelector('[data-group-count]') }
  })
  const items = groups.flatMap((g) => g.items)
  const byName = new Map(items.map((li) => [li.dataset.name, li]))
  const input = root.querySelector('[data-search]')
  const clear = root.querySelector('[data-clear]')
  const status = root.querySelector('[data-search-status]')
  const loadError = root.querySelector('[data-load-error]')
  const countEl = root.querySelector('[data-count]')
  const empty = root.querySelector('[data-empty]')
  const familyButtons = [...root.querySelectorAll('[data-family]')].filter((b) => b.tagName === 'BUTTON')
  const inspector = root.querySelector('[data-inspector]')
  const mobile = window.matchMedia('(max-width: 760px)')

  // ---------- data ----------
  let indexPromise = null
  let index = null
  let rows = null
  let rowByName = null
  const loadIndex = () => {
    indexPromise ??= fetch(root.dataset.index).then((r) => {
      if (!r.ok) throw new Error(`index ${r.status}`)
      return r.json()
    }).then((data) => {
      index = data
      rows = prepare(data)
      rowByName = new Map(data.icons.map((r) => [r[0], r]))
      return data
    }, (err) => {
      // A failed request (offline, or aborted by a navigation) is not cached: the
      // next use asks again.
      indexPromise = null
      throw err
    })
    return indexPromise
  }
  const geometry = new Map()
  const loadFamily = (family) => {
    if (!geometry.has(family)) {
      geometry.set(family, fetch(`${root.dataset.geometry}${family}.json`).then((r) => {
        if (!r.ok) throw new Error(`geometry ${family} ${r.status}`)
        return r.json()
      }).then((d) => d.icons, (err) => {
        geometry.delete(family)
        throw err
      }))
    }
    return geometry.get(family)
  }
  const layersOf = async (name) => (await loadFamily(byName.get(name).dataset.family))[name]

  // ---------- lazy painting ----------
  const paint = async (li) => {
    const slot = li.querySelector('.tile-icon')
    if (slot.dataset.painted) return
    slot.dataset.painted = '1'
    try {
      const [layers, data] = await Promise.all([layersOf(li.dataset.name), loadIndex()])
      slot.replaceChildren(svgElement(layers, data.contract, { size: 32 }, { class: 'pi' }))
    } catch {
      delete slot.dataset.painted
    }
  }
  const observer = 'IntersectionObserver' in window
    ? new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) { observer.unobserve(e.target); paint(e.target) }
    }, { rootMargin: '320px 0px' })
    : null
  for (const li of items) {
    if (li.querySelector('.tile-icon').dataset.painted) continue
    if (observer) observer.observe(li)
    else paint(li)
  }

  // ---------- state ----------
  const params = new URLSearchParams(location.search)
  const state = {
    query: params.get('q') ?? '',
    family: familyButtons.some((b) => b.dataset.family === params.get('family')) ? params.get('family') : '',
    kind: ['all', 'default', 'filled', 'signal', 'mirror', 'bold'].includes(params.get('variant')) ? params.get('variant') : 'all',
    selected: byName.has(params.get('icon')) ? params.get('icon') : (list.querySelector('[aria-current="true"]')?.closest('li').dataset.name ?? items[0].dataset.name),
  }

  const syncUrl = () => {
    const p = new URLSearchParams(location.search)
    const set = (k, v, empty) => (v && v !== empty ? p.set(k, v) : p.delete(k))
    set('q', state.query.trim(), '')
    set('family', state.family, '')
    set('variant', state.kind, 'all')
    set('icon', state.selected, '')
    const qs = p.toString()
    history.replaceState(history.state, '', `${location.pathname}${qs ? `?${qs}` : ''}${location.hash}`)
  }

  // ---------- filtering ----------
  let wasRanked = false
  let namesOn = false
  const showNames = () => { root.dataset.names = namesOn || root.dataset.short === 'true' ? 'on' : 'off' }
  const apply = () => {
    let names
    if (state.query.trim() && !rows) {
      status.textContent = strings.loading
      loadIndex().then(apply, () => { status.textContent = ''; loadError.hidden = false })
      return
    }
    if (rows) names = search(rows, { query: state.query, family: state.family, kind: state.kind })
    else {
      names = items.filter((li) => (!state.family || li.dataset.family === state.family) &&
        (state.kind === 'all' || (state.kind === 'bold' ? li.dataset.bold === '1' : li.dataset.kind === state.kind))).map((li) => li.dataset.name)
    }
    const visible = new Set(names)
    for (const li of items) li.hidden = !visible.has(li.dataset.name)
    // Ranked results share one flat list; without a query every tile is back in its family.
    const ranked = Boolean(state.query.trim())
    if (wasRanked) for (const g of groups) g.ul.append(...g.items)
    if (ranked) results.append(...names.map((name) => byName.get(name)))
    wasRanked = ranked
    results.hidden = !ranked
    // A short list of results reads better with its names.
    root.dataset.short = String(ranked && names.length <= 24)
    showNames()
    for (const g of groups) {
      const shown = ranked ? 0 : g.items.filter((li) => !li.hidden).length
      g.el.hidden = shown === 0
      if (shown) g.count.textContent = nf.format(shown)
    }
    const n = names.length
    countEl.textContent = n === total ? (n === 1 ? strings.one : strings.many).replace('{n}', nf.format(n))
      : strings.of.replace('{n}', nf.format(n)).replace('{total}', nf.format(total))
    status.textContent = ''
    loadError.hidden = true
    empty.hidden = n > 0
    clear.hidden = !state.query
    resetRoving(names[0])
    syncUrl()
    toWall()
  }

  // The rail rings the family under the toolbar while the whole wall is shown.
  const rail = new Map([...root.querySelectorAll('[data-families] [data-family]')].map((b) => [b.dataset.family, b]))
  let near = null
  const ring = (id) => {
    if (near === id) return
    if (near) delete rail.get(near)?.dataset.near
    near = id
    const b = id && rail.get(id)
    if (!b) return
    b.dataset.near = 'true'
    const box = b.closest('ul')
    if (box.scrollHeight > box.clientHeight && (b.offsetTop < box.scrollTop + 40 || b.offsetTop + b.offsetHeight > box.scrollTop + box.clientHeight - 40)) {
      box.scrollTo({ top: b.offsetTop - box.clientHeight / 3, behavior: 'smooth' })
    }
  }
  const inView = new Set()
  const spy = new IntersectionObserver((entries) => {
    for (const e of entries) e.isIntersecting ? inView.add(e.target.dataset.group) : inView.delete(e.target.dataset.group)
    ring(state.family ? null : groups.map((g) => g.el.dataset.group).find((id) => inView.has(id)) ?? null)
  }, { rootMargin: '-90px 0px -70% 0px' })
  for (const g of groups) spy.observe(g.el)

  // Filtering from deep in the wall brings its first results back under the toolbar.
  let started = false
  const toWall = () => {
    if (started && root.getBoundingClientRect().top < -1) root.scrollIntoView({ block: 'start', behavior: 'instant' })
  }

  // ---------- search field ----------
  input.value = state.query
  let timer = 0
  input.addEventListener('input', () => {
    clearTimeout(timer)
    timer = setTimeout(() => { state.query = input.value; apply() }, 60)
  })
  // Warm-up requests: a failure is retried when the index is actually needed.
  const warm = () => { loadIndex().catch(() => {}) }
  input.addEventListener('focus', warm, { once: true })
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && input.value) { e.preventDefault(); clearSearch() }
    if (e.key === 'ArrowDown' || e.key === 'Enter') {
      const first = list.querySelector('li:not([hidden]) [data-tile]')
      if (first && (e.key === 'ArrowDown' || state.query)) { e.preventDefault(); first.focus() }
    }
  })
  const clearSearch = () => { input.value = ''; state.query = ''; apply(); input.focus() }
  clear.addEventListener('click', clearSearch)
  root.querySelector('[data-reset]').addEventListener('click', () => {
    input.value = ''
    Object.assign(state, { query: '', family: '', kind: 'all' })
    setFamily('')
    setKind('all')
    apply()
    input.focus()
  })
  // "/" focuses the search, as in most catalogs.
  document.addEventListener('keydown', (e) => {
    if (e.key === '/' && !e.ctrlKey && !e.metaKey && !/^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName ?? '')) {
      e.preventDefault()
      input.focus()
    }
  })

  // ---------- families ----------
  const setFamily = (id) => {
    state.family = id
    for (const b of familyButtons) b.setAttribute('aria-pressed', String(b.dataset.family === id))
    // On narrow screens the families scroll sideways: keep the active one in view.
    const active = familyButtons.find((b) => b.dataset.family === id)
    const row = active?.closest('ul')
    if (row && row.scrollWidth > row.clientWidth) {
      row.scrollLeft = active.offsetLeft - (row.clientWidth - active.offsetWidth) / 2
    }
  }
  for (const b of familyButtons) b.addEventListener('click', () => { setFamily(b.dataset.family); apply() })

  // ---------- variant listbox ----------
  const lb = root.querySelector('[data-listbox]')
  const lbButton = lb.querySelector('[data-listbox-button]')
  const lbList = lb.querySelector('[data-listbox-options]')
  const lbValue = lb.querySelector('[data-listbox-value]')
  const options = [...lbList.querySelectorAll('[role="option"]')]
  let active = 0
  const setKind = (kind) => {
    state.kind = kind
    for (const o of options) o.setAttribute('aria-selected', String(o.dataset.value === kind))
    lbValue.textContent = strings.variants[kind]
    lb.dataset.kind = kind
  }
  const highlight = (i) => {
    active = (i + options.length) % options.length
    options.forEach((o, j) => (o.dataset.active = String(j === active)))
    lbList.setAttribute('aria-activedescendant', options[active].id)
  }
  const openList = () => {
    lbList.hidden = false
    lbButton.setAttribute('aria-expanded', 'true')
    highlight(Math.max(0, options.findIndex((o) => o.dataset.value === state.kind)))
    lbList.focus()
  }
  const closeList = (focusButton = true) => {
    lbList.hidden = true
    lbButton.setAttribute('aria-expanded', 'false')
    if (focusButton) lbButton.focus()
  }
  const choose = (i) => { setKind(options[i].dataset.value); closeList(); apply() }
  lbButton.addEventListener('click', () => (lbList.hidden ? openList() : closeList()))
  lbButton.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); openList() }
  })
  lbList.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); highlight(active + 1) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); highlight(active - 1) }
    else if (e.key === 'Home') { e.preventDefault(); highlight(0) }
    else if (e.key === 'End') { e.preventDefault(); highlight(options.length - 1) }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(active) }
    else if (e.key === 'Escape' || e.key === 'Tab') { if (e.key === 'Escape') e.preventDefault(); closeList(e.key === 'Escape') }
  })
  options.forEach((o, i) => {
    o.addEventListener('click', () => choose(i))
    o.addEventListener('mousemove', () => highlight(i))
  })
  document.addEventListener('pointerdown', (e) => { if (!lbList.hidden && !lb.contains(e.target)) closeList(false) })

  // ---------- grid keyboard (roving tabindex) ----------
  const visibleTiles = () => [...list.querySelectorAll('li:not([hidden]) [data-tile]')]
  function resetRoving(firstName) {
    const current = list.querySelector('[data-tile][tabindex="0"]')
    const target = (state.selected && !byName.get(state.selected)?.hidden ? byName.get(state.selected) : byName.get(firstName))?.querySelector('[data-tile]')
    if (current && current !== target) current.tabIndex = -1
    if (target) target.tabIndex = 0
  }
  // Rows differ from one family to the next: look for the nearest tile of the next row.
  const vertical = (tiles, i, dir) => {
    const from = tiles[i].getBoundingClientRect()
    let best = i
    let row = null
    for (let k = i + dir; tiles[k]; k += dir) {
      const r = tiles[k].getBoundingClientRect()
      if (Math.abs(r.top - from.top) < 3) continue
      row ??= { top: r.top, gap: Infinity }
      if (Math.abs(r.top - row.top) > 3) break
      const gap = Math.abs(r.left - from.left)
      if (gap < row.gap) { row.gap = gap; best = k }
    }
    return best
  }
  list.addEventListener('keydown', (e) => {
    const tile = e.target.closest('[data-tile]')
    if (!tile) return
    const tiles = visibleTiles()
    const i = tiles.indexOf(tile)
    const to = { ArrowRight: () => i + 1, ArrowLeft: () => i - 1, ArrowDown: () => vertical(tiles, i, 1), ArrowUp: () => vertical(tiles, i, -1), Home: () => 0, End: () => tiles.length - 1 }[e.key]
    if (!to) {
      if (e.key === ' ') { e.preventDefault(); tile.click() }
      return
    }
    e.preventDefault()
    const next = tiles[Math.min(tiles.length - 1, Math.max(0, to()))]
    tile.tabIndex = -1
    next.tabIndex = 0
    next.focus()
  })

  // ---------- selection and inspector ----------
  list.addEventListener('click', (e) => {
    const tile = e.target.closest('[data-tile]')
    if (!tile || e.metaKey || e.ctrlKey || e.shiftKey || e.button > 0) return
    if (mobile.matches || !inspector) {
      // Phones follow the link: the drawing of the tile becomes the one of the icon page.
      tile.querySelector('.tile-icon').style.viewTransitionName = 'specimen'
      return
    }
    e.preventDefault()
    select(tile.closest('li').dataset.name)
  })

  const I = (k) => inspector?.querySelector(`[data-i="${k}"]`)
  const formats = inspector ? [...inspector.querySelectorAll('[data-format]')] : []
  let format = 'svg'
  let shown = null // { name, layers, contract, flags, component }

  async function select(name, { quiet = false } = {}) {
    state.selected = name
    for (const t of list.querySelectorAll('[data-tile][aria-current]')) t.removeAttribute('aria-current')
    const tile = byName.get(name)?.querySelector('[data-tile]')
    tile?.setAttribute('aria-current', 'true')
    resetRoving()
    if (!quiet) syncUrl()
    if (!inspector) return
    let data, layers
    try { [data, layers] = await Promise.all([loadIndex(), layersOf(name)]) } catch { return }
    if (state.selected !== name) return
    const row = rowByName.get(name)
    const fr = lang === 'fr'
    const fam = data.families[row[1]]
    shown = { name, layers, contract: data.contract, flags: row[3], component: componentName(name) }
    I('family').textContent = fr ? fam[2] : fam[1]
    I('label').textContent = fr ? row[5] : row[4]
    I('twin').textContent = fr ? row[4] : row[5]
    I('name').textContent = name
    I('meaning').textContent = fr ? row[7] : row[6]
    // A new node each time: its second plate slides into register again.
    I('specimen').replaceChildren(svgElement(layers, data.contract, { size: 144 }, { class: 'pi' }))
    for (const li of I('proofs').children) li.replaceChildren(svgElement(layers, data.contract, { size: Number(li.dataset.proof) }, { class: 'pi' }))
    I('accent').textContent = (row[3] & 2 ? inspector.dataset.lAccent : inspector.dataset.lMono).toLowerCase()
    I('bold').hidden = !(row[3] & 1)
    const download = I('download')
    download.href = `${root.dataset.svg}${name}.svg`
    download.setAttribute('download', `${name}.svg`)
    download.querySelector('[data-download-text]').textContent = byName.get(name)?.dataset.kind === 'mirror' ? inspector.dataset.lGenerated : inspector.dataset.lMaster
    I('actions').toggleAttribute('data-stack', byName.get(name)?.dataset.kind === 'mirror')
    I('detail').href = I('chip').href = `${root.dataset.detail}${name}/`
    renderCode()
  }

  // ---------- code to paste ----------
  // What is copied is what is shown: the accent layers carry the ink of the page.
  const codeText = () => {
    const allowed = { accent: Boolean(shown.flags & 2), bold: false }
    const accent = allowed.accent ? inkHex(currentInk()) : ''
    if (format === 'svg') return svgString(shown.layers, shown.contract, { accent, export: true, pretty: true })
    return shortSnippet(format, shown, snippetProps({ accent }, allowed))
  }
  const copyLabel = () => formats.find((b) => b.dataset.format === format).dataset.copyLabel
  const renderCode = () => {
    I('note').textContent = shown.flags & 2 ? inspector.dataset.lNote : inspector.dataset.lNoteMono
    I('code').textContent = codeText()
    I('code').parentElement.scrollTo(0, 0)
  }
  const refresh = () => (shown ? renderCode() : select(state.selected, { quiet: true }))
  for (const b of formats) b.addEventListener('click', () => {
    format = b.dataset.format
    for (const o of formats) o.setAttribute('aria-pressed', String(o === b))
    I('copy').querySelector('[data-copy-text]').textContent = copyLabel()
    refresh()
  })
  if (inspector) document.addEventListener('pictarel:ink', refresh)

  const copyButton = I('copy')
  let copyTimer = 0
  copyButton?.addEventListener('click', async () => {
    const label = copyButton.querySelector('[data-copy-text]')
    const live = inspector.querySelector('[data-copy-status]')
    try {
      if (!shown) await select(state.selected, { quiet: true })
      await navigator.clipboard.writeText(codeText())
      label.textContent = inspector.dataset.lCopied
      copyButton.dataset.state = 'done'
    } catch {
      label.textContent = inspector.dataset.lFailed
    }
    live.textContent = label.textContent
    clearTimeout(copyTimer)
    copyTimer = setTimeout(() => { label.textContent = copyLabel(); live.textContent = ''; delete copyButton.dataset.state }, 1600)
  })

  // ---------- names ----------
  const namesSwitch = root.querySelector('[data-names-switch]')
  namesSwitch.addEventListener('click', () => {
    namesOn = !namesOn
    namesSwitch.setAttribute('aria-checked', String(namesOn))
    showNames()
  })

  // ---------- start ----------
  setFamily(state.family)
  setKind(state.kind)
  if (state.query || state.family || state.kind !== 'all') apply()
  if (params.get('icon')) {
    select(state.selected, { quiet: true })
    byName.get(state.selected)?.scrollIntoView({ block: 'center' })
  } else if (inspector && currentInk() !== DEFAULT_INK && !mobile.matches) {
    // The page was rendered with the default ink: bring the code to the stored one.
    select(state.selected, { quiet: true })
  }
  started = true
  // Warm the search index once the page is idle.
  const idle = window.requestIdleCallback ?? ((fn) => setTimeout(fn, 1200))
  idle(warm)
}
