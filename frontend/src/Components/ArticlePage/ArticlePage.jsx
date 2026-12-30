import React, { useEffect, useMemo, useRef, useState } from 'react'
import './ArticlePage.css'

/* ---------- Images (change the number on any article to swap its picture) ---------- */
const IMAGE_BASE = 'https://pub-5e3b0c1d71d241058b9353d8686f5b63.r2.dev/assets'
const IMAGES = ['06', '07', '08', '09', '10', '11', '12'].map((n) => `${IMAGE_BASE}/${n}.webp`)

const PER_PAGE = 6

/* ---------- Data: [date, category, title, excerpt]. Replace with your API data ---------- */
const RAW_ARTICLES = [
  ['2024-12-28', 'Literature', 'The Power of Books in Our Life', 'Books are not just pages, they are windows to a better world...'],
  ['2024-12-25', 'Writing Tips', 'How to Write a Great Book', 'Discover simple tips to turn your ideas into a best-selling book...'],
  ['2024-12-20', 'Book Reviews', 'A Review of Modern Indian Literature', 'An honest review of the latest literary masterpiece...'],
  ['2024-12-18', 'Inspiration', 'The Spiritual Essence of Puri', 'Discover the divine energy and spiritual heritage of Puri...'],
  ['2024-12-15', 'Literature', 'Why Reading is Life-Changing', 'Reading can transform your mind, thoughts and life...'],
  ['2024-12-12', 'Others', 'Books: A Friend for Life', 'In every chapter, find a friend for life...'],
  ['2024-12-10', 'Writing Tips', 'Finding Your Writing Voice', 'Your voice is already there. Here is how to hear it...'],
  ['2024-12-08', 'Literature', 'The Charm of Odia Poetry', 'A walk through the rhythm and warmth of Odia verse...'],
  ['2024-12-06', 'Inspiration', 'Stories That Keep Us Going', 'Some tales stay with us long after the last page...'],
  ['2024-12-04', 'Book Reviews', 'Five Classics Worth Rereading', 'Old favourites that reveal something new each time...'],
  ['2024-12-02', 'Others', 'Building a Home Library', 'Start small, choose well and let your shelves grow...'],
  ['2024-11-30', 'Writing Tips', 'Beating the Blank Page', 'Practical ways to start writing when words will not come...'],
  ['2024-11-27', 'Literature', 'Folk Tales of Our Land', 'The stories our grandparents told still matter today...'],
  ['2024-11-24', 'Inspiration', 'Morning Pages, Calm Mind', 'A quiet writing habit that clears the head...'],
  ['2024-11-21', 'Book Reviews', 'New Voices in Fiction', 'Fresh authors who deserve a place on your list...'],
  ['2024-11-18', 'Others', 'Gifting Books with Meaning', 'How to pick a book someone will truly treasure...'],
  ['2024-11-15', 'Writing Tips', 'Editing Like a Professional', 'Cut, polish and tighten your draft with confidence...'],
  ['2024-11-12', 'Literature', 'Poetry for Busy People', 'A few lines a day can change how you see things...'],
  ['2024-11-09', 'Inspiration', 'Writers Who Never Gave Up', 'Lessons in patience from the writing life...'],
  ['2024-11-06', 'Book Reviews', 'Biographies That Inspire', 'Real lives, honestly told, that leave a mark...'],
  ['2024-11-03', 'Others', 'Reading with Children', 'Make story time the best part of the day...'],
  ['2024-10-30', 'Writing Tips', 'Creating Memorable Characters', 'Give your characters wants, flaws and a heartbeat...'],
  ['2024-10-27', 'Literature', 'Short Stories, Big Impact', 'Why a few pages can say so much...'],
  ['2024-10-24', 'Inspiration', 'The Joy of Slow Reading', 'Put the phone away and linger over every line...'],
  ['2024-10-21', 'Book Reviews', 'Travel Books to Love', 'Journeys you can take from your favourite chair...'],
  ['2024-10-18', 'Others', 'Inside a Book Fair', 'The smell of new pages and the thrill of discovery...'],
  ['2024-10-15', 'Writing Tips', 'Plotting Your First Novel', 'A simple outline can carry you to the final page...'],
  ['2024-10-12', 'Literature', 'Language and Identity', 'How the words we read shape who we become...'],
  ['2024-10-09', 'Inspiration', 'A Page a Day', 'Small steps that build a lifelong reading habit...'],
  ['2024-10-06', 'Book Reviews', 'Mystery Novels to Try', 'Twists that will keep you up past midnight...'],
]

export const ARTICLES = RAW_ARTICLES.map(([date, category, title, excerpt], index) => ({
  id: index + 1,
  date,
  category,
  title,
  excerpt,
  image: IMAGES[index % IMAGES.length],
  slug: title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
}))

const formatDate = (iso) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' })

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

const Icon = ({ name }) => (
  <svg className="ArticlePage__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {ICON_PATHS[name]}
  </svg>
)

const CATEGORIES = [
  { name: 'Literature', icon: 'feather' },
  { name: 'Writing Tips', icon: 'pencil' },
  { name: 'Book Reviews', icon: 'star' },
  { name: 'Inspiration', icon: 'bulb' },
  { name: 'Others', icon: 'plus' },
]

const TABS = [{ name: 'All', label: 'All Articles', icon: 'book' }, ...CATEGORIES.filter((c) => c.name !== 'Others')]

/* Keeps the sidebar on screen with JavaScript. CSS position: sticky can be broken by
   parent styles in the app (overflow, transform, custom scroll wrappers); this is not. */
const usePinnedSidebar = (rootRef, columnRef, boxRef, key) => {
  useEffect(() => {
    const root = rootRef.current
    const column = columnRef.current
    const box = boxRef.current
    if (!root || !column || !box) return undefined

    const reset = () => {
      box.style.position = ''
      box.style.top = ''
      box.style.bottom = ''
      box.style.left = ''
      box.style.width = ''
    }

    const update = () => {
      /* tablet and mobile: the sidebar is split above and below the cards */
      if (window.matchMedia('(max-width: 860px)').matches) return reset()

      const top = parseFloat(window.getComputedStyle(root).getPropertyValue('--sticky-top')) || 100
      const area = column.getBoundingClientRect()
      const height = box.offsetHeight

      if (area.top >= top || height >= area.height) return reset() // not needed yet

      if (area.bottom <= top + height) {
        // end of the cards column: rest at the bottom
        reset()
        box.style.position = 'absolute'
        box.style.bottom = '0'
        box.style.width = '100%'
        return undefined
      }

      box.style.position = 'fixed'
      box.style.bottom = ''
      box.style.top = `${top}px`
      box.style.left = `${area.left}px`
      box.style.width = `${area.width}px`

      /* a transformed parent shifts "fixed" elements, so measure and correct */
      const real = box.getBoundingClientRect()
      if (Math.abs(real.top - top) > 1) box.style.top = `${2 * top - real.top}px`
      if (Math.abs(real.left - area.left) > 1) box.style.left = `${2 * area.left - real.left}px`
      return undefined
    }

    update()
    /* "true" also catches scrolling inside a wrapper element, not only the window */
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
  /* lets links such as /blog?category=Literature open with that filter */
  const [category, setCategory] = useState(() => {
    const wanted = new URLSearchParams(window.location.search).get('category')
    return CATEGORIES.some((item) => item.name === wanted) ? wanted : 'All'
  })
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(1)
  const [email, setEmail] = useState('')
  const [subscribed, setSubscribed] = useState(false)
  const topRef = useRef(null)
  const columnRef = useRef(null)
  const boxRef = useRef(null)
  usePinnedSidebar(topRef, columnRef, boxRef)

  const filtered = useMemo(() => {
    const text = query.trim().toLowerCase()
    return ARTICLES.filter(
      (a) =>
        (category === 'All' || a.category === category) &&
        (!text || `${a.title} ${a.excerpt} ${a.category}`.toLowerCase().includes(text)),
    )
  }, [category, query])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PER_PAGE))
  const visible = filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE)

  /* show at most 5 page numbers */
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
    // TODO: send `email` to your newsletter API before showing the success text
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
              {TABS.map((tab) => (
                <button key={tab.name} type="button" onClick={() => changeCategory(tab.name)}
                  className={`ArticlePage__tab ${category === tab.name ? 'ArticlePage__tab--active' : ''}`}>
                  <Icon name={tab.icon} />
                  {tab.label || tab.name}
                </button>
              ))}
            </div>

            {visible.length ? (
              <div className="ArticlePage__grid" key={`${category}-${page}`}>
                {visible.map((article) => (
                  <article className="ArticlePage__card" key={article.id}>
                    <div className="ArticlePage__media">
                      <img className="ArticlePage__image" src={article.image} alt={article.title} loading="lazy" />
                      <time className="ArticlePage__date" dateTime={article.date}>
                        <Icon name="calendar" />
                        {formatDate(article.date)}
                      </time>
                      <span className="ArticlePage__badge">{article.category}</span>
                    </div>
                    <div className="ArticlePage__body">
                      <h3 className="ArticlePage__title">{article.title}</h3>
                      <p className="ArticlePage__excerpt">{article.excerpt}</p>
                      <a className="ArticlePage__more" href={`/article-details/${article.slug}`}>
                        Read More <Icon name="arrow" />
                      </a>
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
                    <button key={n} type="button" onClick={() => goToPage(n)} aria-current={n === page ? 'page' : undefined}
                      className={`ArticlePage__page ${n === page ? 'ArticlePage__page--active' : ''}`}>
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
              <input className="ArticlePage__searchInput" type="search" value={query}
                onChange={(e) => {
                  setQuery(e.target.value)
                  setPage(1)
                }} placeholder="Search articles..." aria-label="Search articles" />
              <button className="ArticlePage__searchButton" type="submit" aria-label="Search">
                <Icon name="search" />
              </button>
            </form>

            <div className="ArticlePage__categories">
              <h4 className="ArticlePage__categoriesTitle"><Icon name="book" /> Categories</h4>
              <ul className="ArticlePage__categoriesList">
                {CATEGORIES.map((item) => (
                  <li key={item.name}>
                    <button type="button" onClick={() => changeCategory(item.name)}
                      className={`ArticlePage__category ${category === item.name ? 'ArticlePage__category--active' : ''}`}>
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
                <input className="ArticlePage__email" type="email" required value={email}
                  onChange={(e) => setEmail(e.target.value)} placeholder="Enter your email" aria-label="Email address" />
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