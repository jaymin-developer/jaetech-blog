import rss from '@astrojs/rss'
import { getCollection } from 'astro:content'
import type { CollectionEntry } from 'astro:content'
import type { APIContext } from 'astro'

export const GET = async (context: APIContext) => {
  const posts = await getCollection('blog', ({ data }: CollectionEntry<'blog'>) => !data.draft)
  const sortedPosts = posts.sort((a: CollectionEntry<'blog'>, b: CollectionEntry<'blog'>) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf())

  return rss({
    title: '재테크 인사이트',
    description: 'AI가 분석하는 매일의 재테크 인사이트',
    site: context.site?.toString() ?? 'https://example.com',
    items: sortedPosts.slice(0, 20).map((post: CollectionEntry<'blog'>) => ({
      title: post.data.title,
      pubDate: post.data.pubDate,
      description: post.data.description,
      link: `/blog/${post.id}/`,
    })),
    customData: '<language>ko</language>',
  })
}
