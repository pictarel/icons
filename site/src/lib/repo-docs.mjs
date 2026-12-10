// Repository documents rendered by the portal (content collection "repo").
import { getCollection } from 'astro:content'

export async function repoDoc(file) {
  const entries = await getCollection('repo')
  const entry = entries.find((e) => e.filePath?.replace(/\\/g, '/').endsWith(file))
  if (!entry) throw new Error(`repository document ${file} not found`)
  return entry
}
