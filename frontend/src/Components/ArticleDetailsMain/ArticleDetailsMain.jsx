import React, { useEffect, useRef } from 'react'
import './ArticleDetailsMain.css'

/* ---------- Images (change the number on any article to swap its picture) ---------- */
const IMAGE_BASE = 'https://pub-5e3b0c1d71d241058b9353d8686f5b63.r2.dev/assets'
const IMAGES = ['06', '07', '08', '09', '10', '11', '12'].map((n) => `${IMAGE_BASE}/${n}.webp`)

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

const toArticle = ([date, category, title, excerpt], index) => ({
  id: index + 1,
  date,
  category,
  title,
  excerpt,
  image: IMAGES[index % IMAGES.length],
  slug: title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
})

const ARTICLES = RAW_ARTICLES.map(toArticle)

/* includes one extra article used by the related cards */
const ALL_ARTICLES = [
  ...ARTICLES,
  toArticle(['2024-12-22', 'Writing Tips', 'How to Develop a Reading Habit', 'Small, steady steps that make reading part of your day...'], ARTICLES.length + 4), // +4 gives it a different photo from its neighbours
]

const formatDate = (iso) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' })

/* ---------- Full text, keyed by slug. Add one entry per article, or load from your API ---------- */
const CONTENT = {
  'the-power-of-books-in-our-life': {
    author: 'Lekhani Team',
    readTime: '5 min read',
    views: '1.2K views',
    intro: 'Books are not just pages, they are windows to a better world. From ancient times to the modern age, books have been our greatest teachers, companions and guides. They help us learn, grow, dream and understand life in a deeper way.',
    sections: [
      ['Why Books are Important?', "Books broaden our mind, improve our knowledge and enhance our imagination. Whether it's a novel, a self-help book or a history book, every book has something valuable to offer. Reading regularly can reduce stress, boost memory and increase concentration."],
      ['Books in the Digital Age', 'Even in the era of technology, books remain irreplaceable. While digital devices provide quick information, books give us in-depth knowledge and a more focused learning experience.'],
      ['Final Thoughts', "So, let's make reading a habit. Pick a book, find your favorite corner, and let the magic of books enrich your life."],
    ],
    quote: { text: 'A book is a dream that you hold in your hands.', by: 'Neil Gaiman' },
  },
}

const CATEGORIES = ['Literature', 'Writing Tips', 'Book Reviews', 'Inspiration', 'Others']
const RECENT_SLUGS = ['how-to-write-a-great-book', 'the-spiritual-essence-of-puri', 'why-reading-is-life-changing']
const RELATED_SLUGS = ['a-review-of-modern-indian-literature', 'how-to-develop-a-reading-habit', 'books-a-friend-for-life']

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
  { key: 'facebook', label: 'Facebook', mark: 'f', url: (u) => `https://www.facebook.com/sharer/sharer.php?u=${u}` },
  { key: 'x', label: 'X', mark: '𝕏', url: (u, t) => `https://twitter.com/intent/tweet?url=${u}&text=${t}` },
  { key: 'linkedin', label: 'LinkedIn', mark: 'in', url: (u) => `https://www.linkedin.com/sharing/share-offsite/?url=${u}` },
  {
    key: 'whatsapp', label: 'WhatsApp', url: (u, t) => `https://wa.me/?text=${t}%20${u}`,
    path: 'M12 3a9 9 0 0 0-7.7 13.6L3 21l4.5-1.2A9 9 0 1 0 12 3Zm-3 4.5c.3 0 .6 0 .8.5l.8 1.9-.7 1c.8 1.6 2 2.7 3.7 3.5l.8-1 2 .9c0 1.200-1 2.200-2.200 2.200-3.700-.2-7-3.600-7-6.700 0-1.200.9-2.300 1.800-2.300Z',
  },
  {
    key: 'telegram', label: 'Telegram', url: (u, t) => `https://t.me/share/url?url=${u}&text=${t}`,
    path: 'M21 4 3 11.5l5 1.8L18 7l-7.500 7.500-.3 4.500 2.800-3 4 3L21 4Z',
  },
]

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
      /* tablet and mobile: the sidebar sits below the article */
      if (window.matchMedia('(max-width: 920px)').matches) return reset()

      const top = parseFloat(window.getComputedStyle(root).getPropertyValue('--sticky-top')) || 100
      const area = column.getBoundingClientRect()
      const height = box.offsetHeight

      if (area.top >= top) return reset() // not reached yet

      if (area.bottom <= top + height) {
        // end of the article column: rest at the bottom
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

/* open book with rays of light, drawn in SVG so it needs no image file */
const GlowingBook = () => (
  <svg className="ArticleDetailsMain__promoArt" viewBox="0 0 300 170" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
    <defs>
      <radialGradient id="ArticleDetailsMainGlow">
        <stop offset="0" stopColor="#fff6c9" />
        <stop offset="0.3" stopColor="#ffc43d" stopOpacity="0.75" />
        <stop offset="1" stopColor="#ffb000" stopOpacity="0" />
      </radialGradient>
    </defs>
    <ellipse cx="150" cy="105" rx="135" ry="100" fill="url(#ArticleDetailsMainGlow)" />
    <g stroke="#ffe08a" strokeWidth="1.4" strokeLinecap="round" opacity="0.8">
      <path d="M150 105 82 30M150 105l-40-90M150 105l-8-100M150 105l28-96M150 105l58-80M150 105l90-52M150 105 52 66" />
    </g>
    <g fill="#fff3b0">
      <circle cx="96" cy="38" r="2.5" /><circle cx="134" cy="16" r="2" /><circle cx="184" cy="30" r="3" />
      <circle cx="220" cy="62" r="2" /><circle cx="72" cy="80" r="1.8" /><circle cx="160" cy="54" r="2" />
    </g>
    <rect x="46" y="146" width="208" height="14" rx="3" fill="#8a3b12" />
    <rect x="56" y="134" width="188" height="12" rx="3" fill="#b5651d" />
    <path d="M150 112c-24-20-62-22-96-10l-6 34c36-9 76-7 102 9 26-16 66-18 102-9l-6-34c-34-12-72-10-96 10Z" fill="#d99a16" />
    <path d="M150 112c-22-18-56-22-88-12l-5 29c32-7 68-5 93 10 25-15 61-17 93-10l-5-29c-32-10-66-6-88 12Z" fill="#fff3d1" />
    <path d="M150 112v26M70 109c20-4 45-2 64 8M68 119c20-3 46-1 66 8M230 109c-20-4-45-2-64 8M232 119c-20-3-46-1-66 8"
      fill="none" stroke="#d99a16" strokeWidth="1.4" strokeLinecap="round" />
  </svg>
)

const readSlugFromUrl = () => {
  const parts = window.location.pathname.split('/').filter(Boolean)
  return parts[0] === 'blog' ? parts[1] : undefined
}

/* Pass a slug prop (for example from useParams), or it is read from /blog/:slug */
const ArticleDetailsMain = ({ slug }) => {
  const currentSlug = slug || readSlugFromUrl()
  const article = currentSlug ? ALL_ARTICLES.find((a) => a.slug === currentSlug) : ALL_ARTICLES[0]

  const rootRef = useRef(null)

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [currentSlug])

  const columnRef = useRef(null)
  const boxRef = useRef(null)
  usePinnedSidebar(rootRef, columnRef, boxRef, currentSlug)

  if (!article) {
    return (
      <section className="ArticleDetailsMain">
        <div className="ArticleDetailsMain__container ArticleDetailsMain__missing">
          <h1 className="ArticleDetailsMain__title">Article not found</h1>
          <a className="ArticleDetailsMain__back" href="/blog"><Icon name="back" /> Back to Articles</a>
        </div>
      </section>
    )
  }

  const content = CONTENT[article.slug]
  const bySlug = (list) => list.map((s) => ALL_ARTICLES.find((a) => a.slug === s)).filter(Boolean)
  /* never list the article that is already open */
  const fill = (preferred, count) =>
    [...bySlug(preferred), ...ALL_ARTICLES]
      .filter((a, i, list) => a.slug !== article.slug && list.indexOf(a) === i)
      .slice(0, count)

  const recent = fill(RECENT_SLUGS, 3)
  const related = fill(RELATED_SLUGS, 3)
  const shareUrl = encodeURIComponent(window.location.href)
  const shareTitle = encodeURIComponent(article.title)

  return (
    <section className="ArticleDetailsMain" ref={rootRef}>
      <div className="ArticleDetailsMain__container">
        <div className="ArticleDetailsMain__layout">
          {/* ===== LEFT: article + related ===== */}
          <div className="ArticleDetailsMain__main">
          <article className="ArticleDetailsMain__article">
            <div className="ArticleDetailsMain__hero">
              <img className="ArticleDetailsMain__heroImage" src={article.image} alt={article.title} />
              <time className="ArticleDetailsMain__date" dateTime={article.date}>
                <Icon name="calendar" /> {formatDate(article.date)}
              </time>
              <span className="ArticleDetailsMain__badge"><Icon name="book" /> {article.category}</span>
            </div>

            <div className="ArticleDetailsMain__content">
              <h1 className="ArticleDetailsMain__title">{article.title}</h1>

              <div className="ArticleDetailsMain__bar">
                <ul className="ArticleDetailsMain__meta">
                  <li><Icon name="user" /> By {content?.author || 'Lekhani Team'}</li>
                  {content && <li><Icon name="clock" /> {content.readTime}</li>}
                  {content && <li><Icon name="eye" /> {content.views}</li>}
                </ul>
                <div className="ArticleDetailsMain__share">
                  {SHARE.map((item) => (
                    <a key={item.key} className={`ArticleDetailsMain__social ArticleDetailsMain__social--${item.key}`}
                      href={item.url(shareUrl, shareTitle)} target="_blank" rel="noopener noreferrer"
                      aria-label={`Share on ${item.label}`}>
                      {item.path ? (
                        <svg className="ArticleDetailsMain__icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                          <path d={item.path} />
                        </svg>
                      ) : item.mark}
                    </a>
                  ))}
                </div>
              </div>

              <p className="ArticleDetailsMain__text">{content?.intro || article.excerpt}</p>

              {content?.sections.map(([heading, body]) => (
                <div className="ArticleDetailsMain__section" key={heading}>
                  <h2 className="ArticleDetailsMain__heading">{heading}</h2>
                  <p className="ArticleDetailsMain__text">{body}</p>
                </div>
              ))}

              {!content && <p className="ArticleDetailsMain__soon">The full article is coming soon.</p>}

              {content?.quote && (
                <blockquote className="ArticleDetailsMain__quote">
                  <p>“{content.quote.text}”</p>
                  <cite>— {content.quote.by}</cite>
                </blockquote>
              )}
            </div>
          </article>

            {/* ===== Related ===== */}
            <div className="ArticleDetailsMain__related">
              <h2 className="ArticleDetailsMain__relatedHeading"><span><Icon name="book" /> Related Articles</span></h2>
              <div className="ArticleDetailsMain__grid">
                {related.map((item) => (
                  <a className="ArticleDetailsMain__card" href={`/blog/${item.slug}`} key={item.slug}>
                    <span className="ArticleDetailsMain__cardMedia">
                      <img src={item.image} alt="" loading="lazy" />
                    </span>
                    <span className="ArticleDetailsMain__cardBody">
                      <strong className="ArticleDetailsMain__cardTitle">{item.title}</strong>
                      <span className="ArticleDetailsMain__cardFooter">
                        <span><Icon name="calendar" /> {formatDate(item.date)}</span>
                        <b>Read More <Icon name="arrow" /></b>
                      </span>
                    </span>
                  </a>
                ))}
              </div>
              <a className="ArticleDetailsMain__back" href="/blog"><Icon name="back" /> Back to Articles</a>
            </div>
          </div>

          {/* ===== RIGHT: sticky sidebar ===== */}
          <aside className="ArticleDetailsMain__sidebar" ref={columnRef}>
            <div className="ArticleDetailsMain__sticky" ref={boxRef}>
            <div className="ArticleDetailsMain__panel">
              <h3 className="ArticleDetailsMain__panelTitle"><Icon name="book" /> Categories</h3>
              <ul className="ArticleDetailsMain__list">
                {CATEGORIES.map((name) => (
                  <li key={name}>
                    <a href={`/blog?category=${encodeURIComponent(name)}`}
                      className={`ArticleDetailsMain__category ${name === article.category ? 'ArticleDetailsMain__category--active' : ''}`}>
                      <Icon name="chat" />
                      <span>{name}</span>
                      <Icon name="arrow" />
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <div className="ArticleDetailsMain__promo">
              <h3 className="ArticleDetailsMain__promoTitle">Read More <span>Grow More</span></h3>
              <p>Books open the door<br />to a brighter future.</p>
              <GlowingBook />
              <a className="ArticleDetailsMain__explore" href="/blog">Explore More <Icon name="arrow" /></a>
            </div>

            <div className="ArticleDetailsMain__panel ArticleDetailsMain__recent">
              <h3 className="ArticleDetailsMain__recentTitle"><Icon name="star" /> Recent Articles</h3>
              <ul className="ArticleDetailsMain__list">
                {recent.map((item) => (
                  <li key={item.slug}>
                    <a className="ArticleDetailsMain__recentItem" href={`/blog/${item.slug}`}>
                      <img src={item.image} alt="" loading="lazy" />
                      <span>
                        <strong>{item.title}</strong>
                        <small><Icon name="calendar" /> {formatDate(item.date)}</small>
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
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