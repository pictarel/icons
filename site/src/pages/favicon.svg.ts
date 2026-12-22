// Favicon: the Registre grid-view glyph, generated from its canonical layers, with
// the portal ink and accent; it follows the browser theme.
import { contract, layersOf } from '../lib/data.mjs'
import { DEFAULT_INK, inkHex } from '../lib/inks.mjs'
import { svgString } from '../lib/svg.mjs'

export function GET() {
  const svg = svgString(layersOf('grid-view'), contract, { size: 32, color: '#141514', accent: inkHex(DEFAULT_INK), export: true })
  const style = '<style>@media (prefers-color-scheme: dark){svg{color:#f1f3ef}}</style>'
  return new Response(svg.replace('>', `>${style}`), { headers: { 'Content-Type': 'image/svg+xml' } })
}
