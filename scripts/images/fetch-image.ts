import type { UnsplashImage, CategoryId } from '../types.js'
import { loadConfig } from '../../config/loader.js'

const UNSPLASH_API = 'https://api.unsplash.com/search/photos'

interface UnsplashApiPhoto {
  urls: { regular: string; small: string }
  alt_description: string | null
  user: { name: string; links: { html: string } }
  links: { download_location: string }
}

interface UnsplashApiResponse {
  results: UnsplashApiPhoto[]
  total: number
}

const createDefaultImage = (category: CategoryId): UnsplashImage => {
  const config = loadConfig()
  const catConfig = config.categories[category]
  return {
    url: catConfig?.default_image ?? '/images/defaults/economy-news.jpg',
    alt: `${catConfig?.label ?? category} 기본 이미지`,
    credit: '기본 이미지',
    downloadUrl: '',
  }
}

export const fetchImage = async (category: CategoryId): Promise<UnsplashImage> => {
  const accessKey = process.env['UNSPLASH_ACCESS_KEY']
  if (!accessKey) {
    console.log('[IMAGE] UNSPLASH_ACCESS_KEY 없음 — 기본 이미지 사용')
    return createDefaultImage(category)
  }

  const config = loadConfig()
  const catConfig = config.categories[category]
  if (!catConfig) {
    console.log(`[IMAGE] 알 수 없는 카테고리: ${category} — 기본 이미지 사용`)
    return createDefaultImage(category)
  }

  const keywords = catConfig.unsplash_keywords
  const query = keywords[Math.floor(Math.random() * keywords.length)]

  try {
    const url = `${UNSPLASH_API}?query=${encodeURIComponent(query)}&per_page=5&orientation=landscape`
    const response = await fetch(url, {
      headers: { Authorization: `Client-ID ${accessKey}` },
    })

    if (!response.ok) {
      console.error(`[IMAGE] Unsplash API error ${response.status}`)
      return createDefaultImage(category)
    }

    const data = (await response.json()) as UnsplashApiResponse

    if (data.results.length === 0) {
      console.log(`[IMAGE] "${query}" 검색 결과 없음 — 기본 이미지 사용`)
      return createDefaultImage(category)
    }

    const photo = data.results[Math.floor(Math.random() * Math.min(data.results.length, 5))]

    return {
      url: photo.urls.regular,
      alt: photo.alt_description ?? `${catConfig.label} 관련 이미지`,
      credit: `Photo by ${photo.user.name} on Unsplash`,
      downloadUrl: photo.links.download_location,
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    console.error(`[IMAGE] Unsplash 검색 실패: ${message} — 기본 이미지 사용`)
    return createDefaultImage(category)
  }
}
