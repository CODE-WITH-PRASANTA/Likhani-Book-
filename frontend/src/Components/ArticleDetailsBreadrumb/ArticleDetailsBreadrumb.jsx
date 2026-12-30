import React from 'react'
import { Link } from 'react-router-dom'
import { FaChevronRight } from 'react-icons/fa'
import './ArticleDetailsBreadrumb.css'

const BG_IMAGE =
  'https://pub-5e3b0c1d71d241058b9353d8686f5b63.r2.dev/assets/likhani.webp'

const ArticleDetailsBreadrumb = ({ title }) => {
  const displayTitle = title || 'Article Details'

  return (
    <section
      className="article-details-breadcrumb"
      style={{ backgroundImage: `url(${BG_IMAGE})` }}
    >
      <div className="article-details-breadcrumb-container">
        <h1 className="article-details-breadcrumb-title">
          {displayTitle}
        </h1>

        <nav
          className="article-details-breadcrumb-nav"
          aria-label="breadcrumb"
        >
          <Link to="/" className="article-details-breadcrumb-link">
            Home
          </Link>

          <FaChevronRight className="article-details-breadcrumb-icon" />

          <Link to="/article" className="article-details-breadcrumb-link">
            Article
          </Link>

          <FaChevronRight className="article-details-breadcrumb-icon" />

          <span className="article-details-breadcrumb-active">
            {displayTitle}
          </span>
        </nav>
      </div>
    </section>
  )
}

export default ArticleDetailsBreadrumb
