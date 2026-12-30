import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  ARTICLE_FALLBACK_IMAGES,
  fetchPublishedArticles,
  getCachedArticles,
} from '../../utils/articleCache'
import './ArticlePage.css'

const IMAGES = ARTICLE_FALLBACK_IMAGES

const PER_PAGE = 6

const formatDate = (iso) => {
  if (!iso) return 'Recent'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return String(iso)
  return d.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' })
}

/* ---------- Icons ---------- */
const ICON_PATHS = {
  book: <path d="M12 6.5C10 4.8 7 4.3 3 5v14c4-.7 7-.2 9 1.5 2-1.7 5-2.2 9-1.5V5c-4-.7-7-.2-9 1.5Zm0 0v14" />,
  feather: <path d="M20 4c-7-1-13 3-13 11v2m0-2c8 1 13-4 13-11M4 21l8-9" />,
  pencil: <path d="M4 20l1-4L16.5 4.5a2.1 2.1 0 0 1 3 3L8 19l-4 1Zm10.5-13.5 3 3" />,
  star: <path d="m12 3 2.7 5.6 6.1.8-4.5 4.3 1.2 6.1L12 16.9l-5.5 2.9 1.2-6.1-4.5-4.3 6.1-.8L12 3Z" />,
  bulb: <path d="M9 18h6m-5 3h4M12 3a6 6 0 0 0-3.5 10.9c.6.5.9 1.2.9 2h5.2c0-.8.3-1.5.9-2A6 6 0 0 0 12 3Z" />,
  plus: <path d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm0 5v8m-4-4h8" />,
  calendar: <path d="M4 6h16v15H4V6Zm0 5h16M8 3v5m8-5v5M8 15h2m4 0h2" />,
  search: <path d="M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14Zm5 12 5 5" />,
  mail: <path d="M3 6h18v13H3V6Zm0 1 9 7 9-7" />,
  arrow: <path d="M4 12h16m-6-6 6 6-6 6" />,
  right: <path d="m9 5 7 7-7 7" />,
  left: <path d="m15 5-7 7 7 7" />,
  first: <path d="m12 6-6 6 6 6m7-12-6 6 6 6" />,
  last: <path d="m12 6 6 6-6 6M5 6l6 6-6 6" />,
}

const CATEGORY_ICONS = ['feather', 'pencil', 'star', 'bulb', 'plus']

const Icon = ({ name }) => (
  <svg className="ArticlePage__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {ICON_PATHS[name] || ICON_PATHS.book}
  </svg>
)

/* Keeps the sidebar on screen with JavaScript. CSS position: sticky can be broken by
   parent styles in the app (overflow, transform, custom scroll wrappers); this is not. */
const usePinnedSidebar = (rootRef, columnRef, boxRef, key) => {
  useEffect(() => {
    const root = rootRef.current
    const column = columnRef.current
    const box = boxRef.current
    if (!root || !column || !box) return undefined

    const mq = window.matchMedia('(max-width: 860px)')
    const reset = () => {
      box.style.position = ''
      box.style.top = ''
      box.style.left = ''
      box.style.width = ''
    }

    const update = () => {
      if (mq.matches) {
        reset()
        return
      }
      const gap = 96
      const colRect = column.getBoundingClientRect()
      const rootRect = root.getBoundingClientRect()
      const boxH = box.offsetHeight
      const maxTop = rootRect.bottom - boxH

      if (colRect.top >= gap) {
        reset()
      } else if (maxTop <= gap) {
        box.style.position = 'fixed'
        box.style.top = `${maxTop}px`
        box.style.left = `${colRect.left}px`
        box.style.width = `${colRect.width}px`
      } else {
        box.style.position = 'fixed'
        box.style.top = `${gap}px`
        box.style.left = `${colRect.left}px`
        box.style.width = `${colRect.width}px`
      }
    }

    update()
    window.addEventListener('scroll', update, true)
    window.addEventListener('resize', update)
    const observer = new ResizeObserver(update)
    observer.observe(column)

    return () => {
      window.removeEventListener('scroll', update, true)
      window.removeEventListener('resize', update)
      observer.disconnect()
      reset()
    }
  }, [rootRef, columnRef, boxRef, key])
}

const ArticlePage = () => {
  const [searchParams] = useSearchParams()
  const initialCategory = searchParams.get('category') || 'All'
  const initialSearch = searchParams.get('search') || ''

  const [articles, setArticles] = useState(() => getCachedArticles() || [])
  const [loading, setLoading] = useState(() => !getCachedArticles())
  const [category, setCategory] = useState(initialCategory)
  const [query, setQuery] = useState(initialSearch)
  const [page, setPage] = useState(1)
  const [email, setEmail] = useState('')
  const [subscribed, setSubscribed] = useState(false)
  const topRef = useRef(null)
  const columnRef = useRef(null)
  const boxRef = useRef(null)

  useEffect(() => {
    setCategory(searchParams.get('category') || 'All')
    setQuery(searchParams.get('search') || '')
    setPage(1)
  }, [searchParams])

  useEffect(() => {
    let active = true
    const hasCached = Boolean(getCachedArticles())
    const loadArticles = async () => {
      try {
        if (!hasCached) setLoading(true)
        const mapped = await fetchPublishedArticles({ force: true })
        if (!active) return
        setArticles(mapped)
      } catch (err) {
        console.error('Failed to fetch articles:', err)
        if (active && !hasCached) setArticles([])
      } finally {
        if (active) setLoading(false)
      }
    }
    loadArticles()
    return () => {
      active = false
    }
  }, [])

  const categories = useMemo(() => {
    const unique = Array.from(new Set(articles.map((a) => a.category).filter(Boolean)))
    return unique.map((name, idx) => ({
      name,
      icon: CATEGORY_ICONS[idx % CATEGORY_ICONS.length],
    }))
  }, [articles])

  const tabs = useMemo(
    () => [{ name: 'All', label: 'All Articles', icon: 'book' }, ...categories.slice(0, 5)],
    [categories]
  )

  const filtered = useMemo(() => {
    const text = query.trim().toLowerCase()
    return articles.filter(
      (a) =>
        (category === 'All' || a.category === category) &&
        (!text || `${a.title} ${a.excerpt} ${a.category}`.toLowerCase().includes(text))
    )
  }, [articles, category, query])

  usePinnedSidebar(topRef, columnRef, boxRef, `${category}-${page}-${articles.length}`)

  const totalPages = Math.max(1, Math.ceil(filtered.length / PER_PAGE))
  const visible = filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE)

  const start = Math.max(1, Math.min(page - 2, totalPages - 4))
  const pages = Array.from({ length: Math.min(5, totalPages) }, (_, i) => start + i)

  const changeCategory = (name) => {
    setCategory(name)
    setPage(1)
  }

  const goToPage = (next) => {
    const target = Math.min(totalPages, Math.max(1, next))
    if (target === page) return
    setPage(target)
    topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const handleSubscribe = (event) => {
    event.preventDefault()
    setSubscribed(true)
    setEmail('')
  }

  return (
    <section className="ArticlePage" ref={topRef}>
      <div className="ArticlePage__container">
        <div className="ArticlePage__layout">
          {/* ===== LEFT: tabs + cards ===== */}
          <div className="ArticlePage__main">
            <div className="ArticlePage__tabs">
              {tabs.map((tab) => (
                <button
                  key={tab.name}
                  type="button"
                  onClick={() => changeCategory(tab.name)}
                  className={`ArticlePage__tab ${category === tab.name ? 'ArticlePage__tab--active' : ''}`}
                >
                  <Icon name={tab.icon} />
                  {tab.label || tab.name}
                </button>
              ))}
            </div>

            {loading ? (
              <div className="ArticlePage__grid" aria-busy="true" aria-label="Loading articles">
                {Array.from({ length: PER_PAGE }, (_, i) => (
                  <div className="ArticlePage__card ArticlePage__skeletonCard" key={i}>
                    <div className="ArticlePage__media ArticlePage__skeletonShimmer" />
                    <div className="ArticlePage__body">
                      <div className="ArticlePage__skeletonLine ArticlePage__skeletonLine--title ArticlePage__skeletonShimmer" />
                      <div className="ArticlePage__skeletonLine ArticlePage__skeletonShimmer" />
                      <div className="ArticlePage__skeletonLine ArticlePage__skeletonLine--short ArticlePage__skeletonShimmer" />
                    </div>
                  </div>
                ))}
              </div>
            ) : visible.length ? (
              <div className="ArticlePage__grid" key={`${category}-${page}`}>
                {visible.map((article, idx) => (
                  <article className="ArticlePage__card" key={article.id}>
                    <div className="ArticlePage__media">
                      <img
                        className="ArticlePage__image"
                        src={article.image}
                        alt={article.title}
                        loading="lazy"
                        onError={(e) => {
                          e.currentTarget.onerror = null
                          e.currentTarget.src = IMAGES[idx % IMAGES.length]
                        }}
                      />
                      <time className="ArticlePage__date" dateTime={article.date}>
                        <Icon name="calendar" />
                        {formatDate(article.date)}
                      </time>
                      <span className="ArticlePage__badge">{article.category}</span>
                    </div>
                    <div className="ArticlePage__body">
                      <h3 className="ArticlePage__title">{article.title}</h3>
                      <p className="ArticlePage__excerpt">{article.excerpt}</p>
                      <Link className="ArticlePage__more" to={`/article/${article.slug}`}>
                        Read More <Icon name="arrow" />
                      </Link>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <p className="ArticlePage__empty">No articles found. Try another search or category.</p>
            )}

            {/* ===== Pagination ===== */}
            {totalPages > 1 && (
              <nav className="ArticlePage__pagination" aria-label="Articles pagination">
                <span className="ArticlePage__line" />
                <div className="ArticlePage__pages">
                  <button type="button" className="ArticlePage__page" onClick={() => goToPage(1)} disabled={page === 1} aria-label="First page"><Icon name="first" /></button>
                  <button type="button" className="ArticlePage__page" onClick={() => goToPage(page - 1)} disabled={page === 1} aria-label="Previous page"><Icon name="left" /></button>
                  {pages.map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => goToPage(n)}
                      aria-current={n === page ? 'page' : undefined}
                      className={`ArticlePage__page ${n === page ? 'ArticlePage__page--active' : ''}`}
                    >
                      {n}
                    </button>
                  ))}
                  <button type="button" className="ArticlePage__page" onClick={() => goToPage(page + 1)} disabled={page === totalPages} aria-label="Next page"><Icon name="right" /></button>
                  <button type="button" className="ArticlePage__page" onClick={() => goToPage(totalPages)} disabled={page === totalPages} aria-label="Last page"><Icon name="last" /></button>
                </div>
                <span className="ArticlePage__line ArticlePage__line--right" />
              </nav>
            )}
          </div>

          {/* ===== RIGHT: sticky sidebar ===== */}
          <aside className="ArticlePage__sidebar" ref={columnRef}>
            <div className="ArticlePage__sticky" ref={boxRef}>
              <form className="ArticlePage__search" role="search" onSubmit={(e) => e.preventDefault()}>
                <input
                  className="ArticlePage__searchInput"
                  type="search"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value)
                    setPage(1)
                  }}
                  placeholder="Search articles..."
                  aria-label="Search articles"
                />
                <button className="ArticlePage__searchButton" type="submit" aria-label="Search">
                  <Icon name="search" />
                </button>
              </form>

              <div className="ArticlePage__categories">
                <h4 className="ArticlePage__categoriesTitle"><Icon name="book" /> Categories</h4>
                <ul className="ArticlePage__categoriesList">
                  {categories.map((item) => (
                    <li key={item.name}>
                      <button
                        type="button"
                        onClick={() => changeCategory(item.name)}
                        className={`ArticlePage__category ${category === item.name ? 'ArticlePage__category--active' : ''}`}
                      >
                        <Icon name={item.icon} />
                        <span className="ArticlePage__categoryName">{item.name}</span>
                        <Icon name="right" />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="ArticlePage__newsletter">
                <span className="ArticlePage__mail"><Icon name="mail" /></span>
                <h4 className="ArticlePage__newsletterTitle">Subscribe Our Newsletter</h4>
                <p className="ArticlePage__newsletterText">Get the latest articles and updates directly in your inbox.</p>
                <form className="ArticlePage__subscribe" onSubmit={handleSubscribe}>
                  <input
                    className="ArticlePage__email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your email"
                    aria-label="Email address"
                  />
                  <button className="ArticlePage__subscribeButton" type="submit">Subscribe</button>
                </form>
                {subscribed && <p className="ArticlePage__success" role="status">Thank you for subscribing!</p>}
                <svg className="ArticlePage__openBook" viewBox="0 0 220 70" aria-hidden="true">
                  <path d="M110 22C86 4 52 4 18 16l-8 38c38-10 74-8 100 10 26-18 62-20 100-10l-8-38C168 4 134 4 110 22Z" fill="#e9a91b" />
                  <path d="M110 24C88 8 56 8 26 18l-6 30c34-8 66-5 90 12 24-17 56-20 90-12l-6-30C164 8 132 8 110 24Z" fill="#fff3d1" />
                  <path d="M110 24v36M36 26c22-6 44-4 62 6M34 36c22-5 44-3 64 8M184 26c-22-6-44-4-62 6M186 36c-22-5-44-3-64 8"
                    fill="none" stroke="#d99a16" strokeWidth="1.6" strokeLinecap="round" />
                </svg>
              </div>
            </div>
          </aside>
        </div>
      </div>

      <svg className="ArticlePage__wave" viewBox="0 0 1440 60" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 12C220 62 420 60 720 60S1220 62 1440 8v52H0Z" fill="#f5b81f" />
        <path d="M0 34c220 30 440 26 720 26s500 4 720-30v30H0Z" fill="#06213f" />
      </svg>
    </section>
  )
}

export default ArticlePage
