import React from "react";
import { Link } from "react-router-dom";
import { FaChevronRight } from "react-icons/fa";
import "./WishlistBreadcrumb.css";

const BG_IMAGE =
  "https://pub-5e3b0c1d71d241058b9353d8686f5b63.r2.dev/assets/aboutbreadcrumb.webp";

const WishlistBreadcrumb = () => {
  return (
    <section
      className="wishlist-breadcrumb"
      style={{
        backgroundImage: `url(${BG_IMAGE})`,
      }}
    >
      {/* Overlay */}
      <div className="wishlist-breadcrumb-overlay"></div>

      {/* Content */}
      <div className="wishlist-breadcrumb-container">
        <h1 className="wishlist-breadcrumb-title">
          Wishlist
        </h1>

        <nav
          className="wishlist-breadcrumb-nav"
          aria-label="Breadcrumb"
        >
          <Link
            to="/"
            className="wishlist-breadcrumb-link"
          >
            Home
          </Link>

          <FaChevronRight
            className="wishlist-breadcrumb-icon"
            aria-hidden="true"
          />

          <span className="wishlist-breadcrumb-active">
            Wishlist
          </span>
        </nav>
      </div>
    </section>
  );
};

export default WishlistBreadcrumb;