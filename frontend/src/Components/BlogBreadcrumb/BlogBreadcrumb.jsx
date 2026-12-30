import React from 'react'
import { FaChevronRight } from 'react-icons/fa'
import './BlogBreadcrumb.css'

const BG_IMAGE =
  'https://pub-5e3b0c1d71d241058b9353d8686f5b63.r2.dev/assets/likhani.webp'

const BlogBreadcrumb = () => {
  return (
    <section
      className="blog-breadcrumb"
      style={{ backgroundImage: `url(${BG_IMAGE})` }}
    >
      <div className="blog-breadcrumb-container">
        <h1 className="blog-breadcrumb-title">Articles</h1>
        <nav className="blog-breadcrumb-nav" aria-label="breadcrumb">
          <a href="/" className="blog-breadcrumb-link">
            Home
          </a>
          <FaChevronRight className="blog-breadcrumb-icon" />
          <span className="blog-breadcrumb-active">Articles</span>
        </nav>
      </div>
    </section>
  )
}

export default BlogBreadcrumb
