// Search index of the catalog, without geometry. Loaded after the first paint.
import { contract, families, icons, version } from '../../lib/data.mjs'
import { buildIndex } from '../../lib/catalog-index.mjs'

export function GET() {
  return new Response(JSON.stringify(buildIndex({ icons, families, version, contract })), {
    headers: { 'Content-Type': 'application/json' },
  })
}
