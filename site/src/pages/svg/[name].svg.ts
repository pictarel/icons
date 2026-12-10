// The canonical master of each icon (and the generated mirrors), byte for byte the
// file of @pictarel/svg. This is the only "Download master" source of the portal.
import { icons, masterOf } from '../../lib/data.mjs'

export function getStaticPaths() {
  return icons.map((i) => ({ params: { name: i.name } }))
}

export function GET({ params }: { params: { name: string } }) {
  return new Response(masterOf(params.name), { headers: { 'Content-Type': 'image/svg+xml' } })
}
