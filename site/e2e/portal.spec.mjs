// User journeys of the portal on desktop, in Chromium, Firefox and WebKit.
import { readFileSync } from 'node:fs'
import { test as plain } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { countOf, expect, test } from './fixtures.mjs'

const master = (name) => readFileSync(new URL(`../../collections/registre/svg/${name}.svg`, import.meta.url), 'utf8')

// Firefox on GitHub-hosted runners spends 15 to 20 s on the catalog page (1,252 tiles)
// before it answers, measured on every run since phase 3; the same build loads in under
// 1.2 s in Firefox elsewhere, and Chromium and WebKit are fast on the same runners. Only
// those tests get a longer budget; everything else keeps the default timeouts.
// Mitigation only: the cause is tracked in issue #5.
const slowCatalog = ({ browserName }) => browserName === 'firefox' && Boolean(process.env.CI)

test.describe('catalog', () => {
  test.slow(slowCatalog, 'Firefox on CI runners: catalog page')
  test('home shows the art direction and the whole catalog', async ({ page }) => {
    await page.goto('./')
    await expect(page).toHaveTitle(/Pictarel/)
    await expect(page.getByRole('heading', { level: 1, name: 'Registre' })).toBeVisible()
    await expect(page.locator('html')).toHaveAttribute('lang', 'en')
    expect(await countOf(page)).toBe(1252)
    await expect(page.locator('[data-tile]')).toHaveCount(1252)
    // The first screen of icons is painted at build time.
    await expect(page.locator('[data-tile] svg').first()).toBeVisible()
  })

  test('search ranks exact matches first and keeps the URL shareable', async ({ page }) => {
    await page.goto('./')
    const search = page.getByRole('textbox', { name: 'Search icons' })
    await search.fill('branche')
    await expect(page.locator('[data-tiles] li:not([hidden])').first()).toHaveAttribute('data-name', 'git-branch')
    await expect(page).toHaveURL(/[?&]q=branche/)
    await search.fill('check')
    await expect(page.locator('[data-tiles] li:not([hidden])').first()).toHaveAttribute('data-name', 'check')
    await page.reload()
    await expect(page.getByRole('textbox', { name: 'Search icons' })).toHaveValue('check')
    await expect(page.locator('[data-tiles] li:not([hidden])').first()).toHaveAttribute('data-name', 'check')
  })

  test('no result offers to reset, Escape clears the search', async ({ page }) => {
    await page.goto('./?q=zzqqxx')
    await expect(page.getByText('No icon matches this search.')).toBeVisible()
    await page.getByRole('button', { name: 'Reset filters' }).click()
    expect(await countOf(page)).toBe(1252)
    const search = page.getByRole('textbox', { name: 'Search icons' })
    await search.fill('wallet')
    await search.press('Escape')
    await expect(search).toHaveValue('')
  })

  test('family filter and variant listbox, by keyboard', async ({ page }) => {
    await page.goto('./')
    await page.getByRole('button', { name: /^Developer tools/ }).click()
    await expect(page).toHaveURL(/family=dev/)
    const devCount = await countOf(page)
    expect(devCount).toBeGreaterThan(5)
    expect(devCount).toBeLessThan(1252)
    await page.getByRole('button', { name: 'Whole catalog' }).click()

    const variant = page.getByRole('button', { name: /Variant/ })
    await variant.focus()
    await page.keyboard.press('ArrowDown')
    const listbox = page.getByRole('listbox', { name: 'Variant' })
    await expect(listbox).toBeVisible()
    await page.keyboard.press('End')
    await page.keyboard.press('Enter')
    await expect(listbox).toBeHidden()
    await expect(variant).toBeFocused()
    expect(await countOf(page)).toBe(10)
    await expect(page).toHaveURL(/variant=bold/)
    await page.goto('./?variant=mirror')
    expect(await countOf(page)).toBe(2)
  })

  test('grid is one tab stop with arrow navigation', async ({ page }) => {
    await page.goto('./')
    const tiles = page.locator('[data-tile]')
    await expect(page.locator('[data-tile][tabindex="0"]')).toHaveCount(1)
    await tiles.first().focus()
    await page.keyboard.press('ArrowRight')
    await expect(tiles.nth(1)).toBeFocused()
    await page.keyboard.press('ArrowDown')
    const focused = await page.evaluate(() => document.activeElement.closest('li').dataset.name)
    expect(focused).not.toBe(await tiles.nth(1).evaluate((t) => t.closest('li').dataset.name))
  })

  test('the inspector opens on the first tile of the grid', async ({ page }) => {
    await page.goto('./')
    const first = await page.locator('[data-tiles] li').first().getAttribute('data-name')
    await expect(page.locator('[data-inspector] [data-i="name"]')).toHaveText(first)
    await expect(page.locator('[data-tiles] li').first().locator('[data-tile]')).toHaveAttribute('aria-current', 'true')
  })

  test('selecting a tile updates the inspector and the URL', async ({ page }) => {
    await page.goto('./')
    await page.getByRole('textbox', { name: 'Search icons' }).fill('wallet')
    await page.locator('[data-tiles] li[data-name="wallet"] [data-tile]').click()
    const inspector = page.locator('[data-inspector]')
    await expect(inspector.getByRole('heading', { level: 2 })).toHaveText('Wallet')
    await expect(inspector.locator('[data-i="name"]')).toHaveText('wallet')
    await expect(page).toHaveURL(/icon=wallet/)
    await expect(inspector.getByRole('link', { name: 'Download master' })).toHaveAttribute('href', /\/svg\/wallet\.svg$/)
  })

  test('geometry is loaded lazily, per family', async ({ page }) => {
    const geometry = []
    page.on('request', (r) => { if (r.url().includes('/data/geometry/')) geometry.push(r.url()) })
    await page.goto('./')
    await page.waitForLoadState('networkidle')
    expect(geometry.length).toBeLessThan(10)
  })

  // Plain test: the failed request itself is logged by the browser, on purpose.
  plain('a failed index request is reported, not thrown, and retried on next use', async ({ page }) => {
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    let fail = true
    await page.route('**/data/catalog.json', (route) => (fail ? route.fulfill({ status: 503, body: '' }) : route.continue()))
    await page.goto('./?q=wallet')
    await expect(page.getByText('The search index could not be loaded.', { exact: false })).toBeVisible()
    fail = false
    const search = page.getByRole('textbox', { name: 'Search icons' })
    await search.fill('wallet ')
    await expect(page.locator('[data-tiles] li:not([hidden])').first()).toHaveAttribute('data-name', /wallet/)
    expect(errors).toEqual([])
  })
})

test.describe('icon page', () => {
  test('playground shows only supported controls and real code', async ({ page }) => {
    await page.goto('icon/check/')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Confirm')
    const bold = page.getByRole('switch', { name: 'Bold weight' })
    await expect(bold).toBeVisible()
    await bold.click()
    await expect(bold).toHaveAttribute('aria-checked', 'true')
    await page.getByRole('button', { name: '48' }).click()
    await expect(page.locator('[data-preview="light"] svg path').first()).toHaveAttribute('stroke-width', '2.25')
    await page.getByRole('tab', { name: 'React' }).click()
    await expect(page.locator('[data-code]')).toContainText("import { CheckIcon } from '@pictarel/react'")
    await expect(page.locator('[data-code]')).toContainText('<CheckIcon size={48} bold />')
    await expect(page).toHaveURL(/size=48/)
    await page.keyboard.press('ArrowRight')
    await expect(page.getByRole('tab', { name: 'Vue' })).toBeFocused()
    await expect(page.locator('[data-code]')).toContainText('<CheckIcon :size="48" bold />')
    // The check icon has no accent layer: no accent control.
    await expect(page.locator('[data-accent-control]')).toBeHidden()
  })

  test('accent only where the drawing has accent layers', async ({ page }) => {
    await page.goto('icon/git-branch/?accent=%23b42318')
    await expect(page.locator('[data-accent-control]')).toBeVisible()
    await expect(page.getByRole('switch', { name: 'Bold weight' })).toHaveCount(0)
    await expect(page.locator('[data-preview="light"] [data-kz-tone="accent"]').first()).toHaveAttribute('stroke', '#b42318')
    await page.getByRole('tab', { name: 'Master SVG' }).click()
    await expect(page.locator('[data-code]')).toHaveText(master('git-branch'))
  })

  test('invalid colors are refused', async ({ page }) => {
    await page.goto('icon/wallet/?color=javascript:alert(1)')
    await expect(page.locator('[data-preview="light"] svg')).not.toHaveAttribute('color', /./)
    const hex = page.locator('[data-hex="color"]')
    await hex.fill('#12')
    await expect(hex).toHaveAttribute('aria-invalid', 'true')
    await hex.fill('#0d7567')
    await expect(page.locator('[data-preview="light"] svg')).toHaveAttribute('color', '#0d7567')
  })

  test('master download serves the exact master', async ({ page, request }) => {
    await page.goto('icon/status-success--signal/')
    const href = await page.getByRole('link', { name: 'Download master' }).getAttribute('href')
    const response = await request.get(new URL(href, page.url()).href)
    expect(response.headers()['content-type']).toContain('image/svg+xml')
    expect(await response.text()).toBe(master('status-success--signal'))
  })

  test('related concepts are semantic; drawings that only look alike are listed apart', async ({ page }) => {
    await page.goto('icon/blood-drop/')
    const related = page.locator('section.neighbors', { has: page.getByRole('heading', { name: 'Related concepts' }) })
    const close = page.locator('section.neighbors', { has: page.getByRole('heading', { name: 'Graphically close' }) })
    await expect(related.getByRole('link')).toHaveCount(1)
    await expect(related.getByRole('link')).toHaveAttribute('href', /icon\/specimen-slide\/$/)
    await expect(close.getByRole('link', { name: /test-tube/ })).toBeVisible()
  })

  test('generated mirrors have their own labels and stay marked as generated', async ({ page }) => {
    await page.goto('icon/redo/')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Redo')
    await expect(page.getByRole('link', { name: 'Download generated SVG' })).toHaveAttribute('download', 'redo.svg')
    await expect(page.getByRole('link', { name: 'Generated mirror of undo' })).toHaveAttribute('href', /icon\/undo\/$/)
    await expect(page.getByRole('link', { name: 'Download source master (undo)' })).toHaveAttribute('href', /\/svg\/undo\.svg$/)
    await page.goto('icon/undo/')
    await expect(page.getByRole('link', { name: 'Download master' })).toHaveAttribute('download', 'undo.svg')
  })

  test('the inspector names a mirror download as generated, and the home explains 1,250 and 1,252', async ({ page, browserName }) => {
    test.slow(slowCatalog({ browserName }), 'Firefox on CI runners: catalog page')
    await page.goto('./?icon=redo')
    await expect(page.locator('[data-i="download"]')).toHaveText('Download generated SVG')
    await expect(page.getByText(/1,250 drawn masters and 2 generated mirrors \(redo, refresh-sync-ccw\): 1,252 icons/)).toBeVisible()
    await page.goto('./?icon=undo')
    await expect(page.locator('[data-i="download"]')).toHaveText('Download master')
  })
})

test.describe('site', () => {
  test('theme toggle persists', async ({ page, browserName }) => {
    test.slow(slowCatalog({ browserName }), 'Firefox on CI runners: catalog page')
    await page.emulateMedia({ colorScheme: 'light' })
    await page.goto('./')
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
    await page.getByRole('button', { name: 'Dark mode' }).click()
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
    await page.goto('docs/')
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
    await expect(page.getByRole('button', { name: 'Light mode' })).toBeVisible()
  })

  test('French is complete and switchable', async ({ page, browserName }) => {
    test.slow(slowCatalog({ browserName }), 'Firefox on CI runners: catalog page')
    await page.goto('fr/')
    await expect(page.locator('html')).toHaveAttribute('lang', 'fr')
    await expect(page.getByRole('textbox', { name: 'Rechercher une icône' })).toHaveAttribute('placeholder', 'Rechercher en français ou en anglais…')
    await page.getByRole('textbox', { name: 'Rechercher une icône' }).fill('branch')
    await expect(page.locator('[data-tiles] li:not([hidden])').first()).toHaveAttribute('data-name', 'git-branch')
    await page.goto('fr/icon/git-branch/')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Branche Git')
    await page.getByRole('link', { name: 'Read in English' }).or(page.locator('a[hreflang="en"].lang-switch')).first().click()
    await expect(page).toHaveURL(/\/icon\/git-branch\/$/)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Git branch')
  })

  test('documentation marks planned frameworks and unpublished packages', async ({ page }) => {
    await page.goto('docs/react/')
    await expect(page.getByText('Pre-release, not on npm.')).toBeVisible()
    await page.goto('docs/roadmap/')
    await expect(page.getByRole('main')).toContainText('None of the integrations below exists today')
    await page.goto('changelog/')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Versions')
    await page.goto('contribute/')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Contribute')
    await page.goto('guide/')
    await expect(page.getByRole('main')).toContainText('1.75')
  })

  for (const [name, path] of [['home', './'], ['icon', 'icon/git-branch/'], ['docs', 'docs/svelte/'], ['guide', 'fr/guide/'], ['contribute', 'contribute/']]) {
    for (const scheme of ['light', 'dark']) {
      test(`axe: ${name} in ${scheme}`, async ({ page, browserName }) => {
        test.slow(name === 'home' && slowCatalog({ browserName }), 'Firefox on CI runners: catalog page')
        await page.emulateMedia({ colorScheme: scheme })
        await page.goto(path)
        await expect(page.locator('html')).toHaveAttribute('data-theme', scheme)
        const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze()
        expect(result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(', ')}`)).toEqual([])
      })
    }
  }
})

plain('unknown pages return the 404 page', async ({ page }) => {
  const response = await page.goto('does-not-exist/')
  expect(response.status()).toBe(404)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Page not found')
})

test.describe('notices', () => {
  test('the fonts served are listed with their full license, in both languages', async ({ page }) => {
    await page.goto('./notices/')
    await expect(page.getByRole('heading', { level: 1, name: 'Third-party notices' })).toBeVisible()
    for (const family of ['Inter', 'Instrument Serif', 'IBM Plex Mono']) await expect(page.getByRole('heading', { level: 2, name: family })).toBeVisible()
    await expect(page.locator('pre.license')).toHaveCount(3)
    for (const text of await page.locator('pre.license').allTextContents()) {
      expect(text).toContain('SIL OPEN FONT LICENSE Version 1.1')
      expect(text).toMatch(/Copyright \d{4}/)
    }
    await page.goto('./fr/notices/')
    await expect(page.getByRole('heading', { level: 1, name: 'Mentions de tiers' })).toBeVisible()
    await expect(page.locator('pre.license')).toHaveCount(3)
  })

  test('every page links to the notices from its footer', async ({ page }) => {
    await page.goto('./guide/')
    await page.locator('footer').getByRole('link', { name: 'Third-party notices' }).click()
    await expect(page).toHaveURL(/\/notices\/$/)
    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze()
    expect(results.violations).toEqual([])
  })
})
