// Real browsers: Chromium, Firefox and WebKit engines, desktop and mobile
// viewports, against the built site served under its base path.
import { defineConfig, devices } from '@playwright/test'

const base = process.env.PICTAREL_BASE ?? '/icons/'
const port = Number(process.env.PORT ?? 4321)

export default defineConfig({
  testDir: 'e2e',
  outputDir: 'test-results',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  // CI runs one engine per runner (see ci.yml). Default timeouts, except the catalog
  // tests in Firefox on CI, marked slow in portal.spec.mjs with the measurements.
  workers: process.env.CI ? 2 : 3,
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'playwright-report' }]],
  use: {
    baseURL: `http://localhost:${port}${base}`,
    trace: 'retain-on-failure',
    serviceWorkers: 'block',
  },
  webServer: {
    command: `node scripts/serve.mjs dist --port ${port} --base ${base}`,
    url: `http://localhost:${port}${base}`,
    reuseExistingServer: !process.env.CI,
    stdout: 'ignore',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } }, testIgnore: /screens|mobile/ },
    { name: 'firefox', use: { ...devices['Desktop Firefox'], viewport: { width: 1440, height: 900 } }, testIgnore: /screens|mobile/ },
    { name: 'webkit', use: { ...devices['Desktop Safari'], viewport: { width: 1440, height: 900 } }, testIgnore: /screens|mobile/ },
    { name: 'mobile-chromium', use: { ...devices['Pixel 7'], viewport: { width: 390, height: 844 } }, testMatch: /mobile/ },
    { name: 'mobile-webkit', use: { ...devices['iPhone 14'], viewport: { width: 390, height: 844 } }, testMatch: /mobile/ },
    { name: 'screens', use: { ...devices['Desktop Chrome'] }, testMatch: /screens/ },
  ],
})
