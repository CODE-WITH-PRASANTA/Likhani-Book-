import React from "react";
import { Link } from "react-router-dom";
import { FaChevronRight } from "react-icons/fa";
import "./AddToCartBreadcrumb.css";

const BG_IMAGE =
  "https://pub-5e3b0c1d71d241058b9353d8686f5b63.r2.dev/assets/aboutbreadcrumb.webp";
  
const AddToCartBreadcrumb = () => {
  return (
    <section
      className="AddToCartBreadcrumb-section"
      style={{ backgroundImage: `url(${bgImage})` }}
    >
      <div className="AddToCartBreadcrumb-container">
        <h1 className="AddToCartBreadcrumb-title">Cart</h1>

        <nav
          className="AddToCartBreadcrumb-nav"
          aria-label="breadcrumb"
        >
          <Link
            to="/"
            className="AddToCartBreadcrumb-link"
          >
            Home
          </Link>

          <FaChevronRight className="AddToCartBreadcrumb-icon" />

          <span className="AddToCartBreadcrumb-active">
            Cart
          </span>
        </nav>
      </div>
    </section>
  );
};

export default AddToCartBreadcrumb;