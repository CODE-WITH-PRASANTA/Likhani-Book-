
import React from 'react'
import { FaChevronRight } from 'react-icons/fa'
import './ArticleBreadcrumb.css'

const BG_IMAGE =
  'https://pub-5e3b0c1d71d241058b9353d8686f5b63.r2.dev/assets/likhani.webp'

const ArticleBreadcrumb = () => {
  return (
    <section
      className="article-breadcrumb"
      style={{ backgroundImage: `url(${BG_IMAGE})` }}
    >
      <div className="article-breadcrumb-container">
        <h1 className="article-breadcrumb-title">Article</h1>

        <nav
          className="article-breadcrumb-nav"
          aria-label="breadcrumb"
        >
          <a href="/" className="article-breadcrumb-link">
            Home
          </a>

          <FaChevronRight className="article-breadcrumb-icon" />

          <span className="article-breadcrumb-active">
            Article
          </span>
        </nav>
      </div>
    </section>
  )
}

export default ArticleBreadcrumb
