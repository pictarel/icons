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
