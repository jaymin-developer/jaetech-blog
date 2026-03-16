import { defineCollection, z } from 'astro:content'
import { glob } from 'astro/loaders'

const blog = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/blog' }),
  schema: z.object({
    title: z.string().min(5).max(100),
    description: z.string().min(20).max(200),
    pubDate: z.coerce.date(),
    category: z.enum(['stocks-etf', 'real-estate', 'saving', 'economy-news', 'tax', 'subsidy']),
    heroImage: z.string().url().optional(),
    heroImageAlt: z.string().optional(),
    heroImageCredit: z.string().optional(),
    tags: z.array(z.string()).default([]),
    draft: z.boolean().default(false),
    aiGenerated: z.boolean().default(true),
    readingTime: z.number().optional(),
  }),
})

export const collections = { blog }
