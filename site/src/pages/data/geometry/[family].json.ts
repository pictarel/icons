// Compact layers ([d, flags]) of one family, loaded only when its tiles scroll into view.
import { families, icons, layersOf } from '../../../lib/data.mjs'

export function getStaticPaths() {
  return families.map((f) => ({ params: { family: f.id } }))
}

export function GET({ params }: { params: { family: string } }) {
  const names = icons.filter((i) => i.family === params.family).map((i) => i.name)
  return new Response(JSON.stringify({ family: params.family, icons: Object.fromEntries(names.map((n) => [n, layersOf(n)])) }), {
    headers: { 'Content-Type': 'application/json' },
  })
}
