// Shared test fixture: fails a test on any page error, console error or request
// that leaves the local server (no third party, no telemetry).
import { test as base, expect } from '@playwright/test'

export const test = base.extend({
  page: async ({ page, baseURL }, use) => {
    const origin = new URL(baseURL).origin
    const problems = []
    page.on('pageerror', (e) => problems.push(`page error: ${e.message}`))
    page.on('console', (m) => { if (m.type() === 'error') problems.push(`console error: ${m.text()}`) })
    page.on('request', (r) => {
      const url = r.url()
      if (!url.startsWith(origin) && !url.startsWith('data:') && !url.startsWith('blob:')) problems.push(`external request: ${url}`)
    })
    await use(page)
    expect(problems, problems.join('\n')).toEqual([])
  },
})
export { expect }

/** Count text of the catalog, digits only: "1,252 icons" -> 1252. */
export const countOf = async (page) => Number((await page.locator('[data-count]').textContent()).split(/\s(?:of|sur)\s/)[0].replace(/\D/g, ''))
