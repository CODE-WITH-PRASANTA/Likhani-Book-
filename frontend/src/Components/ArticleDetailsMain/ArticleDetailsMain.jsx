import React, { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import API, { BASE_URL, resolveMediaUrl } from '../../api/axios'
import './ArticleDetailsMain.css'

const IMAGE_BASE = 'https://pub-5e3b0c1d71d241058b9353d8686f5b63.r2.dev/assets'
const IMAGES = ['06', '07', '08', '09', '10', '11', '12'].map((n) => `${IMAGE_BASE}/${n}.webp`)

const formatDate = (iso) => {
  if (!iso) return 'Recent'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return String(iso)
  return d.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' })
}

const stripHtml = (html = '') =>
  html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()

const ICON_PATHS = {
  book: <path d="M12 6.5C10 4.8 7 4.3 3 5v14c4-.7 7-.2 9 1.5 2-1.7 5-2.2 9-1.5V5c-4-.7-7-.2-9 1.5Zm0 0v14" />,
  calendar: <path d="M4 6h16v15H4V6Zm0 5h16M8 3v5m8-5v5M8 15h2m4 0h2" />,
  user: <path d="M12 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM4 21c0-4 3.5-6 8-6s8 2 8 6" />,
  clock: <path d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm0 4v5l3 2" />,
  eye: <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Zm10-3a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z" />,
  chat: <path d="M4 4h16v12H9l-5 4V4Zm4 4h8m-8 4h5" />,
  star: <path d="m12 3 2.7 5.6 6.1.8-4.5 4.3 1.2 6.1L12 16.9l-5.5 2.9 1.2-6.1-4.5-4.3 6.1-.8L12 3Z" />,
  arrow: <path d="M4 12h16m-6-6 6 6-6 6" />,
  back: <path d="M20 12H4m6-6-6 6 6 6" />,
}

const Icon = ({ name }) => (
  <svg className="ArticleDetailsMain__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {ICON_PATHS[name]}
  </svg>
)

const SHARE = [
  { key: 'facebook', label: 'Facebook', url: (u) => `https://www.facebook.com/sharer/sharer.php?u=${u}`, path: 'M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14A28 28 0 0 0 14.64 2C11.93 2 10 3.66 10 6.7v2.8H7v4h3V22h4v-8.5Z' },
  { key: 'x', label: 'X', url: (u, t) => `https://twitter.com/intent/tweet?url=${u}&text=${t}`, mark: '𝕏' },
  { key: 'linkedin', label: 'LinkedIn', url: (u) => `https://www.linkedin.com/sharing/share-offsite/?url=${u}`, path: 'M6.5 8a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3ZM5 10h3v9H5v-9Zm5 0h2.9v1.3h.04c.4-.76 1.4-1.56 2.86-1.56 3.06 0 3.6 2 3.6 4.6V19h-3v-4.1c0-.98-.02-2.24-1.36-2.24-1.37 0-1.58 1.07-1.58 2.17V19H10v-9Z' },
  { key: 'whatsapp', label: 'WhatsApp', url: (u, t) => `https://api.whatsapp.com/send?text=${t}%0A${u}`, path: 'M20 11.5A8.5 8.5 0 0 1 7.6 19l-3.6 1 1-3.5A8.5 8.5 0 1 1 20 11.5Zm-4.8 2.6c-.2-.1-1.3-.6-1.5-.7-.2-.1-.3-.1-.5.1-.1.2-.5.7-.7.8-.1.1-.2.1-.4 0a6.9 6.9 0 0 1-3.2-2.8c-.2-.3.2-.3.6-1 .1-.1 0-.3 0-.4l-.7-1.6c-.2-.4-.4-.4-.5-.4h-.5c-.2 0-.4.1-.6.3-.2.2-.8.8-.8 1.9s.8 2.2.9 2.4c.1.1 1.6 2.5 3.9 3.4 2.3.9 2.3.6 2.7.6.4-.1 1.3-.5 1.5-1 .2-.5.2-.9.1-1-.1-.1-.2-.2-.4-.3Z' },
]

const GlowingBook = () => (
  <svg className="ArticleDetailsMain__book" viewBox="0 0 180 120" aria-hidden="true">
    <defs>
      <radialGradient id="bookGlow" cx="50%" cy="62%" r="48%">
        <stop offset="0%" stopColor="#ffe785" stopOpacity="0.95" />
        <stop offset="65%" stopColor="#f5b81f" stopOpacity="0.25" />
        <stop offset="100%" stopColor="#f5b81f" stopOpacity="0" />
      </radialGradient>
    </defs>
    <ellipse cx="90" cy="68" rx="74" ry="44" fill="url(#bookGlow)" />
    <path d="M90 52C70 36 42 36 18 46L10 88c28-9 56-7 80 8 24-15 52-17 80-8l-8-42c-24-10-52-10-72 6Z" fill="#e9a91b" />
    <path d="M90 54C71 40 46 40 24 49L18 82c26-8 52-5 72 9 20-14 46-17 72-9l-6-33c-22-9-47-9-66 5Z" fill="#fff6da" />
    <path d="M90 54v37M32 58c18-5 36-3 51 6M30 68c18-4 36-2 52 7M148 58c-18-5-36-3-51 6M150 68c-18-4-36-2-52 7"
      fill="none" stroke="#d99a16" strokeWidth="1.5" strokeLinecap="round" />
    <g fill="#ffe89e">
      <path d="M90 12 92 22 102 24 92 26 90 36 88 26 78 24 88 22Z" />
      <circle cx="58" cy="24" r="2.2" />
      <circle cx="122" cy="22" r="2.2" />
      <circle cx="70" cy="38" r="1.5" />
      <circle cx="110" cy="36" r="1.5" />
    </g>
  </svg>
)

const usePinnedSidebar = (rootRef, columnRef, boxRef, key) => {
  useEffect(() => {
    const root = rootRef.current
    const column = columnRef.current
    const box = boxRef.current
    if (!root || !column || !box) return undefined

    const mq = window.matchMedia('(max-width: 920px)')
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

const ArticleDetailsMain = ({ onArticleLoaded }) => {
  const { slug } = useParams()
  const [article, setArticle] = useState(null)
  const [recentArticles, setRecentArticles] = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [copiedLink, setCopiedLink] = useState(false)

  const rootRef = useRef(null)
  const columnRef = useRef(null)
  const boxRef = useRef(null)

  useEffect(() => {
    window.scrollTo(0, 0)
    let active = true

    const loadDetails = async () => {
      try {
        setLoading(true)
        const [artRes, listRes, catRes] = await Promise.allSettled([
          slug
            ? API.get(`/articles/${encodeURIComponent(slug)}`)
            : API.get('/articles', { params: { status: 'Published', limit: 1, includeStats: 'false' } }),
          API.get('/articles', {
            params: { status: 'Published', limit: 8, fields: 'summary', includeStats: 'false' },
          }),
          API.get('/articles/categories'),
        ])

        if (!active) return

        let mainArt = null
        if (artRes.status === 'fulfilled' && artRes.value?.data?.success) {
          const d = artRes.value.data.data
          mainArt = Array.isArray(d) ? d[0] : d
        }
        setArticle(mainArt)
        if (onArticleLoaded) onArticleLoaded(mainArt)

        if (listRes.status === 'fulfilled' && listRes.value?.data?.success) {
          const others = (listRes.value.data.data || []).filter(
            (a) => String(a._id) !== String(mainArt?._id)
          )
          setRecentArticles(others)
        }

        if (catRes.status === 'fulfilled' && catRes.value?.data?.success) {
          const cats = (catRes.value.data.data || []).map((c) => c.category || c.name).filter(Boolean)
          setCategories(cats)
        }
      } catch (err) {
        console.error('Failed to load article details:', err)
        if (active) setArticle(null)
      } finally {
        if (active) setLoading(false)
      }
    }

    loadDetails()
    return () => {
      active = false
    }
  }, [slug])

  usePinnedSidebar(rootRef, columnRef, boxRef, `${slug || ''}-${article?._id || ''}`)

  // Sync SEO & Open Graph meta tags (title, description, keywords, og:image, og:url)
  useEffect(() => {
    if (!article) return
    const prevTitle = document.title
    const pageTitle = article.metaTitle || article.title || prevTitle
    const pageDesc = article.metaDescription || article.shortDescription || ''
    const pageImg = resolveMediaUrl(article.featuredImage, IMAGES[0])
    const pageUrl = window.location.href

    document.title = pageTitle

    const setMetaTag = (attr, key, content) => {
      if (!content) return
      let tag = document.querySelector(`meta[${attr}="${key}"]`)
      if (!tag) {
        tag = document.createElement('meta')
        tag.setAttribute(attr, key)
        document.head.appendChild(tag)
      }
      tag.setAttribute('content', content)
    }

    setMetaTag('name', 'description', pageDesc)
    if (Array.isArray(article.metaKeywords) && article.metaKeywords.length > 0) {
      setMetaTag('name', 'keywords', article.metaKeywords.join(', '))
    }

    setMetaTag('property', 'og:type', 'article')
    setMetaTag('property', 'og:title', pageTitle)
    setMetaTag('property', 'og:description', pageDesc)
    setMetaTag('property', 'og:image', pageImg)
    setMetaTag('property', 'og:url', pageUrl)
    setMetaTag('name', 'twitter:card', 'summary_large_image')
    setMetaTag('name', 'twitter:title', pageTitle)
    setMetaTag('name', 'twitter:description', pageDesc)
    setMetaTag('name', 'twitter:image', pageImg)

    return () => {
      document.title = prevTitle
    }
  }, [article])

  if (loading) {
    return (
      <section className="ArticleDetailsMain">
        <div className="ArticleDetailsMain__container ArticleDetailsMain__missing">
          <p className="ArticleDetailsMain__text">Loading article...</p>
        </div>
      </section>
    )
  }

  if (!article) {
    return (
      <section className="ArticleDetailsMain">
        <div className="ArticleDetailsMain__container ArticleDetailsMain__missing">
          <h1 className="ArticleDetailsMain__title">Article not found</h1>
          <Link className="ArticleDetailsMain__back" to="/article"><Icon name="back" /> Back to Articles</Link>
        </div>
      </section>
    )
  }

  const wordCount = stripHtml(article.content || article.shortDescription || '').split(/\s+/).filter(Boolean).length
  const readTime = `${Math.max(1, Math.ceil(wordCount / 180))} min read`
  const heroImage = resolveMediaUrl(article.featuredImage, IMAGES[0])
  const related = recentArticles.slice(0, 3)
  const recent = recentArticles.slice(0, 3)
  const canonicalUrl = `${window.location.origin}/article/${article.slug || article._id}`
  const shareEndpointUrl =
    BASE_URL && BASE_URL.startsWith('http')
      ? `${BASE_URL}/api/articles/share/${article.slug || article._id}`
      : canonicalUrl
  const shareUrl = encodeURIComponent(shareEndpointUrl)
  const shareTitle = encodeURIComponent(article.metaTitle || article.title)

  const handleCopyShareLink = async () => {
    try {
      await navigator.clipboard.writeText(canonicalUrl)
      setCopiedLink(true)
      setTimeout(() => setCopiedLink(false), 2000)
    } catch (e) {
      // ignore clipboard fallback
    }
  }

  return (
    <section className="ArticleDetailsMain" ref={rootRef}>
      <div className="ArticleDetailsMain__container">
        <div className="ArticleDetailsMain__layout">
          {/* ===== LEFT: article + related ===== */}
          <div className="ArticleDetailsMain__main">
            <article className="ArticleDetailsMain__article">
              <div className="ArticleDetailsMain__hero">
                <img className="ArticleDetailsMain__heroImage" src={heroImage} alt={article.title} />
                <time className="ArticleDetailsMain__date" dateTime={article.createdAt}>
                  <Icon name="calendar" /> {formatDate(article.createdAt)}
                </time>
                <span className="ArticleDetailsMain__badge"><Icon name="book" /> {article.category}</span>
              </div>

              <div className="ArticleDetailsMain__content">
                <h1 className="ArticleDetailsMain__title">{article.title}</h1>

                <div className="ArticleDetailsMain__bar">
                  <ul className="ArticleDetailsMain__meta">
                    <li><Icon name="user" /> By {article.author || 'Lekhani Team'}</li>
                    <li><Icon name="clock" /> {readTime}</li>
                    <li><Icon name="eye" /> {article.views || 0} views</li>
                  </ul>
                  <div className="ArticleDetailsMain__share">
                    {SHARE.map((item) => (
                      <a key={item.key} className={`ArticleDetailsMain__social ArticleDetailsMain__social--${item.key}`}
                        href={item.url(shareUrl, shareTitle)} target="_blank" rel="noopener noreferrer"
                        aria-label={`Share on ${item.label}`} title={`Share on ${item.label}`}>
                        {item.path ? (
                          <svg className="ArticleDetailsMain__icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                            <path d={item.path} />
                          </svg>
                        ) : item.mark}
                      </a>
                    ))}
                    <button
                      type="button"
                      onClick={handleCopyShareLink}
                      className="ArticleDetailsMain__social ArticleDetailsMain__social--copy"
                      aria-label="Copy article link"
                      title={copiedLink ? 'Link copied!' : 'Copy article link'}
                    >
                      {copiedLink ? '✓' : '🔗'}
                    </button>
                  </div>
                </div>

                {article.shortDescription && (
                  <p className="ArticleDetailsMain__text" style={{ fontWeight: 500 }}>
                    {article.shortDescription}
                  </p>
                )}

                {article.content && (
                  <div
                    className="ArticleDetailsMain__text"
                    dangerouslySetInnerHTML={{ __html: article.content }}
                  />
                )}

                {Array.isArray(article.metaKeywords) && article.metaKeywords.length > 0 && (
                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      gap: '8px',
                      marginTop: '20px',
                      paddingTop: '16px',
                      borderTop: '1px solid #e2e8f0',
                    }}
                  >
                    {article.metaKeywords.map((kw, idx) => (
                      <Link
                        key={idx}
                        to={`/article?search=${encodeURIComponent(kw)}`}
                        style={{
                          padding: '4px 12px',
                          borderRadius: '999px',
                          background: '#f1f5f9',
                          color: '#0f172a',
                          fontSize: '12px',
                          fontWeight: 600,
                          textDecoration: 'none',
                        }}
                      >
                        #{kw}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </article>

            {/* ===== Related ===== */}
            {related.length > 0 && (
              <div className="ArticleDetailsMain__related">
                <h2 className="ArticleDetailsMain__relatedHeading"><span><Icon name="book" /> Related Articles</span></h2>
                <div className="ArticleDetailsMain__grid">
                  {related.map((item, idx) => (
                    <Link className="ArticleDetailsMain__card" to={`/article/${item.slug || item._id}`} key={item._id}>
                      <span className="ArticleDetailsMain__cardMedia">
                        <img src={resolveMediaUrl(item.featuredImage, IMAGES[idx % IMAGES.length])} alt={item.title} loading="lazy" />
                      </span>
                      <span className="ArticleDetailsMain__cardBody">
                        <strong className="ArticleDetailsMain__cardTitle">{item.title}</strong>
                        <span className="ArticleDetailsMain__cardFooter">
                          <span><Icon name="calendar" /> {formatDate(item.createdAt)}</span>
                          <b>Read More <Icon name="arrow" /></b>
                        </span>
                      </span>
                    </Link>
                  ))}
                </div>
                <Link className="ArticleDetailsMain__back" to="/article"><Icon name="back" /> Back to Articles</Link>
              </div>
            )}
          </div>

          {/* ===== RIGHT: sticky sidebar ===== */}
          <aside className="ArticleDetailsMain__sidebar" ref={columnRef}>
            <div className="ArticleDetailsMain__sticky" ref={boxRef}>
              {categories.length > 0 && (
                <div className="ArticleDetailsMain__panel">
                  <h3 className="ArticleDetailsMain__panelTitle"><Icon name="book" /> Categories</h3>
                  <ul className="ArticleDetailsMain__list">
                    {categories.map((name) => (
                      <li key={name}>
                        <Link
                          to={`/article?category=${encodeURIComponent(name)}`}
                          className={`ArticleDetailsMain__category ${name === article.category ? 'ArticleDetailsMain__category--active' : ''}`}
                        >
                          <Icon name="chat" />
                          <span>{name}</span>
                          <Icon name="arrow" />
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="ArticleDetailsMain__promo">
                <h3 className="ArticleDetailsMain__promoTitle">Read More <span>Grow More</span></h3>
                <p>Books open the door<br />to a brighter future.</p>
                <GlowingBook />
                <Link className="ArticleDetailsMain__explore" to="/article">Explore More <Icon name="arrow" /></Link>
              </div>

              {recent.length > 0 && (
                <div className="ArticleDetailsMain__panel ArticleDetailsMain__recent">
                  <h3 className="ArticleDetailsMain__recentTitle"><Icon name="star" /> Recent Articles</h3>
                  <ul className="ArticleDetailsMain__list">
                    {recent.map((item, idx) => (
                      <li key={item._id}>
                        <Link className="ArticleDetailsMain__recentItem" to={`/article/${item.slug || item._id}`}>
                          <img src={resolveMediaUrl(item.featuredImage, IMAGES[idx % IMAGES.length])} alt={item.title} loading="lazy" />
                          <span>
                            <strong>{item.title}</strong>
                            <small><Icon name="calendar" /> {formatDate(item.createdAt)}</small>
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </aside>
        </div>
      </div>

      <svg className="ArticleDetailsMain__wave" viewBox="0 0 1440 60" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 12C220 62 420 60 720 60S1220 62 1440 8v52H0Z" fill="#f5b81f" />
        <path d="M0 34c220 30 440 26 720 26s500 4 720-30v30H0Z" fill="#06213f" />
      </svg>
    </section>
  )
}

export default ArticleDetailsMain
