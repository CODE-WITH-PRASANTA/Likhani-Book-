import API, { resolveMediaUrl } from '../api/axios'

const IMAGE_BASE = 'https://pub-5e3b0c1d71d241058b9353d8686f5b63.r2.dev/assets'
export const ARTICLE_FALLBACK_IMAGES = ['06', '07', '08', '09', '10', '11', '12'].map(
  (n) => `${IMAGE_BASE}/${n}.webp`
)

const CACHE_KEY = 'lekhani_articles_cache_v1'
const CACHE_TTL_MS = 5 * 60 * 1000 // 5 minutes fresh, stale-while-revalidate

let memoryCache = null
let inFlightPromise = null

const mapArticles = (list) =>
  list.map((a, index) => ({
    id: a._id || a.id,
    date: a.createdAt || a.date || new Date().toISOString(),
    category: a.category || 'General',
    title: a.title || 'Untitled Article',
    excerpt: a.shortDescription || a.excerpt || '',
    image: resolveMediaUrl(
      a.featuredImage || a.image,
      ARTICLE_FALLBACK_IMAGES[index % ARTICLE_FALLBACK_IMAGES.length]
    ),
    slug: a.slug || a._id || a.id,
  }))

export const getCachedArticles = () => {
  if (memoryCache && Array.isArray(memoryCache.items)) {
    return memoryCache.items
  }
  try {
    const raw = sessionStorage.getItem(CACHE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!parsed || !Array.isArray(parsed.items)) return null
    // Ignore cache older than 30 minutes
    if (Date.now() - (parsed.ts || 0) > 30 * 60 * 1000) return null
    memoryCache = parsed
    return parsed.items
  } catch {
    return null
  }
}

export const isArticleCacheFresh = () => {
  if (!memoryCache) getCachedArticles()
  return Boolean(memoryCache && Date.now() - (memoryCache.ts || 0) < CACHE_TTL_MS)
}

export const fetchPublishedArticles = async ({ force = false } = {}) => {
  if (!force && isArticleCacheFresh() && memoryCache?.items) {
    return memoryCache.items
  }

  if (inFlightPromise) {
    return inFlightPromise
  }

  inFlightPromise = API.get('/articles', {
    params: {
      status: 'Published',
      limit: 100,
      fields: 'summary',
      includeStats: 'false',
    },
  })
    .then((res) => {
      const list = Array.isArray(res.data?.data) ? res.data.data : []
      const mapped = mapArticles(list)
      const entry = { ts: Date.now(), items: mapped }
      memoryCache = entry
      try {
        sessionStorage.setItem(CACHE_KEY, JSON.stringify(entry))
      } catch {
        // Ignore storage quota errors
      }
      return mapped
    })
    .finally(() => {
      inFlightPromise = null
    })

  return inFlightPromise
}

export const prefetchArticles = () => {
  if (isArticleCacheFresh() || inFlightPromise) return
  fetchPublishedArticles().catch(() => {
    // Silent prefetch failure; ArticlePage handles errors on mount
  })
}
