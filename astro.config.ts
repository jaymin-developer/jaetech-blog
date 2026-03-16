import { defineConfig } from 'astro/config'
import sitemap from '@astrojs/sitemap'

export default defineConfig({
  site: 'https://example.com',
  output: 'static',
  build: {
    format: 'directory',
  },
  integrations: [
    sitemap({
      filter: (page) => !page.includes('/blog/test-'),
      i18n: {
        defaultLocale: 'ko',
        locales: { ko: 'ko-KR' },
      },
    }),
  ],
})
