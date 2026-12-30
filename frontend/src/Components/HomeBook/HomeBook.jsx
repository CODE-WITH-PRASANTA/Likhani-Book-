import React, { useState, useRef, useEffect, useLayoutEffect } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import {
  FaShieldAlt,
  FaHeadset,
  FaTags,
  FaUndoAlt,
  FaArrowRight,
  FaHeart,
  FaRegHeart,
  FaEye,
  FaShoppingBasket,
  FaCheck,
  FaTimes,
  FaBookOpen,
  FaExpand,
  FaChevronDown,
  FaChevronLeft,
  FaChevronRight,
} from "react-icons/fa";
import "./HomeBook.css";
import { fetchFeaturedBooks } from "../../api/booksService";
import {
  useShopStore,
  toggleWishlist as toggleShopWishlist,
  addToCart as addShopToCart,
} from "../ShopMain/useShopStore";

const FALLBACK_COVER =
  "https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&w=800&q=85";

const BOOKS_PER_PAGE = 8;

const handleImageError = (e) => {
  e.currentTarget.onerror = null;
  e.currentTarget.src = FALLBACK_COVER;
};

// Turns "&lsquo;", "<p>", "<br>" etc. from the admin editor into clean text
const toPlainText = (value = "") => {
  const withBreaks = String(value).replace(/<br\s*\/?>|<\/p>/gi, "\n");
  const doc = new DOMParser().parseFromString(withBreaks, "text/html");
  return (doc.body.textContent || "").trim();
};

const PERKS = [
  {
    id: "returns",
    icon: <FaUndoAlt />,
    title: "Return & Refund",
    subtitle: "Money back guarantee",
  },
  {
    id: "payment",
    icon: <FaShieldAlt />,
    title: "Secure Payment",
    subtitle: "Safe and secure checkout",
  },
  {
    id: "support",
    icon: <FaHeadset />,
    title: "Quality Support",
    subtitle: "Always online 24/7",
  },
  {
    id: "offers",
    icon: <FaTags />,
    title: "Daily Offers",
    subtitle: "Special offers for readers",
  },
];

// Description clamped to 4 lines, with "Read more" only when text overflows
const BookDescription = ({ text }) => {
  const ref = useRef(null);
  const [expanded, setExpanded] = useState(false);
  const [canExpand, setCanExpand] = useState(false);
  const cleanText = toPlainText(text);

  useLayoutEffect(() => {
    if (expanded) return undefined;

    const measure = () => {
      const el = ref.current;
      if (el) setCanExpand(el.scrollHeight > el.clientHeight + 1);
    };

    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [cleanText, expanded]);

  if (!cleanText) return null;

  return (
    <div className="hb-modal__about">
      <h3 className="hb-modal__about-title">About this book</h3>
      <p
        ref={ref}
        id="hb-modal-desc"
        className={`hb-modal__desc ${
          expanded ? "hb-modal__desc--open" : "hb-modal__desc--clamped"
        }`}
        tabIndex={expanded ? 0 : undefined}
      >
        {cleanText}
      </p>

      {canExpand && (
        <button
          type="button"
          className="hb-modal__more-btn"
          onClick={() => {
            if (expanded && ref.current) ref.current.scrollTop = 0;
            setExpanded(!expanded);
          }}
          aria-expanded={expanded}
          aria-controls="hb-modal-desc"
        >
          {expanded ? "Read less" : "Read more"}
          <FaChevronDown className="hb-modal__more-icon" />
        </button>
      )}
    </div>
  );
};

const HomeBook = () => {
  const navigate = useNavigate();
  const { wishlist: shopWishlist } = useShopStore();

  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [addedMap, setAddedMap] = useState({});
  const [modalBook, setModalBook] = useState(null);
  const [zoomed, setZoomed] = useState(false);
  const [page, setPage] = useState(1);
  const featuredRef = useRef(null);
  const [toastMessage, setToastMessage] = useState("");
  const toastTimerRef = useRef(null);

  const isInWishlist = (id) =>
    Array.isArray(shopWishlist) &&
    (shopWishlist.includes(id) || shopWishlist.includes(String(id)));

  const closeModal = () => {
    setZoomed(false);
    setModalBook(null);
  };

  const showToast = (message) => {
    setToastMessage(message);

    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }

    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage("");
    }, 3000);
  };

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  // Fetch dynamic featured books toggled from Admin Panel
  useEffect(() => {
    let isMounted = true;
    const loadFeatured = async () => {
      try {
        setLoading(true);
        const data = await fetchFeaturedBooks();
        if (isMounted) {
          setBooks(Array.isArray(data) ? data : []);
        }
      } catch (err) {
        console.error("Failed to load featured books:", err);
        if (isMounted) setBooks([]);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    loadFeatured();
    return () => {
      isMounted = false;
    };
  }, []);

  // Lock page scroll while the quick view is open
  useEffect(() => {
    if (!modalBook) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [modalBook]);

  // Escape closes the zoomed image first, then the quick view
  useEffect(() => {
    if (!modalBook) return undefined;

    const handleEscape = (event) => {
      if (event.key !== "Escape") return;
      if (zoomed) setZoomed(false);
      else setModalBook(null);
    };

    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [modalBook, zoomed]);

  const toggleWishlist = (id) => {
    const willBeAdded = toggleShopWishlist(id);
    showToast(
      willBeAdded
        ? "Book added to your wishlist."
        : "Book removed from your wishlist."
    );
  };

  const handleAddToCart = (id) => {
    if (addedMap[id]) return;

    addShopToCart(id, 1);
    setAddedMap((prev) => ({ ...prev, [id]: true }));
    showToast("Book added to your cart.");

    window.setTimeout(() => {
      setAddedMap((prev) => ({ ...prev, [id]: false }));
    }, 1800);
  };

  const modalOldPrice = Number(
    modalBook?.originalPrice || modalBook?.oldPrice || 0
  );

  const totalPages = Math.max(1, Math.ceil(books.length / BOOKS_PER_PAGE));
  const currentPage = Math.min(page, totalPages);
  const pageBooks = books.slice(
    (currentPage - 1) * BOOKS_PER_PAGE,
    currentPage * BOOKS_PER_PAGE
  );

  const goToPage = (next) => {
    setPage(next);
    featuredRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <section className="home-book">
      {toastMessage && (
        <div className="home-book__toast" role="status" aria-live="polite">
          <FaCheck className="home-book__toast-icon" />
          <span>{toastMessage}</span>
        </div>
      )}

      <div className="home-book__perks">
        {PERKS.map((perk) => (
          <div className="home-book__perk" key={perk.id}>
            <span className="home-book__perk-icon">{perk.icon}</span>

            <span className="home-book__perk-copy">
              <span className="home-book__perk-title">{perk.title}</span>
              <span className="home-book__perk-subtitle">{perk.subtitle}</span>
            </span>
          </div>
        ))}
      </div>

      {(loading || books.length > 0) && (
        <div className="home-book__featured" ref={featuredRef}>
          <div className="home-book__featured-head">
            <div>
              <span className="home-book__eyebrow">OUR CURATED COLLECTION</span>
              <h2 className="home-book__featured-title">Featured Books</h2>
            </div>

            <div className="home-book__featured-controls">
              <button
                type="button"
                className="home-book__explore-btn"
                onClick={() => navigate("/shop")}
              >
                Explore More
                <FaArrowRight className="home-book__explore-icon" />
              </button>
            </div>
          </div>

          <div className="home-book__carousel-wrapper" id="home-book-collection">
            <div className="home-book__grid">
              {loading
                ? Array.from({ length: BOOKS_PER_PAGE }).map((_, idx) => (
                    <article
                      className="home-book__card home-book__card--skeleton"
                      key={`skel-${idx}`}
                    >
                      <div className="home-book__card-media" />
                      <div className="home-book__card-body">
                        <div className="home-book__skel-line" />
                        <div className="home-book__skel-line home-book__skel-line--wide" />
                        <div className="home-book__skel-line" />
                      </div>
                    </article>
                  ))
                : pageBooks.map((book) => {
                    const isWished = isInWishlist(book.id);
                    const isAdded = Boolean(addedMap[book.id]);
                    const price = Number(book.price || 0);
                    const oldPrice = Number(
                      book.originalPrice || book.oldPrice || 0
                    );

                    return (
                      <article className="home-book__card" key={book.id}>
                        <div className="home-book__card-media">
                          <div className="home-book__badges">
                            {book.isHighestSelling ||
                            book.badge === "Top Selling" ? (
                              <span className="home-book__badge home-book__badge--top">
                                🔥 Top Selling
                              </span>
                            ) : book.hot ? (
                              <span className="home-book__badge home-book__badge--hot">
                                Bestseller
                              </span>
                            ) : null}

                            {book.discount ? (
                              <span className="home-book__badge home-book__badge--sale">
                                -{book.discount}%
                              </span>
                            ) : null}
                          </div>

                          <div
                            className="home-book__cover-wrapper"
                            onClick={() => setModalBook(book)}
                          >
                            <img
                              src={book.image}
                              alt={`Cover of ${book.title}`}
                              className="home-book__cover-img"
                              loading="lazy"
                              onError={handleImageError}
                            />
                          </div>

                          <div className="home-book__quick-actions">
                            <button
                              type="button"
                              className={`home-book__quick-btn ${
                                isWished ? "home-book__quick-btn--active" : ""
                              }`}
                              onClick={() => toggleWishlist(book.id)}
                              aria-pressed={isWished}
                              aria-label={
                                isWished
                                  ? "Remove from wishlist"
                                  : "Add to wishlist"
                              }
                            >
                              {isWished ? <FaHeart /> : <FaRegHeart />}
                            </button>

                            <button
                              type="button"
                              className="home-book__quick-btn"
                              aria-label={`Quick view ${book.title}`}
                              onClick={() => setModalBook(book)}
                            >
                              <FaEye />
                            </button>
                          </div>
                        </div>

                        <div className="home-book__card-body">
                          <p className="home-book__genre">
                            {book.genre || book.category || "Literature"}
                          </p>

                          <h3
                            className="home-book__title"
                            onClick={() => setModalBook(book)}
                            title={book.title}
                          >
                            {book.title}
                          </h3>

                          <p className="home-book__price">
                            <span className="home-book__price-current">
                              ₹{price.toFixed(2)}
                            </span>

                            {oldPrice > price && (
                              <span className="home-book__price-original">
                                ₹{oldPrice.toFixed(2)}
                              </span>
                            )}
                          </p>

                          <div className="home-book__meta">
                            <span className="home-book__author">
                              <span className="home-book__avatar">
                                {(book.author || "A").charAt(0).toUpperCase()}
                              </span>
                              {book.author || "Author"}
                            </span>
                          </div>

                          <button
                            type="button"
                            className={`home-book__add-btn ${
                              isAdded ? "home-book__add-btn--added" : ""
                            }`}
                            onClick={() => handleAddToCart(book.id)}
                            disabled={isAdded}
                          >
                            {isAdded ? <FaCheck /> : <FaShoppingBasket />}
                            {isAdded ? "Added" : "Add To Cart"}
                          </button>
                        </div>
                      </article>
                    );
                  })}
            </div>
          </div>

          {!loading && totalPages > 1 && (
            <nav className="home-book__pagination" aria-label="Featured books pages">
              <button
                type="button"
                className="home-book__page-btn"
                onClick={() => goToPage(currentPage - 1)}
                disabled={currentPage === 1}
                aria-label="Previous page"
              >
                <FaChevronLeft />
              </button>

              {Array.from({ length: totalPages }, (_, index) => index + 1).map(
                (number) => (
                  <button
                    type="button"
                    key={number}
                    className={`home-book__page-btn ${
                      number === currentPage ? "is-active" : ""
                    }`}
                    onClick={() => goToPage(number)}
                    aria-current={number === currentPage ? "page" : undefined}
                  >
                    {number}
                  </button>
                )
              )}

              <button
                type="button"
                className="home-book__page-btn"
                onClick={() => goToPage(currentPage + 1)}
                disabled={currentPage === totalPages}
                aria-label="Next page"
              >
                <FaChevronRight />
              </button>
            </nav>
          )}
        </div>
      )}

      {modalBook && createPortal(
        <div className="hb-modal__backdrop" onClick={closeModal}>
          <div
            className="hb-modal__container"
            role="dialog"
            aria-modal="true"
            aria-labelledby="hb-modal-title"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              className="hb-modal__close-btn"
              onClick={closeModal}
              aria-label="Close dialog"
            >
              <FaTimes />
            </button>

            <div className="hb-modal__grid">
              <button
                type="button"
                className="hb-modal__media"
                onClick={() => setZoomed(true)}
                aria-label="View full image"
              >
                {/* blurred copy fills the empty space around the full image */}
                <img
                  src={modalBook.image || FALLBACK_COVER}
                  alt={`Cover of ${modalBook.title}`}
                  className="hb-modal__img"
                  key={modalBook.id}
                  onError={handleImageError}
                />
                <span className="hb-modal__zoom-hint">
                  <FaExpand /> View full image
                </span>
              </button>

              <div className="hb-modal__panel">
                <div className="hb-modal__content" key={modalBook.id}>
                  <div className="hb-modal__badge-row">
                    {(modalBook.genre || modalBook.category) && (
                      <span className="hb-modal__genre-tag">
                        {modalBook.genre || modalBook.category}
                      </span>
                    )}
                    {modalBook.hot ? (
                      <span className="hb-modal__hot-pill">Bestseller</span>
                    ) : null}
                  </div>

                  <h2 className="hb-modal__title" id="hb-modal-title">
                    {modalBook.title}
                  </h2>

                  <p className="hb-modal__author-name">
                    Written by <strong>{modalBook.author || "Author"}</strong>
                  </p>

                  <div className="hb-modal__price-box">
                    <span className="hb-modal__current-price">
                      ₹{Number(modalBook.price || 0).toFixed(2)}
                    </span>

                    {modalOldPrice > Number(modalBook.price || 0) && (
                      <span className="hb-modal__orig-price">
                        ₹{modalOldPrice.toFixed(2)}
                      </span>
                    )}

                    {modalBook.discount ? (
                      <span className="hb-modal__save-badge">
                        Save {modalBook.discount}%
                      </span>
                    ) : null}
                  </div>

                  <div className="hb-modal__specs-grid">
                    <div className="hb-modal__spec-item">
                      <FaBookOpen className="hb-modal__spec-icon" />
                      <div>
                        <span className="hb-modal__spec-label">Length</span>
                        <span className="hb-modal__spec-val">
                          {modalBook.pages || 240} Pages
                        </span>
                      </div>
                    </div>

                    <div className="hb-modal__spec-item">
                      <FaShieldAlt className="hb-modal__spec-icon" />
                      <div>
                        <span className="hb-modal__spec-label">Publisher</span>
                        <span className="hb-modal__spec-val">
                          {modalBook.publisher || "Lekhani Publications"}
                        </span>
                      </div>
                    </div>
                  </div>

                  <BookDescription key={modalBook.id} text={modalBook.description} />
                </div>

                <div className="hb-modal__footer-actions">
                  <button
                    type="button"
                    className="hb-modal__buy-btn"
                    onClick={() => {
                      handleAddToCart(modalBook.id);
                      closeModal();
                    }}
                  >
                    <FaShoppingBasket />
                    Add To Cart — ₹{Number(modalBook.price || 0).toFixed(2)}
                  </button>

                  <button
                    type="button"
                    className={`hb-modal__wish-btn ${
                      isInWishlist(modalBook.id) ? "active" : ""
                    }`}
                    onClick={() => toggleWishlist(modalBook.id)}
                    aria-label="Toggle wishlist"
                    aria-pressed={isInWishlist(modalBook.id)}
                  >
                    {isInWishlist(modalBook.id) ? <FaHeart /> : <FaRegHeart />}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {zoomed && (
            <div
              className="hb-zoom"
              onClick={(event) => {
                event.stopPropagation();
                setZoomed(false);
              }}
            >
              <img
                src={modalBook.image || FALLBACK_COVER}
                alt={`Full cover of ${modalBook.title}`}
                className="hb-zoom__img"
                onError={handleImageError}
              />
              <button type="button" className="hb-zoom__close" aria-label="Close full image">
                <FaTimes />
              </button>
            </div>
          )}
        </div>,
        document.body
      )}
    </section>
  );
};

export default HomeBook;