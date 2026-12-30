import React from 'react'
import { Link } from 'react-router-dom'
import { FaChevronRight } from 'react-icons/fa'
import './BlogDetailsBreadcrumb.css'

const BG_IMAGE =
  'https://pub-5e3b0c1d71d241058b9353d8686f5b63.r2.dev/assets/likhani.webp'

const BlogDetailsBreadcrumb = ({ title = 'Article Details' }) => {
  return (
    <section
      className="blog-breadcrumb"
      style={{ backgroundImage: `url(${BG_IMAGE})` }}
    >
      <div className="blog-breadcrumb-container">
        <h1 className="blog-breadcrumb-title">{title}</h1>
        <nav className="blog-breadcrumb-nav" aria-label="breadcrumb">
          <Link to="/" className="blog-breadcrumb-link">
            Home
          </Link>
          <FaChevronRight className="blog-breadcrumb-icon" />
          <Link to="/articles" className="blog-breadcrumb-link">
            Articles
          </Link>
          <FaChevronRight className="blog-breadcrumb-icon" />
          <span className="blog-breadcrumb-active">Article Details</span>
        </nav>
      </div>
    </section>
  )
}

export default BlogDetailsBreadcrumb
