
import React from 'react'
import { FaChevronRight } from 'react-icons/fa'
import './ArticleDetailsBreadrumb.css'

const BG_IMAGE =
  'https://pub-5e3b0c1d71d241058b9353d8686f5b63.r2.dev/assets/likhani.webp'

const ArticleDetailsBreadrumb = () => {
  return (
    <section
      className="article-details-breadcrumb"
      style={{ backgroundImage: `url(${BG_IMAGE})` }}
    >
      <div className="article-details-breadcrumb-container">
        <h1 className="article-details-breadcrumb-title">
          Article Details
        </h1>

        <nav
          className="article-details-breadcrumb-nav"
          aria-label="breadcrumb"
        >
          <a href="/" className="article-details-breadcrumb-link">
            Home
          </a>

          <FaChevronRight className="article-details-breadcrumb-icon" />

          <a href="/article" className="article-details-breadcrumb-link">
            Article
          </a>

          <FaChevronRight className="article-details-breadcrumb-icon" />

          <span className="article-details-breadcrumb-active">
            Article Details
          </span>
        </nav>
      </div>
    </section>
  )
}

export default ArticleDetailsBreadrumb
