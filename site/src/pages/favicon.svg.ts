// Favicon: the Registre grid-view glyph, generated from its canonical layers, with
// the portal ink and accent; it follows the browser theme.
import { contract, layersOf } from '../lib/data.mjs'
import { svgString } from '../lib/svg.mjs'

export function GET() {
  const svg = svgString(layersOf('grid-view'), contract, { size: 32, color: '#142e29', accent: '#0d7567', export: true })
  const style = '<style>@media (prefers-color-scheme: dark){svg{color:#edf4e8}[data-kz-tone="accent"]{stroke:#69e5c4}}</style>'
  return new Response(svg.replace('>', `>${style}`), { headers: { 'Content-Type': 'image/svg+xml' } })
}
