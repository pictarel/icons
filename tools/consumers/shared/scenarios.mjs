// Scenarios every framework adapter must pass, against the packed @pictarel/svg
// installed in the consumer project (never the monorepo sources). The oracle is
// the master SVG of each icon: rendered layers must carry exactly its attributes.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'

const require = createRequire(join(process.cwd(), 'package.json'))

export const icons = JSON.parse(readFileSync(require.resolve('@pictarel/svg/registre/icons.json'), 'utf8')).icons

export const componentName = (name) => `${name.split(/-+/).map((s) => s[0].toUpperCase() + s.slice(1)).join('')}Icon`

const attributes = (s) => Object.fromEntries([...s.matchAll(/([a-zA-Z_:][\w:.-]*)="([^"]*)"/g)].map((m) => [m[1], m[2]]))

/** Root attributes and layer attributes of the first <svg> of an HTML string. */
export function parseSvg(html) {
  const start = html.indexOf('<svg')
  assert.ok(start >= 0, `no <svg> in: ${html.slice(0, 120)}`)
  const end = html.indexOf('</svg>', start)
  const svg = html.slice(start, end)
  const root = attributes(/<svg\b([^>]*)>/.exec(svg)[1])
  const paths = [...svg.matchAll(/<path\b([^>]*?)\/?>/g)].map((m) => attributes(m[1]))
  return { root, paths }
}

const masters = new Map()
export function master(name) {
  if (!masters.has(name)) masters.set(name, parseSvg(readFileSync(require.resolve(`@pictarel/svg/registre/${name}.svg`), 'utf8')))
  return masters.get(name)
}

/**
 * @param {(component: string, props: object) => string | Promise<string>} render
 *   SSR render of one icon; props use DOM names (class, aria-label, data-*).
 */
export async function runScenarios(render) {
  const results = []
  const check = async (name, fn) => {
    try {
      await fn()
      results.push({ name, ok: true })
    } catch (err) {
      results.push({ name, ok: false, error: err.message.split('\n').slice(0, 6).join('\n') })
    }
  }

  await check('1 252 icons render exactly the layers of their master SVG', async () => {
    assert.equal(icons.length, 1252)
    for (const icon of icons) {
      const out = parseSvg(await render(componentName(icon.name), {}))
      const m = master(icon.name)
      assert.deepEqual(out.paths, m.paths, icon.name)
      assert.equal(out.root.viewBox, m.root.viewBox, icon.name)
      assert.equal(out.root.xmlns, 'http://www.w3.org/2000/svg')
      assert.equal(out.root.fill, 'none')
      assert.equal(out.root.width, '24')
      assert.equal(out.root.height, '24')
    }
  })

  await check('decorative by default: aria-hidden, no role', async () => {
    const { root } = parseSvg(await render('ShareIcon', {}))
    assert.equal(root['aria-hidden'], 'true')
    assert.equal(root.role, undefined)
    assert.equal(root['aria-label'], undefined)
  })

  await check('title gives an accessible name (role img, aria-label, not hidden)', async () => {
    const { root } = parseSvg(await render('ShareIcon', { title: 'Share' }))
    assert.equal(root.role, 'img')
    assert.equal(root['aria-label'], 'Share')
    assert.equal(root['aria-hidden'], undefined)
    assert.equal(root.title, undefined)
  })

  await check('aria-label passed directly gives the same result', async () => {
    const { root } = parseSvg(await render('CloseXIcon', { 'aria-label': 'Close' }))
    assert.equal(root.role, 'img')
    assert.equal(root['aria-label'], 'Close')
    assert.equal(root['aria-hidden'], undefined)
  })

  await check('size, color, class and extra attributes reach the root', async () => {
    const { root } = parseSvg(await render('ShareIcon', { size: 32, color: '#0f766e', class: 'toolbar-icon', 'data-testid': 'share' }))
    assert.equal(root.width, '32')
    assert.equal(root.height, '32')
    assert.equal(root.color, '#0f766e')
    assert.match(root.class, /toolbar-icon/)
    assert.equal(root['data-testid'], 'share')
  })

  await check('currentColor everywhere without accent; accent paints only accent layers', async () => {
    const plain = parseSvg(await render('ShareIcon', {}))
    assert.ok(plain.paths.every((p) => p.stroke === 'currentColor'))
    const tinted = parseSvg(await render('ShareIcon', { accent: '#e11d48' }))
    const accent = tinted.paths.filter((p) => p['data-kz-tone'] === 'accent')
    assert.equal(accent.length, 1)
    assert.ok(accent.every((p) => p.stroke === '#e11d48'))
    assert.ok(tinted.paths.filter((p) => !p['data-kz-tone']).every((p) => p.stroke === 'currentColor'))
  })

  await check('bold applies 2.25 on allowed glyphs and is ignored elsewhere, never leaked to the DOM', async () => {
    const bold = parseSvg(await render('CheckIcon', { bold: true }))
    assert.ok(bold.paths.every((p) => p['stroke-width'] === '2.25'))
    assert.equal(bold.root.bold, undefined)
    const signal = parseSvg(await render('StatusErrorSignalIcon', { bold: true }))
    assert.ok(signal.paths.every((p) => p['stroke-width'] === '2.25'))
    const share = parseSvg(await render('ShareIcon', { bold: true }))
    assert.ok(share.paths.every((p) => p['stroke-width'] === '1.75'))
    assert.equal(share.root.bold, undefined)
  })

  await check('drawn filled variant and generated mirror match their masters', async () => {
    const filled = parseSvg(await render('StatusSuccessFilledIcon', {}))
    assert.deepEqual(filled.paths, master('status-success--filled').paths)
    assert.ok(filled.paths.some((p) => p.fill === 'currentColor' && p['fill-rule'] === 'evenodd'))
    assert.deepEqual(parseSvg(await render('RedoIcon', {})).paths, master('redo').paths)
  })

  await check('no unexpected markup: one svg, paths only, no script, style or event attribute', async () => {
    const html = await render('ShareIcon', { title: 'Share' })
    const markup = html.replace(/<!--[\s\S]*?-->/g, '')
    assert.equal((markup.match(/<svg\b/g) || []).length, 1)
    assert.deepEqual([...new Set([...markup.matchAll(/<([a-z][\w-]*)/g)].map((m) => m[1]))].sort(), ['path', 'svg'])
    assert.ok(!/<script|<style|\son[a-z]+=|javascript:/i.test(markup))
  })

  return results
}

/** Prints results, exits non-zero on failure. */
export function report(label, results) {
  for (const r of results) console.log(`${r.ok ? 'PASS' : 'FAIL'} ${label}: ${r.name}${r.ok ? '' : `\n  ${r.error}`}`)
  const failed = results.filter((r) => !r.ok).length
  console.log(`${label}: ${results.length - failed}/${results.length} passed`)
  if (failed) process.exitCode = 1
}
