import API from '../api/axios'

const CACHE_KEY = 'lekhani_shop_catalog_v1'
const CACHE_TTL_MS = 5 * 60 * 1000 // 5 minutes fresh

let memoryCache = null
let inFlightPromise = null

export const getCachedShopCatalog = () => {
  if (memoryCache && Array.isArray(memoryCache.books)) {
    return memoryCache
  }
  try {
    const raw = sessionStorage.getItem(CACHE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!parsed || !Array.isArray(parsed.books)) return null
    if (Date.now() - (parsed.ts || 0) > 30 * 60 * 1000) return null
    memoryCache = parsed
    return parsed
  } catch {
    return null
  }
}

export const isShopCacheFresh = () => {
  if (!memoryCache) getCachedShopCatalog()
  return Boolean(memoryCache && Date.now() - (memoryCache.ts || 0) < CACHE_TTL_MS)
}

export const fetchShopCatalog = async ({ force = false } = {}) => {
  if (!force && isShopCacheFresh() && memoryCache) {
    return memoryCache
  }

  if (inFlightPromise) {
    return inFlightPromise
  }

  inFlightPromise = Promise.allSettled([
    API.get('/book-posting', {
      params: { status: 'Published', limit: 100, fields: 'summary', includeStats: 'false' },
    }),
    API.get('/categories'),
  ])
    .then(async ([postingRes, catsRes]) => {
      let rawBooks =
        postingRes.status === 'fulfilled' && Array.isArray(postingRes.value?.data?.data)
          ? postingRes.value.data.data
          : []

      // Fallback to /books only if /book-posting failed or returned empty
      if (rawBooks.length === 0) {
        try {
          const booksRes = await API.get('/books', {
            params: { status: 'Published', limit: 100, includeStats: 'false' },
          })
          if (Array.isArray(booksRes.data?.data)) {
            rawBooks = booksRes.data.data
          }
        } catch {
          // ignore fallback error
        }
      }

      const publishedBooks = rawBooks.filter(
        (b) => b && (!b.status || String(b.status).toLowerCase() === 'published')
      )

      const categories =
        catsRes.status === 'fulfilled' && Array.isArray(catsRes.value?.data?.data)
          ? catsRes.value.data.data
          : []

      const entry = {
        ts: Date.now(),
        books: publishedBooks,
        categories,
      }
      memoryCache = entry
      try {
        sessionStorage.setItem(CACHE_KEY, JSON.stringify(entry))
      } catch {
        // Ignore storage quota errors
      }
      return entry
    })
    .finally(() => {
      inFlightPromise = null
    })

  return inFlightPromise
}

export const prefetchShopCatalog = () => {
  if (isShopCacheFresh() || inFlightPromise) return
  fetchShopCatalog().catch(() => {
    // Silent prefetch failure; ShopMain handles errors on mount
  })
}
