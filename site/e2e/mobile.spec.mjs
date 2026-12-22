// Mobile journeys (390 × 844) in Chromium and WebKit engines.
import { countOf, expect, test } from './fixtures.mjs'

test('menu opens, closes with Escape, and navigates', async ({ page }) => {
  await page.goto('./')
  const toggle = page.getByRole('button', { name: 'Menu' })
  await expect(toggle).toBeVisible()
  await toggle.click()
  await expect(toggle).toHaveAttribute('aria-expanded', 'true')
  const nav = page.getByRole('navigation', { name: 'Main navigation' })
  await expect(nav.getByRole('link', { name: 'Docs' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(toggle).toHaveAttribute('aria-expanded', 'false')
  await page.getByRole('button', { name: 'Menu' }).click()
  await nav.getByRole('link', { name: 'Docs' }).click()
  await expect(page).toHaveURL(/\/docs\/$/)
})

test('search and open an icon page from a tile', async ({ page }) => {
  await page.goto('./')
  await page.getByRole('textbox', { name: 'Search icons' }).fill('paiement')
  expect(await countOf(page)).toBeGreaterThan(0)
  await page.locator('[data-tiles] li:not([hidden]) [data-tile]').first().click()
  await expect(page).toHaveURL(/\/icon\/[^/]+\/$/)
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
})

test('no horizontal overflow', async ({ page }) => {
  for (const path of ['./', 'icon/git-branch/', 'docs/react/', 'guide/', 'fr/contribute/']) {
    await page.goto(path)
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    expect(overflow, path).toBeLessThanOrEqual(0)
  }
})

test('a link past the wall lands on its section, although far families are not laid out', async ({ page }) => {
  await page.goto('./')
  await page.getByRole('link', { name: 'How the two inks work' }).click()
  await expect.poll(() => page.evaluate(() => Math.abs(Math.round(document.querySelector('#two-inks').getBoundingClientRect().top)))).toBeLessThanOrEqual(2)
})

test('the icon page shows one large preview and switches between light and dark', async ({ page }) => {
  await page.goto('icon/wallet/')
  const light = page.locator('.stage.light')
  const dark = page.locator('.stage.dark')
  await expect(light).toBeVisible()
  await expect(dark).toBeHidden()
  await page.getByRole('button', { name: 'On dark' }).click()
  await expect(dark).toBeVisible()
  await expect(light).toBeHidden()
  await expect(page.getByRole('button', { name: 'On dark' })).toHaveAttribute('aria-pressed', 'true')
})

test('the active family stays in view in the scrolling family row', async ({ page }) => {
  await page.goto('./')
  const row = page.locator('.families ul')
  const last = page.locator('.families [data-family]').last()
  await last.click()
  await expect(last).toHaveAttribute('aria-pressed', 'true')
  await expect.poll(() => row.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0)
  await expect(last).toBeInViewport()
})

test('wide code blocks scroll inside the page column', async ({ page }) => {
  await page.goto('docs/react/')
  const wide = await page.locator('.prose pre').evaluateAll((blocks) => blocks.filter((b) => b.scrollWidth > b.clientWidth).length)
  expect(wide).toBeGreaterThan(0)
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  expect(overflow).toBeLessThanOrEqual(0)
})
