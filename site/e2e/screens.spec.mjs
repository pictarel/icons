// Review screenshots: 1440×900, 1280×633 and 390×844, light and dark.
// Written to site/screens/ (ignored by git: binaries never enter the repository).
import { test } from '@playwright/test'

const VIEWPORTS = [[1440, 900], [1280, 633], [390, 844]]
const PAGES = [['home', './'], ['icon', 'icon/git-branch/?accent=%230d7567'], ['docs', 'docs/react/'], ['home-fr', 'fr/'], ['guide', 'guide/']]

for (const [width, height] of VIEWPORTS) {
  for (const scheme of ['light', 'dark']) {
    test(`screens ${width}x${height} ${scheme}`, async ({ page }) => {
      await page.setViewportSize({ width, height })
      await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' })
      for (const [name, path] of PAGES) {
        await page.goto(path)
        await page.waitForLoadState('networkidle')
        await page.evaluate(() => document.fonts.ready)
        const file = (suffix) => `screens/${name}-${width}x${height}-${scheme}${suffix}.png`
        await page.screenshot({ path: file('') })
        if (width === 1440 || width === 390) await page.screenshot({ path: file('-full'), fullPage: true })
      }
    })
  }
}
