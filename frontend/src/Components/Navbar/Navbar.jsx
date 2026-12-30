import React, { useEffect, useState, useCallback, useRef, useMemo } from "react";
import { NavLink, Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useShopStore, syncWithCatalog } from "../ShopMain/useShopStore";
import { resolveMediaUrl } from "../../api/axios";
import { prefetchArticles } from "../../utils/articleCache";
import { fetchShopCatalog, prefetchShopCatalog } from "../../utils/shopCache";
import "./Navbar.css";

const DEFAULT_BOOK_IMG =
  "https://pub-5e3b0c1d71d241058b9353d8686f5b63.r2.dev/assets/05.webp";
const LOGO_IMG =
  "https://pub-5e3b0c1d71d241058b9353d8686f5b63.r2.dev/assets/booklogo.webp";

const navItems = [
  { label: "Home", path: "/" },
  { label: "Shop", path: "/shop" },
  { label: "Article", path: "/article" },
  { label: "Contact", path: "/contact" },
];

const accountLinks = [
  { label: "Profile", path: "/profile" },
  { label: "My Addresses", path: "/addresses" },
  { label: "My Orders", path: "/orders" },
];

const userMenuLinks = [
  ...accountLinks,
  { label: "Wishlist", path: "/wishlist" },
  { label: "Shopping Cart", path: "/cart" },
];

const slugify = (text) =>
  String(text || "")
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

const normalizeKey = (text) =>
  String(text || "")
    .toLowerCase()
    .trim()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]/g, "");

const booksIn = (books, label) => {
  const key = normalizeKey(label);
  return books.filter((book) => {
    if (!book.category) return false;
    const bookKey = normalizeKey(book.category);
    return bookKey === key || bookKey.includes(key) || key.includes(bookKey);
  });
};

const extractArray = (payload) => {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.categories)) return payload.categories;
  if (Array.isArray(payload?.books)) return payload.books;
  return [];
};

const Icon = ({ size = 18, width = 1.9, className, children }) => (
  <svg
    className={className}
    viewBox="0 0 24 24"
    width={size}
    height={size}
    fill="none"
    stroke="currentColor"
    strokeWidth={width}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    {children}
  </svg>
);

const Chevron = ({ className }) => (
  <Icon size={14} width={2.2} className={className}>
    <path d="m9 18 6-6-6-6" />
  </Icon>
);

const Caret = () => (
  <Icon size={13} width={2.4} className="nav-cat-caret">
    <path d="m6 9 6 6 6-6" />
  </Icon>
);

const GridIcon = () => (
  <Icon size={17}>
    <rect x="3.5" y="3.5" width="17" height="17" rx="2" />
    <path d="M3.5 9.2h17M3.5 14.8h17M9.2 3.5v17M14.8 3.5v17" />
  </Icon>
);

const Navbar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { currentUser, logout } = useAuth();
  const { wishlist, cartCount } = useShopStore();
  const wishlistCount = wishlist.length;

  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [isCatOpen, setIsCatOpen] = useState(false);
  const [categories, setCategories] = useState([]);
  const [allBooks, setAllBooks] = useState([]);
  const [activeCat, setActiveCat] = useState("");
  const [mobileCatOpen, setMobileCatOpen] = useState(false);
  const [mobileSubOpen, setMobileSubOpen] = useState(null);

  const shellRef = useRef(null);
  const userMenuRef = useRef(null);
  const catWrapRef = useRef(null);
  const catTriggerRef = useRef(null);
  const hoverTimer = useRef(null);
  const openedByHover = useRef(false);

  // Keep the dropdown exactly under the button, with the same width
  const syncCategoryMetrics = useCallback(() => {
    const trigger = catTriggerRef.current;
    const wrap = catWrapRef.current;
    if (!trigger || !wrap) return;
    const t = trigger.getBoundingClientRect();
    const w = wrap.getBoundingClientRect();
    if (t.width > 0) {
      wrap.style.setProperty("--cat-trigger-w", `${t.width}px`);
      wrap.style.setProperty("--cat-left", `${t.left - w.left}px`);
    }
  }, []);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) {
        setIsUserMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    let isMounted = true;
    const fetchNavData = async () => {
      try {
        const catalog = await fetchShopCatalog();
        const bookMap = new Map();
        (catalog?.books || []).forEach((b) => {
          if (!b || (b.status && String(b.status).toLowerCase() !== "published")) return;
          const id = String(b._id || b.id || b.title);
          if (bookMap.has(id)) return;
          bookMap.set(id, {
            id,
            title: b.title,
            author: b.author || "Lekhani Author",
            price: b.offerPrice ?? b.price,
            oldPrice: b.offerPrice && b.price > b.offerPrice ? b.price : null,
            category:
              typeof b.category === "object"
                ? b.category?.name || b.category?.title || ""
                : b.category || "General",
            image: resolveMediaUrl(b.image, DEFAULT_BOOK_IMG),
          });
        });
        const dbBooks = Array.from(bookMap.values());

        const catMap = new Map();
        const addCategory = (name, extra) => {
          const label = String(name || "").trim();
          const slug = slugify(label);
          if (label && !catMap.has(slug)) {
            catMap.set(slug, { slug, label, ...extra });
          }
        };
        (catalog?.categories || []).forEach((c) =>
          addCategory(c?.name || c?.title, { tag: c?.color ? "New" : null })
        );
        dbBooks.forEach((b) => addCategory(b.category));

        const finalCategories = Array.from(catMap.values()).filter(
          (cat) => booksIn(dbBooks, cat.label).length > 0
        );

        if (isMounted) {
          setCategories(finalCategories);
          setAllBooks(dbBooks);
          if (dbBooks.length > 0) syncWithCatalog(dbBooks.map((b) => b.id));
          setActiveCat(finalCategories[0]?.slug || "");
        }
      } catch (err) {
        console.error("Failed to load navbar categories or books:", err);
      }
    };

    fetchNavData();
    return () => {
      isMounted = false;
    };
  }, []);

  // Switch to the fixed navbar once the original position has scrolled away
  useEffect(() => {
    const update = () => {
      const shell = shellRef.current;
      if (shell) setIsScrolled(shell.getBoundingClientRect().bottom <= 0);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  useEffect(() => {
    syncCategoryMetrics();
    window.addEventListener("resize", syncCategoryMetrics);
    return () => window.removeEventListener("resize", syncCategoryMetrics);
  }, [syncCategoryMetrics, isScrolled, isCatOpen]);

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "smooth" });
  }, [location.pathname]);

  useEffect(() => {
    setIsCatOpen(false);
  }, [location.pathname, isScrolled]);

  useEffect(() => {
    if (!isCatOpen) openedByHover.current = false;
    else if (categories.length > 0) setActiveCat(categories[0].slug);
  }, [isCatOpen, categories]);

  useEffect(() => {
    document.body.style.overflow = isMobileMenuOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [isMobileMenuOpen]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key !== "Escape") return;
      if (isMobileMenuOpen) setIsMobileMenuOpen(false);
      if (isCatOpen) {
        setIsCatOpen(false);
        catTriggerRef.current?.focus();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isMobileMenuOpen, isCatOpen]);

  useEffect(() => {
    if (!isCatOpen) return;
    const handleOutside = (e) => {
      if (catWrapRef.current && !catWrapRef.current.contains(e.target)) {
        setIsCatOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("touchstart", handleOutside, { passive: true });
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("touchstart", handleOutside);
    };
  }, [isCatOpen]);

  useEffect(() => () => clearTimeout(hoverTimer.current), []);

  const canHover = () =>
    window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  const openCatHover = () => {
    if (!canHover()) return;
    syncCategoryMetrics();
    clearTimeout(hoverTimer.current);
    if (!isCatOpen) openedByHover.current = true;
    setIsCatOpen(true);
  };

  const closeCatHover = () => {
    if (!canHover()) return;
    clearTimeout(hoverTimer.current);
    hoverTimer.current = setTimeout(() => setIsCatOpen(false), 240);
  };

  const toggleCat = () => {
    syncCategoryMetrics();
    clearTimeout(hoverTimer.current);
    if (openedByHover.current) {
      openedByHover.current = false;
      setIsCatOpen(true);
      return;
    }
    setIsCatOpen((prev) => !prev);
  };

  const handleNavClick = useCallback(
    (path) => {
      setIsMobileMenuOpen(false);
      setIsCatOpen(false);
      if (location.pathname === path) {
        window.scrollTo({ top: 0, left: 0, behavior: "smooth" });
      }
    },
    [location.pathname]
  );

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const query = searchQuery.trim();
    if (query) {
      navigate(`/shop?search=${encodeURIComponent(query)}`);
      setSearchQuery("");
      setIsMobileMenuOpen(false);
      setIsCatOpen(false);
    }
  };

  const handleLogout = () => {
    setIsUserMenuOpen(false);
    setIsMobileMenuOpen(false);
    logout();
    navigate("/login");
  };

  const shopUrl = (category, search) =>
    `/shop?category=${encodeURIComponent(category)}` +
    (search ? `&search=${encodeURIComponent(search)}` : "");

  const active = categories.find((c) => c.slug === activeCat) || categories[0];

  const activeBooks = useMemo(
    () => (active ? booksIn(allBooks, active.label) : []),
    [active, allBooks]
  );

  // One button for both navbar states, so it always looks the same
  const categoryButton = (
    <button
      type="button"
      ref={catTriggerRef}
      className={`nav-cat-trigger ${isCatOpen ? "is-open" : ""}`}
      aria-haspopup="true"
      aria-expanded={isCatOpen}
      aria-controls="category-panel"
      onClick={toggleCat}
      onMouseEnter={openCatHover}
      onMouseLeave={closeCatHover}
    >
      <GridIcon />
      <span>Categories</span>
      <Caret />
    </button>
  );

  const categoryPanel = (
    <div
      id="category-panel"
      className={`cat-panel ${isCatOpen ? "cat-panel--open" : ""}`}
      onMouseEnter={openCatHover}
      onMouseLeave={closeCatHover}
      aria-hidden={!isCatOpen}
    >
      {!active ? (
        <div className="cat-list cat-book-empty">No categories found</div>
      ) : (
        <>
          <ul className="cat-list" aria-label="Book categories">
            {categories.map((cat, i) => (
              <li
                key={cat.slug}
                style={{ "--i": i }}
                onMouseEnter={() => setActiveCat(cat.slug)}
              >
                <Link
                  to={shopUrl(cat.label)}
                  className={`cat-list-item ${
                    active.slug === cat.slug ? "is-active" : ""
                  }`}
                  onFocus={() => setActiveCat(cat.slug)}
                  onClick={() => handleNavClick("/shop")}
                >
                  <span className="cat-label">{cat.label}</span>
                  <Chevron className="cat-chevron" />
                </Link>
              </li>
            ))}
          </ul>

          <div className="cat-flyout" key={active.slug}>
            <div className="cat-flyout-title">{active.label}</div>
            <ul className="cat-sub-list">
              {activeBooks.map((book, i) => (
                <li key={book.id} style={{ "--i": i }}>
                  <Link
                    to={shopUrl(book.category, book.title)}
                    className="cat-sub-link"
                    onClick={() => handleNavClick("/shop")}
                  >
                    {book.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </>
      )}
    </div>
  );

  const userInitial = (currentUser?.name || currentUser?.firstName || "U")[0];

  return (
    <div className="navbar-shell" ref={shellRef}>
      <header
        className={`navbar-container ${
          isScrolled ? "is-sticky" : "is-default"
        }`}
      >
        <div className="navbar-inner">
          <div className="nav-brand">
            <Link
              to="/"
              className="nav-brand-link"
              onClick={() => handleNavClick("/")}
              aria-label="Lekhani Home"
            >
              <img
                src={LOGO_IMG}
                alt="Lekhani Logo"
                className="nav-brand-img"
                width="140"
                height="40"
              />
            </Link>
          </div>

          {!isScrolled ? (
            <div className="nav-default-center">
              <div className="nav-search-wrap" ref={catWrapRef}>
                <form
                  onSubmit={handleSearchSubmit}
                  className="nav-search-bar"
                  role="search"
                >
                  {categoryButton}
                  <input
                    type="search"
                    placeholder="Search for books or keywords..."
                    className="nav-search-input"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                  <button
                    type="submit"
                    className="nav-search-submit"
                    aria-label="Search"
                  >
                    <Icon width={2.4}>
                      <circle cx="11" cy="11" r="7.5" />
                      <path d="m20 20-3.8-3.8" />
                    </Icon>
                  </button>
                </form>
                {categoryPanel}
              </div>

              <div className="nav-contact-info">
                <div className="nav-call-icon">
                  <Icon width={2}>
                    <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
                  </Icon>
                </div>
                <div className="nav-call-details">
                  <span className="nav-call-label">Call Us Now</span>
                  <a href="tel:+919692075298" className="nav-call-number">
                    +91 9692075298
                  </a>
                </div>
              </div>
            </div>
          ) : (
            <nav className="nav-links-menu" aria-label="Main Navigation">
              <div className="nav-cat-sticky" ref={catWrapRef}>
                {categoryButton}
                {categoryPanel}
              </div>
              {navItems.map((item) => (
                <NavLink
                  key={item.label}
                  to={item.path}
                  end={item.path === "/"}
                  className={({ isActive }) =>
                    `nav-link-item ${isActive ? "nav-link-item--active" : ""}`
                  }
                  onMouseEnter={
                    item.path === "/article"
                      ? prefetchArticles
                      : item.path === "/shop"
                      ? prefetchShopCatalog
                      : undefined
                  }
                  onFocus={
                    item.path === "/article"
                      ? prefetchArticles
                      : item.path === "/shop"
                      ? prefetchShopCatalog
                      : undefined
                  }
                  onClick={() => handleNavClick(item.path)}
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>
          )}

          <div className="nav-actions">
            <Link
              to="/wishlist"
              className="nav-round-btn"
              aria-label="View Wishlist"
              onClick={() => handleNavClick("/wishlist")}
            >
              <span className="nav-badge">{wishlistCount}</span>
              <Icon size={19}>
                <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
              </Icon>
            </Link>

            <Link
              to="/cart"
              className="nav-round-btn"
              aria-label="View Shopping Cart"
              onClick={() => handleNavClick("/cart")}
            >
              <span className="nav-badge">{cartCount}</span>
              <Icon size={19}>
                <circle cx="8" cy="21" r="1" />
                <circle cx="19" cy="21" r="1" />
                <path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12" />
              </Icon>
            </Link>

            {!isScrolled && currentUser && (
              <div className="nav-user-menu" ref={userMenuRef}>
                <button
                  type="button"
                  className="nav-user-trigger"
                  onClick={() => setIsUserMenuOpen((prev) => !prev)}
                  aria-expanded={isUserMenuOpen}
                  title={`Logged in as ${currentUser.name || currentUser.email}`}
                >
                  <span className="nav-user-avatar">{userInitial}</span>
                  <span className="nav-user-name">
                    {currentUser.firstName ||
                      currentUser.name?.split(" ")[0] ||
                      "User"}
                  </span>
                  <span
                    className={`nav-user-caret ${
                      isUserMenuOpen ? "nav-user-caret--open" : ""
                    }`}
                  >
                    ▼
                  </span>
                </button>

                {isUserMenuOpen && (
                  <div className="nav-user-dropdown">
                    <div className="nav-user-header">
                      <strong>{currentUser.name || "Reader"}</strong>
                    </div>
                    {userMenuLinks.map((item) => (
                      <Link
                        key={item.path}
                        to={item.path}
                        className="nav-user-item"
                        onClick={() => setIsUserMenuOpen(false)}
                      >
                        {item.label}
                      </Link>
                    ))}
                    <button
                      type="button"
                      className="nav-user-item nav-user-item--logout"
                      onClick={handleLogout}
                    >
                      Logout
                    </button>
                  </div>
                )}
              </div>
            )}

            <button
              type="button"
              className={`nav-menu-toggle ${
                isMobileMenuOpen ? "menu-open" : ""
              }`}
              aria-label={isMobileMenuOpen ? "Close menu" : "Open menu"}
              aria-expanded={isMobileMenuOpen}
              onClick={() => setIsMobileMenuOpen((prev) => !prev)}
            >
              <span></span>
              <span></span>
              <span></span>
            </button>
          </div>
        </div>

        <div
          className={`nav-drawer-backdrop ${
            isMobileMenuOpen ? "nav-drawer-backdrop--active" : ""
          }`}
          onClick={() => setIsMobileMenuOpen(false)}
          aria-hidden="true"
        />

        <aside
          className={`nav-drawer-menu ${
            isMobileMenuOpen ? "nav-drawer-menu--active" : ""
          }`}
          aria-label="Mobile Navigation"
        >
          <div className="nav-drawer-content">
            <div className="drawer-title">
              <span>Menu</span>
              <button
                type="button"
                onClick={() => setIsMobileMenuOpen(false)}
                className="drawer-close"
                aria-label="Close menu"
              >
                &times;
              </button>
            </div>

            <div className={`drawer-cat ${mobileCatOpen ? "is-open" : ""}`}>
              <button
                type="button"
                className="drawer-cat-toggle"
                aria-expanded={mobileCatOpen}
                onClick={() => setMobileCatOpen((prev) => !prev)}
              >
                <span className="drawer-cat-toggle-label">
                  <GridIcon />
                  Categories
                </span>
                <Chevron className="drawer-cat-caret" />
              </button>

              <div className="drawer-cat-body">
                <div className="drawer-cat-inner">
                  {categories.length === 0 && (
                    <div className="cat-book-empty">No categories found</div>
                  )}
                  {categories.map((cat) => {
                    const isSubOpen = mobileSubOpen === cat.slug;
                    const catBooks = booksIn(allBooks, cat.label);
                    return (
                      <div
                        key={cat.slug}
                        className={`drawer-cat-item ${
                          isSubOpen ? "is-open" : ""
                        }`}
                      >
                        <button
                          type="button"
                          className="drawer-cat-row"
                          aria-expanded={isSubOpen}
                          onClick={() =>
                            setMobileSubOpen(isSubOpen ? null : cat.slug)
                          }
                        >
                          <span>{cat.label}</span>
                          <Chevron className="drawer-cat-caret" />
                        </button>
                        <div className="drawer-sub-body">
                          <ul className="drawer-sub-inner">
                            <li>
                              <Link
                                to={shopUrl(cat.label)}
                                className="drawer-sub-link drawer-sub-link--all"
                                onClick={() => handleNavClick("/shop")}
                              >
                                All in {cat.label} ({catBooks.length})
                              </Link>
                            </li>
                            {catBooks.slice(0, 4).map((b) => (
                              <li key={b.id}>
                                <Link
                                  to={shopUrl(cat.label, b.title)}
                                  className="drawer-sub-link"
                                  onClick={() => handleNavClick("/shop")}
                                >
                                  {b.title}
                                </Link>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            <nav className="drawer-nav-list">
              {[
                ...navItems,
                {
                  label: `Wishlist${wishlistCount ? ` (${wishlistCount})` : ""}`,
                  path: "/wishlist",
                },
                {
                  label: `Cart${cartCount ? ` (${cartCount})` : ""}`,
                  path: "/cart",
                },
              ].map((item) => (
                <NavLink
                  key={item.path}
                  to={item.path}
                  end={item.path === "/"}
                  className={({ isActive }) =>
                    `nav-drawer-link ${isActive ? "active" : ""}`
                  }
                  onMouseEnter={
                    item.path === "/article"
                      ? prefetchArticles
                      : item.path === "/shop"
                      ? prefetchShopCatalog
                      : undefined
                  }
                  onTouchStart={
                    item.path === "/article"
                      ? prefetchArticles
                      : item.path === "/shop"
                      ? prefetchShopCatalog
                      : undefined
                  }
                  onClick={() => handleNavClick(item.path)}
                >
                  <span>{item.label}</span>
                  <span className="drawer-arrow">&rarr;</span>
                </NavLink>
              ))}

              {currentUser ? (
                <div className="drawer-account">
                  <div className="drawer-account-head">
                    <span className="nav-user-avatar">{userInitial}</span>
                    <strong>{currentUser.name}</strong>
                  </div>
                  {accountLinks.map((item) => (
                    <Link
                      key={item.path}
                      to={item.path}
                      className="nav-drawer-link"
                      onClick={() => handleNavClick(item.path)}
                    >
                      <span>{item.label}</span>
                      <span className="drawer-arrow">&rarr;</span>
                    </Link>
                  ))}
                  <button
                    type="button"
                    className="drawer-logout"
                    onClick={handleLogout}
                  >
                    Logout
                  </button>
                </div>
              ) : (
                <Link
                  to="/login"
                  className="nav-drawer-signup"
                  onClick={() => handleNavClick("/login")}
                >
                  Login
                </Link>
              )}
            </nav>
          </div>
        </aside>
      </header>
    </div>
  );
};

export default Navbar;