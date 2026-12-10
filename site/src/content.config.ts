import { defineCollection } from 'astro:content'
import { glob } from 'astro/loaders'
import { z } from 'astro/zod'

// Developer documentation of the portal, one file per page and locale (en/, fr/).
const docs = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/docs' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    order: z.number(),
    status: z.enum(['available', 'planned']).default('available'),
    nav: z.string().optional(),
  }),
})

// Repository documents rendered as they are: no copy is kept in the site.
const repo = defineCollection({
  loader: glob({ pattern: ['CHANGELOG.md', 'CONTRIBUTING.md', 'docs/icon-guide.md', 'docs/svg-contract.md'], base: '..' }),
})

export const collections = { docs, repo }
