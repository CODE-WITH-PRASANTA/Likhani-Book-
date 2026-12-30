import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { resolveMediaUrl } from "../../api/axios";
import { fetchShopCatalog, getCachedShopCatalog } from "../../utils/shopCache";
import "./ShopMain.css";
import {
  FaSearch, FaShoppingBasket, FaHeart, FaRegHeart, FaArrowUp, FaThLarge,
  FaList, FaTimes, FaSlidersH, FaChevronLeft, FaChevronRight, FaCheck,
  FaBookOpen, FaPlus, FaMinus,
} from "react-icons/fa";
import { formatPrice } from "./shopData";
import { useShopStore, useToast, toggleWishlist, addToCart, decrementCart } from "./useShopStore";

const sortOptions = ["Default Sorting", "Top Selling", "Sort By Popularity", "Sort By Latest", "Price: Low To High", "Price: High To Low"];
const PRICE_MIN = 0;
const PRICE_MAX = 10000;
const ITEMS_PER_PAGE = 8;
const FALLBACK_IMAGE = "https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=800&auto=format&fit=crop&q=80";

export const slugify = (text = "") =>
  text.toLowerCase().trim().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

const normalizeCategory = (text = "") =>
  text.toLowerCase().trim().replace(/&/g, "and").replace(/[^a-z0-9]/g, "");

const matchesCategory = (product, category) => {
  if (!product.category) return false;
  const a = normalizeCategory(product.category);
  const b = normalizeCategory(category);
  return a === b || a.includes(b) || b.includes(a);
};

const handleImageError = (event) => {
  const img = event.currentTarget;
  if (img.src !== FALLBACK_IMAGE) {
    img.src = FALLBACK_IMAGE;
    return;
  }
  img.style.visibility = "hidden";
  img.parentNode.classList.add("ShopMain__cover--broken");
};

// Shows "&lsquo;" and similar codes as real characters
const toPlainText = (html = "") => {
  const spaced = String(html).replace(/<[^>]+>/g, " ");
  const doc = new DOMParser().parseFromString(spaced, "text/html");
  return (doc.body.textContent || "").replace(/\s+/g, " ").trim();
};

// Turns one backend record into the shape the cards use
const toProduct = (b, id) => {
  const price = Number(b.price) || 0;
  const offer = Number(b.offerPrice) || 0;
  const onSale = offer > 0 && price > offer;
  const image = resolveMediaUrl(b.image, FALLBACK_IMAGE);

  return {
    id,
    sku: b.sku || (b.isbn ? `ISBN-${b.isbn}` : null),
    title: b.title || "Untitled Book",
    author: b.author?.trim() || "Likhani Author",
    price: onSale ? offer : price,
    oldPrice: onSale ? price : null,
    category: b.category || "Uncategorized",
    hot: Boolean(b.featured),
    image,
    imageLarge: image,
    inStock: b.stock === undefined || b.stock === null ? true : Number(b.stock) > 0,
    stock: b.stock !== undefined && b.stock !== null ? Number(b.stock) : null,
    pages: Number(b.pages) > 0 ? Number(b.pages) : null,
    language: b.language?.trim() || null,
    publisher: b.publisher?.trim() || null,
    rating: b.rating ? Number(b.rating) : 5,
    onSale,
    popularity: 90,
    totalSold: Number(b.totalSold) || 0,
    latestDate: b.createdAt || new Date().toISOString(),
    description: b.description || "",
    cleanDescription: toPlainText(b.description || ""),
    discount: onSale ? Math.round(((price - offer) / price) * 100) : 0,
    isTopSelling: Boolean(b.isTopSelling),
    isBestSeller: Boolean(b.isBestSeller),
    isHighestSelling: Boolean(b.isTopSelling),
    isTopSeller: Boolean(b.isTopSelling || b.isBestSeller),
    badge: b.isTopSelling ? "Top Selling" : b.isBestSeller ? "Best Seller" : b.featured ? "Featured" : onSale ? "Sale" : "",
  };
};

const ShopMain = () => {
  const [searchParams] = useSearchParams();
  const urlCategory = searchParams.get("category");
  const urlSearch = searchParams.get("search");
  const urlSort = searchParams.get("sort");

  const [searchTerm, setSearchTerm] = useState(urlSearch || "");
  const [selectedCategory, setSelectedCategory] = useState(urlCategory || "All Categories");
  const [inStockOnly, setInStockOnly] = useState(false);
  const [onSaleOnly, setOnSaleOnly] = useState(false);
  const [wishlistOnly, setWishlistOnly] = useState(false);
  const [priceMin, setPriceMin] = useState(PRICE_MIN);
  const [priceMax, setPriceMax] = useState(PRICE_MAX);
  const [selectedSort, setSelectedSort] = useState(
    urlSort === "best-selling" || urlSort === "top-selling" ? "Top Selling" : sortOptions[0]
  );
  const [allProducts, setAllProducts] = useState(() => {
    const cached = getCachedShopCatalog();
    if (!cached?.books?.length) return [];
    const map = new Map();
    cached.books.forEach((b) => {
      if (!b || (b.status && String(b.status).toLowerCase() !== "published")) return;
      const id = String(b._id || b.id);
      if (!map.has(id)) map.set(id, toProduct(b, id));
    });
    return Array.from(map.values());
  });
  const [loading, setLoading] = useState(() => {
    const cached = getCachedShopCatalog();
    return !(cached?.books?.length > 0);
  });
  const [, setDbCategories] = useState(() => {
    const cached = getCachedShopCatalog();
    return Array.isArray(cached?.categories) ? cached.categories.map((c) => c.name).filter(Boolean) : [];
  });
  const [viewMode, setViewMode] = useState("grid");
  const [currentPage, setCurrentPage] = useState(1);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [showScrollTop, setShowScrollTop] = useState(false);

  const { wishlist, cart, cartCount } = useShopStore();
  const [toast, showToast] = useToast();
  const topRef = useRef(null);
  const sidebarRef = useRef(null);

  useEffect(() => {
    let isMounted = true;
    const hasCached = Boolean(getCachedShopCatalog()?.books?.length);

    const fetchBackendData = async () => {
      try {
        if (!hasCached) setLoading(true);
        const catalog = await fetchShopCatalog({ force: hasCached });
        if (!isMounted) return;

        const map = new Map();
        (catalog?.books || []).forEach((b) => {
          if (!b || (b.status && String(b.status).toLowerCase() !== "published")) return;
          const id = String(b._id || b.id);
          if (!map.has(id)) map.set(id, toProduct(b, id));
        });

        setAllProducts(Array.from(map.values()));
        if (Array.isArray(catalog?.categories)) {
          setDbCategories(catalog.categories.map((c) => c.name).filter(Boolean));
        }
      } catch (err) {
        console.error("Failed to fetch backend shop data:", err);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchBackendData();
    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (urlCategory) setSelectedCategory(urlCategory);
    if (urlSearch !== null) setSearchTerm(urlSearch);
  }, [urlCategory, urlSearch]);

  /*
    Pinned sidebar (desktop). Does not use CSS sticky, so parent wrappers
    cannot block it. The sidebar follows the scroll, stays below the header,
    and stops when its bottom meets the bottom of the book list.
  */
  useEffect(() => {
    const sidebar = sidebarRef.current;
    const layout = sidebar?.parentElement;
    if (!layout) return undefined;

    const update = () => {
      if (window.innerWidth <= 1024) {
        // filters are a drawer here, so leave it to the CSS
        ["position", "top", "transform"].forEach((p) => sidebar.style.removeProperty(p));
        return;
      }

      // height of the site header
      let el = document.elementFromPoint(window.innerWidth / 2, 1);
      let header = 0;
      while (el && el !== document.body) {
        const { position } = getComputedStyle(el);
        if (position === "fixed" || position === "sticky") {
          header = Math.max(header, el.getBoundingClientRect().bottom);
        }
        el = el.parentElement;
      }
      const offset = header > window.innerHeight / 2 ? 100 : header + 16;

      sidebar.style.setProperty("--ShopMain-offset", `${offset}px`);
      sidebar.style.position = "relative";
      sidebar.style.top = "0px";

      const room = Math.max(layout.offsetHeight - sidebar.offsetHeight, 0);
      const move = Math.min(Math.max(offset - layout.getBoundingClientRect().top, 0), room);
      sidebar.style.transform = `translateY(${move}px)`;
    };

    update();
    const observer = new ResizeObserver(update);
    observer.observe(layout);
    observer.observe(sidebar);
    // "true" also catches scrolling that happens inside a wrapper
    window.addEventListener("scroll", update, true);
    window.addEventListener("resize", update);

    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", update, true);
      window.removeEventListener("resize", update);
    };
  }, []);

  const displayCategories = useMemo(() => {
    const seen = new Map();
    allProducts.forEach((b) => {
      const name = b.category?.trim();
      if (name && !seen.has(name.toLowerCase())) seen.set(name.toLowerCase(), name);
    });
    return ["All Categories", ...seen.values()];
  }, [allProducts]);

  const getCategoryCount = useCallback(
    (name) =>
      name === "All Categories"
        ? allProducts.length
        : allProducts.filter((p) => matchesCategory(p, name)).length,
    [allProducts]
  );

  const handleWishlist = (product) => {
    const added = toggleWishlist(product.id);
    showToast(
      added ? `"${product.title}" added to wishlist.` : `"${product.title}" removed from wishlist.`,
      added ? "love" : "info"
    );
  };

  const handleAddToCart = (product) => {
    if (!product.inStock) return;
    addToCart(product.id, 1);
    showToast(`"${product.title}" added to cart.`);
  };

  const activeFilterCount =
    (selectedCategory !== "All Categories" ? 1 : 0) +
    (searchTerm.trim() ? 1 : 0) +
    (inStockOnly ? 1 : 0) +
    (onSaleOnly ? 1 : 0) +
    (wishlistOnly ? 1 : 0) +
    (priceMin !== PRICE_MIN || priceMax !== PRICE_MAX ? 1 : 0);

  const resetFilters = () => {
    setSelectedCategory("All Categories");
    setSearchTerm("");
    setInStockOnly(false);
    setOnSaleOnly(false);
    setWishlistOnly(false);
    setPriceMin(PRICE_MIN);
    setPriceMax(PRICE_MAX);
    setSelectedSort(sortOptions[0]);
  };

  const filteredProducts = useMemo(() => {
    const search = searchTerm.trim().toLowerCase();

    const result = allProducts.filter((p) => {
      if (search && ![p.title, p.category, p.author].some((v) => v?.toLowerCase().includes(search))) return false;
      if (selectedCategory !== "All Categories" && !matchesCategory(p, selectedCategory)) return false;
      if (inStockOnly && !p.inStock) return false;
      if (onSaleOnly && !p.onSale) return false;
      if (wishlistOnly && !wishlist.includes(p.id)) return false;
      if ((priceMin > PRICE_MIN && p.price < priceMin) || (priceMax < PRICE_MAX && p.price > priceMax)) return false;
      return true;
    });

    const sorters = {
      "Top Selling": (a, b) => b.totalSold - a.totalSold,
      "Sort By Popularity": (a, b) => b.popularity - a.popularity,
      "Sort By Latest": (a, b) => new Date(b.latestDate) - new Date(a.latestDate),
      "Price: Low To High": (a, b) => a.price - b.price,
      "Price: High To Low": (a, b) => b.price - a.price,
    };
    if (sorters[selectedSort]) result.sort(sorters[selectedSort]);
    return result;
  }, [allProducts, searchTerm, selectedCategory, inStockOnly, onSaleOnly, wishlistOnly, wishlist, priceMin, priceMax, selectedSort]);

  const totalPages = Math.max(Math.ceil(filteredProducts.length / ITEMS_PER_PAGE), 1);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, selectedCategory, inStockOnly, onSaleOnly, wishlistOnly, priceMin, priceMax, selectedSort]);

  useEffect(() => {
    if (currentPage > totalPages) setCurrentPage(totalPages);
  }, [currentPage, totalPages]);

  const currentProducts = filteredProducts.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);

  const goToPage = (page) => {
    if (page < 1 || page > totalPages) return;
    setCurrentPage(page);
    if (topRef.current) {
      const top = topRef.current.getBoundingClientRect().top + window.scrollY - 24;
      window.scrollTo({ top, behavior: "smooth" });
    }
  };

  const pageNumbers = useMemo(() => {
    if (totalPages <= 5) return Array.from({ length: totalPages }, (_, i) => i + 1);
    const sorted = [...new Set([1, totalPages, currentPage, currentPage - 1, currentPage + 1])]
      .filter((p) => p >= 1 && p <= totalPages)
      .sort((a, b) => a - b);
    return sorted.flatMap((page, i) => (i > 0 && page - sorted[i - 1] > 1 ? ["gap", page] : [page]));
  }, [currentPage, totalPages]);

  useEffect(() => {
    if (!filtersOpen) return undefined;
    document.body.style.overflow = "hidden";
    const onKey = (event) => event.key === "Escape" && setFiltersOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [filtersOpen]);

  useEffect(() => {
    const onScroll = () => setShowScrollTop(window.scrollY > 500);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const percent = (value) => ((value - PRICE_MIN) / (PRICE_MAX - PRICE_MIN)) * 100;

  return (
    <section className="ShopMain" aria-label="Shop catalog">
      <div className="ShopMain__layout">
        <div
          className={`ShopMain__drawerOverlay ${filtersOpen ? "ShopMain__drawerOverlay--open" : ""}`}
          onClick={() => setFiltersOpen(false)}
        />

        <aside ref={sidebarRef} className={`ShopMain__sidebar ${filtersOpen ? "ShopMain__sidebar--open" : ""}`}>
          <div className="ShopMain__drawerHeader">
            <h2 className="ShopMain__drawerTitle">Filters</h2>
            <button type="button" className="ShopMain__drawerClose" onClick={() => setFiltersOpen(false)} aria-label="Close filters">
              <FaTimes />
            </button>
          </div>

          <div className="ShopMain__sidebarScroll">
            <div className="ShopMain__block">
              <h3 className="ShopMain__blockTitle">Search</h3>
              <div className="ShopMain__search">
                <FaSearch className="ShopMain__searchIcon" aria-hidden="true" />
                <input
                  type="text"
                  className="ShopMain__searchInput"
                  placeholder="Search books"
                  aria-label="Search books"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
                {searchTerm && (
                  <button type="button" className="ShopMain__searchClear" onClick={() => setSearchTerm("")} aria-label="Clear search">
                    <FaTimes />
                  </button>
                )}
              </div>
            </div>

            <div className="ShopMain__block">
              <h3 className="ShopMain__blockTitle">Categories</h3>
              <ul className="ShopMain__categoryList">
                {displayCategories.map((category) => {
                  const active = selectedCategory.toLowerCase().trim() === category.toLowerCase();
                  return (
                    <li key={category}>
                      <button
                        type="button"
                        className={`ShopMain__categoryBtn ${active ? "ShopMain__categoryBtn--active" : ""}`}
                        onClick={() => setSelectedCategory(category)}
                        aria-pressed={active}
                      >
                        <span className="ShopMain__categoryName">{category}</span>
                        <span className="ShopMain__categoryCount">{getCategoryCount(category)}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>

            <div className="ShopMain__block">
              <h3 className="ShopMain__blockTitle">Availability</h3>
              {[
                ["In stock only", inStockOnly, setInStockOnly],
                ["On sale", onSaleOnly, setOnSaleOnly],
                ["My wishlist only", wishlistOnly, setWishlistOnly],
              ].map(([label, value, setter]) => (
                <label className="ShopMain__switch" key={label}>
                  <span className="ShopMain__switchLabel">{label}</span>
                  <input type="checkbox" className="ShopMain__switchInput" checked={value} onChange={() => setter((prev) => !prev)} />
                  <i className="ShopMain__switchTrack" aria-hidden="true" />
                </label>
              ))}
            </div>

            <div className="ShopMain__block">
              <h3 className="ShopMain__blockTitle">My wishlist & cart</h3>
              <div className="ShopMain__quickBar">
                <button
                  type="button"
                  className={`ShopMain__quickBtn ${wishlistOnly ? "ShopMain__quickBtn--active" : ""}`}
                  onClick={() => setWishlistOnly((prev) => !prev)}
                  aria-pressed={wishlistOnly}
                >
                  <span className="ShopMain__quickLabel">
                    <FaHeart className="ShopMain__quickIcon ShopMain__quickIcon--wishlist" />
                    My Wishlist
                  </span>
                  <b className="ShopMain__quickCount">{wishlist.length}</b>
                </button>
                <Link to="/cart" className="ShopMain__quickBtn">
                  <span className="ShopMain__quickLabel">
                    <FaShoppingBasket className="ShopMain__quickIcon ShopMain__quickIcon--cart" />
                    Shopping Cart
                  </span>
                  <b className="ShopMain__quickCount">{cartCount}</b>
                </Link>
              </div>
            </div>

            <div className="ShopMain__block">
              <h3 className="ShopMain__blockTitle">Price range</h3>
              <div className="ShopMain__priceSlider">
                <div className="ShopMain__sliderBg" />
                <div className="ShopMain__sliderFill" style={{ left: `${percent(priceMin)}%`, right: `${100 - percent(priceMax)}%` }} />
                <input
                  type="range" min={PRICE_MIN} max={PRICE_MAX} step="50" value={priceMin}
                  aria-label="Minimum price"
                  onChange={(e) => setPriceMin(Math.min(Number(e.target.value), priceMax - 100))}
                  className="ShopMain__rangeInput"
                />
                <input
                  type="range" min={PRICE_MIN} max={PRICE_MAX} step="50" value={priceMax}
                  aria-label="Maximum price"
                  onChange={(e) => setPriceMax(Math.max(Number(e.target.value), priceMin + 100))}
                  className="ShopMain__rangeInput"
                />
              </div>
              <div className="ShopMain__priceValues">
                <span className="ShopMain__priceValue">{formatPrice(priceMin)}</span>
                <span className="ShopMain__priceValue">{formatPrice(priceMax)}</span>
              </div>
            </div>
          </div>

          <div className="ShopMain__drawerFooter">
            <button
              type="button"
              className="ShopMain__resetBtn"
              onClick={resetFilters}
              disabled={!activeFilterCount && selectedSort === sortOptions[0]}
            >
              Reset filters
            </button>
            <button type="button" className="ShopMain__applyBtn" onClick={() => setFiltersOpen(false)}>
              Show {filteredProducts.length} results
            </button>
          </div>
        </aside>

        <main className="ShopMain__content" ref={topRef}>
          <div className="ShopMain__topBar">
            <button type="button" className="ShopMain__filterToggle" onClick={() => setFiltersOpen(true)}>
              <FaSlidersH />
              Filters
              {activeFilterCount > 0 && <b className="ShopMain__filterCount">{activeFilterCount}</b>}
            </button>

            <p className="ShopMain__results">
              {filteredProducts.length} {filteredProducts.length === 1 ? "book" : "books"}
            </p>

            <div className="ShopMain__topControls">
              <select className="ShopMain__sort" aria-label="Sort products" value={selectedSort} onChange={(e) => setSelectedSort(e.target.value)}>
                {sortOptions.map((option) => (
                  <option key={option} value={option}>{option}</option>
                ))}
              </select>

              <div className="ShopMain__viewIcons" role="group" aria-label="View mode">
                {[["list", <FaList />], ["grid", <FaThLarge />]].map(([mode, icon]) => (
                  <button
                    key={mode}
                    type="button"
                    className={`ShopMain__viewBtn ${viewMode === mode ? "ShopMain__viewBtn--active" : ""}`}
                    onClick={() => setViewMode(mode)}
                    aria-label={`${mode} view`}
                    aria-pressed={viewMode === mode}
                  >
                    {icon}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className={`ShopMain__products ShopMain__products--${viewMode}`}>
            {loading ? (
              Array.from({ length: ITEMS_PER_PAGE }, (_, i) => (
                <div key={i} className="ShopMain__card ShopMain__skeletonCard" aria-hidden="true">
                  <div className="ShopMain__media ShopMain__skeletonShimmer" />
                  <div className="ShopMain__info">
                    <div className="ShopMain__skeletonLine ShopMain__skeletonLine--cat ShopMain__skeletonShimmer" />
                    <div className="ShopMain__skeletonLine ShopMain__skeletonLine--title ShopMain__skeletonShimmer" />
                    <div className="ShopMain__skeletonLine ShopMain__skeletonLine--author ShopMain__skeletonShimmer" />
                    <div className="ShopMain__skeletonLine ShopMain__skeletonLine--btn ShopMain__skeletonShimmer" />
                  </div>
                </div>
              ))
            ) : currentProducts.length === 0 ? (
              <div className="ShopMain__empty">
                <FaBookOpen className="ShopMain__emptyIcon" />
                <h3 className="ShopMain__emptyTitle">No books found</h3>
                <p className="ShopMain__emptyText">Try changing or clearing your filters to see more books.</p>
                <button type="button" className="ShopMain__emptyBtn" onClick={resetFilters}>Reset all filters</button>
              </div>
            ) : (
              currentProducts.map((product) => {
                const liked = wishlist.includes(product.id);
                const inCart = cart[product.id] || 0;
                const bookSlug = slugify(product.title) || product.id;
                const linkProps = {
                  to: `/shop/${bookSlug}`,
                  state: { product, bookId: product.id, slug: bookSlug },
                };

                return (
                  <article key={product.id} className={`ShopMain__card ${viewMode === "list" ? "ShopMain__card--list" : ""}`}>
                    <div className="ShopMain__media">
                      <div className="ShopMain__badges">
                        {product.isTopSelling ? (
                          <span className="ShopMain__badge ShopMain__badge--top">Top Selling</span>
                        ) : product.isBestSeller ? (
                          <span className="ShopMain__badge ShopMain__badge--best">Best Seller</span>
                        ) : null}
                        {product.discount > 0 && <span className="ShopMain__badge ShopMain__badge--sale">-{product.discount}%</span>}
                        {!product.inStock && <span className="ShopMain__badge ShopMain__badge--out">Sold out</span>}
                      </div>

                      <button
                        type="button"
                        className={`ShopMain__heart ${liked ? "ShopMain__heart--liked" : ""}`}
                        onClick={() => handleWishlist(product)}
                        aria-label={liked ? "Remove from wishlist" : "Add to wishlist"}
                        aria-pressed={liked}
                      >
                        {liked ? <FaHeart /> : <FaRegHeart />}
                      </button>

                      <Link {...linkProps} className="ShopMain__coverLink" aria-label={`View ${product.title}`}>
                        <div className="ShopMain__cover">
                          <img src={product.image} alt={product.title} className="ShopMain__coverImg" loading="lazy" onError={handleImageError} />
                        </div>
                      </Link>
                    </div>

                    <div className="ShopMain__info">
                      <span className="ShopMain__category">{product.category}</span>
                      <h3 className="ShopMain__title">
                        <Link {...linkProps} className="ShopMain__titleLink">{product.title}</Link>
                      </h3>
                      <p className="ShopMain__author">by {product.author}</p>

                      {(product.pages || product.language || product.publisher) && (
                        <div className="ShopMain__specChips">
                          {product.pages && <span className="ShopMain__specChip">{product.pages} pages</span>}
                          {product.language && <span className="ShopMain__specChip">{product.language}</span>}
                          {product.publisher && <span className="ShopMain__specChip">{product.publisher}</span>}
                        </div>
                      )}

                      {product.cleanDescription && <p className="ShopMain__excerpt">{product.cleanDescription}</p>}

                      <div className="ShopMain__priceRow">
                        <span className="ShopMain__price">{formatPrice(product.price)}</span>
                        {product.oldPrice && <span className="ShopMain__oldPrice">{formatPrice(product.oldPrice)}</span>}
                      </div>

                      {!product.inStock ? (
                        <button type="button" className="ShopMain__addBtn" disabled>Out of stock</button>
                      ) : inCart > 0 ? (
                        <div className="ShopMain__qtyCounter" role="group" aria-label={`Quantity of ${product.title}`}>
                          <button type="button" className="ShopMain__qtyBtn" onClick={() => decrementCart(product.id, 1)} aria-label="Decrease quantity">
                            <FaMinus />
                          </button>
                          <span className="ShopMain__qtyNumber" aria-live="polite">{inCart}</span>
                          <button
                            type="button"
                            className="ShopMain__qtyBtn"
                            onClick={() => addToCart(product.id, 1)}
                            disabled={inCart >= (product.stock ?? 10)}
                            aria-label="Increase quantity"
                          >
                            <FaPlus />
                          </button>
                        </div>
                      ) : (
                        <button type="button" className="ShopMain__addBtn" onClick={() => handleAddToCart(product)}>
                          <FaShoppingBasket />
                          Add to cart
                        </button>
                      )}
                    </div>
                  </article>
                );
              })
            )}
          </div>

          {totalPages > 1 && (
            <nav className="ShopMain__pagination" aria-label="Pagination">
              <button type="button" className="ShopMain__pageBtn" onClick={() => goToPage(currentPage - 1)} disabled={currentPage === 1} aria-label="Previous page">
                <FaChevronLeft />
              </button>
              {pageNumbers.map((page, index) =>
                page === "gap" ? (
                  <span key={`gap-${index}`} className="ShopMain__pageGap">…</span>
                ) : (
                  <button
                    type="button"
                    key={page}
                    className={`ShopMain__pageBtn ${currentPage === page ? "ShopMain__pageBtn--active" : ""}`}
                    aria-current={currentPage === page ? "page" : undefined}
                    onClick={() => goToPage(page)}
                  >
                    {page}
                  </button>
                )
              )}
              <button type="button" className="ShopMain__pageBtn" onClick={() => goToPage(currentPage + 1)} disabled={currentPage === totalPages} aria-label="Next page">
                <FaChevronRight />
              </button>
            </nav>
          )}
        </main>
      </div>

      <button
        type="button"
        className={`ShopMain__scrollTop ${showScrollTop ? "ShopMain__scrollTop--visible" : ""}`}
        onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
        aria-label="Scroll to top"
      >
        <FaArrowUp />
      </button>

      {toast && (
        <div className={`ShopMain__toast ShopMain__toast--${toast.type}`} role="status">
          {toast.type === "love" ? <FaHeart /> : <FaCheck />}
          <span>{toast.message}</span>
        </div>
      )}
    </section>
  );
};

export default ShopMain;