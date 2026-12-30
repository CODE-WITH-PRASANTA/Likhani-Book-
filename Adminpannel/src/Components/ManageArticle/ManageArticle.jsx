import React, { useState, useMemo, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  LuFileText,
  LuPlus,
  LuBookOpen,
  LuEye,
  LuCalendarCheck,
  LuFilePen,
  LuTrash2,
  LuStar,
  LuSearch,
  LuFilter,
  LuUser,
  LuCalendar,
  LuSquarePen,
  LuX,
  LuCheck,
  LuChevronsLeft,
  LuChevronLeft,
  LuChevronRight,
  LuChevronsRight,
  LuSparkles,
  LuTag,
  LuTriangleAlert,
} from "react-icons/lu";
import "./ManageArticle.css";

const INITIAL_ARTICLES = [
  {
    id: "1",
    title: "The Power of Books in Our Life",
    excerpt: "Books are not just pages, they are windows to new worlds and ideas.",
    category: "Literature",
    author: "Lekhani Team",
    date: "Dec 28, 2024",
    status: "Published",
    views: 1200,
    featured: true,
    keywords: ["books", "reading", "literature"],
    image:
      "https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&w=300&q=80",
    content:
      "<p>Books expand vocabulary, build empathy, and allow readers to experience centuries of human thought in a single sitting.</p>",
  },
  {
    id: "2",
    title: "The Spiritual Essence of Puri",
    excerpt: "Puri is not just a place, it is a feeling rooted in devotion and heritage.",
    category: "Inspiration",
    author: "Lekhani Team",
    date: "Dec 18, 2024",
    status: "Published",
    views: 850,
    featured: true,
    keywords: ["puri", "odisha", "heritage"],
    image:
      "https://images.unsplash.com/photo-1582510003544-4d00b7f74220?auto=format&fit=crop&w=300&q=80",
    content:
      "<p>From temple architecture to coastal traditions, Puri remains one of Odisha's most enduring cultural landmarks.</p>",
  },
  {
    id: "3",
    title: "Why Reading is Life-Changing",
    excerpt: "Reading can transform your mind, sharpen focus, and unlock clarity.",
    category: "Others",
    author: "Lekhani Team",
    date: "Dec 15, 2024",
    status: "Published",
    views: 720,
    featured: false,
    keywords: ["habits", "mindset", "growth"],
    image:
      "https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?auto=format&fit=crop&w=300&q=80",
    content:
      "<p>Consistent daily reading compounds over time, improving analytical judgment and creative writing.</p>",
  },
  {
    id: "4",
    title: "How to Develop a Reading Habit",
    excerpt: "A good reading habit brings success when paired with realistic routines.",
    category: "Literature",
    author: "Lekhani Team",
    date: "Dec 12, 2024",
    status: "Draft",
    views: 610,
    featured: false,
    keywords: ["routine", "books", "focus"],
    image:
      "https://images.unsplash.com/photo-1524995997946-a1c2e315a42f?auto=format&fit=crop&w=300&q=80",
    content:
      "<p>Start with ten pages before sleep and keep a physical or digital book within reach during commutes.</p>",
  },
  {
    id: "5",
    title: "Books: A Friend for Life",
    excerpt: "Books are always there for you through every season of learning.",
    category: "Inspiration",
    author: "Lekhani Team",
    date: "Dec 10, 2024",
    status: "Published",
    views: 590,
    featured: true,
    keywords: ["library", "companions", "notes"],
    image:
      "https://images.unsplash.com/photo-1507842217343-583bb7270b66?auto=format&fit=crop&w=300&q=80",
    content:
      "<p>A personal shelf records every stage of your curiosity—from early exam guides to essays you return to for years.</p>",
  },
  {
    id: "6",
    title: "Archiving Regional Essays Digitally",
    excerpt: "Preserving local literary magazines in searchable, durable formats.",
    category: "Others",
    author: "Lekhani Team",
    date: "Dec 06, 2024",
    status: "Trash",
    views: 190,
    featured: false,
    keywords: ["archive", "digital", "essays"],
    image:
      "https://images.unsplash.com/photo-1481627834876-b7833e8f5570?auto=format&fit=crop&w=300&q=80",
    content:
      "<p>Digitization keeps rare periodicals accessible while preserving metadata and editorial context.</p>",
  },
];

const formatViews = (num = 0) => {
  if (num >= 1000) {
    return `${(num / 1000).toFixed(1).replace(/\.0$/, "")}K`;
  }
  return String(num);
};

const ManageArticle = ({ articlesProp, onCreateClick }) => {
  const navigate = useNavigate();

  const [articles, setArticles] = useState(
    Array.isArray(articlesProp) && articlesProp.length
      ? articlesProp
      : INITIAL_ARTICLES
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [showFilters, setShowFilters] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 5;

  const [popup, setPopup] = useState(null);
  const [editForm, setEditForm] = useState({
    title: "",
    category: "Literature",
    author: "",
    status: "Published",
    excerpt: "",
    featured: false,
    keywordsText: "",
  });
  const [toast, setToast] = useState("");

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(""), 2800);
    return () => clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    if (!popup) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (e) => {
      if (e.key === "Escape") setPopup(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [popup]);

  const categories = useMemo(() => {
    const set = new Set(articles.map((a) => a.category).filter(Boolean));
    return ["All", ...Array.from(set)];
  }, [articles]);

  const stats = useMemo(() => {
    const totalArticles = articles.length;
    const totalViews = articles.reduce((sum, a) => sum + (a.views || 0), 0);
    const published = articles.filter((a) => a.status === "Published").length;
    const draft = articles.filter((a) => a.status === "Draft").length;
    const trash = articles.filter((a) => a.status === "Trash").length;
    const featured = articles.filter((a) => a.featured).length;

    return {
      totalArticles,
      totalViews,
      published,
      draft,
      trash,
      featured,
    };
  }, [articles]);

  const filteredArticles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return articles.filter((article) => {
      const matchesStatus =
        statusFilter === "All" || article.status === statusFilter;
      const matchesCategory =
        categoryFilter === "All" || article.category === categoryFilter;
      const matchesQuery =
        !q ||
        article.title.toLowerCase().includes(q) ||
        article.excerpt.toLowerCase().includes(q) ||
        article.author.toLowerCase().includes(q) ||
        article.category.toLowerCase().includes(q);
      return matchesStatus && matchesCategory && matchesQuery;
    });
  }, [articles, searchQuery, statusFilter, categoryFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredArticles.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * pageSize;
  const paginatedArticles = filteredArticles.slice(
    startIndex,
    startIndex + pageSize
  );

  const openEditPopup = (article) => {
    setEditForm({
      title: article.title,
      category: article.category,
      author: article.author,
      status: article.status,
      excerpt: article.excerpt,
      featured: Boolean(article.featured),
      keywordsText: (article.keywords || []).join(", "),
    });
    setPopup({ type: "edit", article });
  };

  const handleSaveEdit = (e) => {
    e.preventDefault();
    if (!popup?.article) return;

    const updatedKeywords = editForm.keywordsText
      .split(",")
      .map((k) => k.trim())
      .filter(Boolean);

    setArticles((prev) =>
      prev.map((item) =>
        item.id === popup.article.id
          ? {
              ...item,
              title: editForm.title.trim() || item.title,
              category: editForm.category,
              author: editForm.author.trim() || item.author,
              status: editForm.status,
              excerpt: editForm.excerpt.trim(),
              featured: editForm.featured,
              keywords: updatedKeywords,
            }
          : item
      )
    );
    setPopup(null);
    setToast("Article updated successfully.");
  };

  const handleConfirmDelete = () => {
    if (!popup?.article) return;
    const targetId = popup.article.id;
    setArticles((prev) => prev.filter((item) => item.id !== targetId));
    setPopup(null);
    setToast("Article removed.");
  };

  const handleQuickStatusToggle = (articleId, nextStatus) => {
    setArticles((prev) =>
      prev.map((item) =>
        item.id === articleId ? { ...item, status: nextStatus } : item
      )
    );
    setPopup((prev) =>
      prev && prev.article?.id === articleId
        ? { ...prev, article: { ...prev.article, status: nextStatus } }
        : prev
    );
    setToast(`Status set to ${nextStatus}.`);
  };

  const handleAddNew = () => {
    if (onCreateClick) {
      onCreateClick();
      return;
    }
    navigate("/articles/create");
  };

  const statCards = [
    {
      key: "total",
      label: "Total Articles",
      value: stats.totalArticles,
      icon: LuBookOpen,
      tone: "blue",
    },
    {
      key: "views",
      label: "Total Views",
      value: formatViews(stats.totalViews),
      icon: LuEye,
      tone: "emerald",
    },
    {
      key: "published",
      label: "Published",
      value: stats.published,
      icon: LuCalendarCheck,
      tone: "purple",
    },
    {
      key: "draft",
      label: "Draft",
      value: stats.draft,
      icon: LuFilePen,
      tone: "amber",
    },
    {
      key: "trash",
      label: "Trash",
      value: stats.trash,
      icon: LuTrash2,
      tone: "teal",
    },
    {
      key: "featured",
      label: "Featured",
      value: stats.featured,
      icon: LuStar,
      tone: "indigo",
    },
  ];

  return (
    <section
      className="ManageArticle__page"
      aria-label="Articles Management"
    >
      {toast && (
        <div className="ManageArticle__toast" role="status">
          <LuCheck />
          <span>{toast}</span>
        </div>
      )}

      {/* HERO BANNER */}
      <header className="ManageArticle__hero">
        <div className="ManageArticle__heroLeft">
          <span className="ManageArticle__heroIcon">
            <LuFileText />
          </span>
          <div className="ManageArticle__heroCopy">
            <h1 className="ManageArticle__heroTitle">Articles Management</h1>
            <p className="ManageArticle__heroSubtitle">
              Manage your articles, blogs and literary content
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleAddNew}
          className="ManageArticle__addBtn"
        >
          <LuPlus />
          <span>Add New Article</span>
        </button>
      </header>

      {/* STATS STRIP */}
      <div className="ManageArticle__statsGrid">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.key}
              className={`ManageArticle__statCard ManageArticle__statCard--${card.tone}`}
            >
              <span className="ManageArticle__statIcon">
                <Icon />
              </span>
              <div className="ManageArticle__statMeta">
                <span className="ManageArticle__statLabel">{card.label}</span>
                <strong className="ManageArticle__statValue">{card.value}</strong>
              </div>
            </div>
          );
        })}
      </div>

      {/* MAIN TABLE CARD */}
      <div className="ManageArticle__panel">
        <div className="ManageArticle__toolbar">
          <div className="ManageArticle__toolbarLeft">
            <span className="ManageArticle__panelBadge">
              <LuFileText />
            </span>
            <h2 className="ManageArticle__panelTitle">All Articles</h2>
          </div>

          <div className="ManageArticle__toolbarRight">
            <div className="ManageArticle__searchBox">
              <LuSearch className="ManageArticle__searchIcon" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Search articles..."
                className="ManageArticle__searchInput"
                aria-label="Search articles"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="ManageArticle__statusSelect"
              aria-label="Filter by status"
            >
              <option value="All">All Status</option>
              <option value="Published">Published</option>
              <option value="Draft">Draft</option>
              <option value="Trash">Trash</option>
            </select>

            <button
              type="button"
              onClick={() => setShowFilters((prev) => !prev)}
              className={`ManageArticle__filterBtn ${
                showFilters ? "ManageArticle__filterBtn--active" : ""
              }`}
            >
              <LuFilter />
              <span>Filter</span>
            </button>
          </div>
        </div>

        {showFilters && (
          <div className="ManageArticle__extraFilters">
            <div className="ManageArticle__filterGroup">
              <span className="ManageArticle__filterLabel">Category:</span>
              <div className="ManageArticle__chips">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      setCategoryFilter(cat);
                      setCurrentPage(1);
                    }}
                    className={`ManageArticle__chip ${
                      categoryFilter === cat
                        ? "ManageArticle__chip--active"
                        : ""
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        <div className="ManageArticle__tableWrap">
          <table className="ManageArticle__table">
            <thead>
              <tr>
                <th className="ManageArticle__th ManageArticle__th--center">#</th>
                <th className="ManageArticle__th">Article Image</th>
                <th className="ManageArticle__th">Title</th>
                <th className="ManageArticle__th">Category</th>
                <th className="ManageArticle__th">Author</th>
                <th className="ManageArticle__th">Date</th>
                <th className="ManageArticle__th">Status</th>
                <th className="ManageArticle__th">Views</th>
                <th className="ManageArticle__th ManageArticle__th--right">
                  Actions
                </th>
              </tr>
            </thead>

            <tbody>
              {paginatedArticles.length === 0 ? (
                <tr>
                  <td colSpan={9} className="ManageArticle__emptyCell">
                    No articles match your current search or filter.
                  </td>
                </tr>
              ) : (
                paginatedArticles.map((article, idx) => {
                  const rowNum = startIndex + idx + 1;
                  const statusTone = article.status.toLowerCase();
                  const catTone = article.category.toLowerCase();

                  return (
                    <tr key={article.id} className="ManageArticle__row">
                      <td
                        data-label="#"
                        className="ManageArticle__td ManageArticle__td--center ManageArticle__index"
                      >
                        {rowNum}
                      </td>

                      <td data-label="Image" className="ManageArticle__td">
                        <img
                          src={article.image}
                          alt={article.title}
                          className="ManageArticle__thumb"
                        />
                      </td>

                      <td
                        data-label="Title"
                        className="ManageArticle__td ManageArticle__titleCell"
                      >
                        <div className="ManageArticle__titleMain">
                          {article.title}
                        </div>
                        <div className="ManageArticle__titleSub">
                          {article.excerpt}
                        </div>
                      </td>

                      <td data-label="Category" className="ManageArticle__td">
                        <span
                          className={`ManageArticle__catPill ManageArticle__catPill--${catTone}`}
                        >
                          <LuTag />
                          <span>{article.category}</span>
                        </span>
                      </td>

                      <td data-label="Author" className="ManageArticle__td">
                        <span className="ManageArticle__metaInline">
                          <LuUser />
                          <span>{article.author}</span>
                        </span>
                      </td>

                      <td data-label="Date" className="ManageArticle__td">
                        <span className="ManageArticle__metaInline">
                          <LuCalendar />
                          <span>{article.date}</span>
                        </span>
                      </td>

                      <td data-label="Status" className="ManageArticle__td">
                        <span
                          className={`ManageArticle__statusPill ManageArticle__statusPill--${statusTone}`}
                        >
                          <span className="ManageArticle__statusDot" />
                          <span>{article.status}</span>
                        </span>
                      </td>

                      <td data-label="Views" className="ManageArticle__td">
                        <span className="ManageArticle__metaInline">
                          <LuEye />
                          <span>{formatViews(article.views)}</span>
                        </span>
                      </td>

                      <td
                        data-label="Actions"
                        className="ManageArticle__td ManageArticle__td--right"
                      >
                        <div className="ManageArticle__actions">
                          <button
                            type="button"
                            onClick={() => openEditPopup(article)}
                            className="ManageArticle__actionBtn ManageArticle__actionBtn--edit"
                            title="Edit article"
                            aria-label={`Edit ${article.title}`}
                          >
                            <LuSquarePen />
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              setPopup({ type: "preview", article })
                            }
                            className="ManageArticle__actionBtn ManageArticle__actionBtn--view"
                            title="Preview & actions popup"
                            aria-label={`Preview ${article.title}`}
                          >
                            <LuEye />
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              setPopup({ type: "delete", article })
                            }
                            className="ManageArticle__actionBtn ManageArticle__actionBtn--delete"
                            title="Delete article"
                            aria-label={`Delete ${article.title}`}
                          >
                            <LuTrash2 />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* PAGINATION */}
        <footer className="ManageArticle__pagination">
          <p className="ManageArticle__pageInfo">
            Showing{" "}
            <strong>
              {filteredArticles.length === 0 ? 0 : startIndex + 1}
            </strong>{" "}
            to{" "}
            <strong>
              {Math.min(startIndex + pageSize, filteredArticles.length)}
            </strong>{" "}
            of <strong>{filteredArticles.length}</strong> articles
          </p>

          <div className="ManageArticle__pageControls">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setCurrentPage(1)}
              className="ManageArticle__pageBtn"
              aria-label="First page"
            >
              <LuChevronsLeft />
            </button>
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="ManageArticle__pageBtn"
              aria-label="Previous page"
            >
              <LuChevronLeft />
            </button>

            {Array.from({ length: totalPages }, (_, i) => i + 1).map(
              (page) => (
                <button
                  key={page}
                  type="button"
                  onClick={() => setCurrentPage(page)}
                  className={`ManageArticle__pageBtn ${
                    safePage === page ? "ManageArticle__pageBtn--active" : ""
                  }`}
                >
                  {page}
                </button>
              )
            )}

            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() =>
                setCurrentPage((p) => Math.min(totalPages, p + 1))
              }
              className="ManageArticle__pageBtn"
              aria-label="Next page"
            >
              <LuChevronRight />
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setCurrentPage(totalPages)}
              className="ManageArticle__pageBtn"
              aria-label="Last page"
            >
              <LuChevronsRight />
            </button>
          </div>
        </footer>
      </div>

      {/* PREMIUM ACTION POPUP MODAL */}
      {popup && (
        <div
          className="ManageArticle__modalBackdrop"
          onClick={() => setPopup(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="ManageArticle__modal"
            onClick={(e) => e.stopPropagation()}
          >
            {popup.type === "preview" && (
              <>
                <div className="ManageArticle__modalHeader">
                  <div className="ManageArticle__modalTitleGroup">
                    <span className="ManageArticle__modalBadge">
                      <LuSparkles />
                    </span>
                    <div>
                      <h3 className="ManageArticle__modalTitle">
                        Article Preview & Actions
                      </h3>
                      <p className="ManageArticle__modalSub">
                        {popup.article.author} • {popup.article.date}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPopup(null)}
                    className="ManageArticle__modalClose"
                    aria-label="Close modal"
                  >
                    <LuX />
                  </button>
                </div>

                <div className="ManageArticle__modalBody">
                  <img
                    src={popup.article.image}
                    alt={popup.article.title}
                    className="ManageArticle__modalImg"
                  />
                  <div className="ManageArticle__modalMetaRow">
                    <span className="ManageArticle__catPill">
                      {popup.article.category}
                    </span>
                    <span
                      className={`ManageArticle__statusPill ManageArticle__statusPill--${popup.article.status.toLowerCase()}`}
                    >
                      <span className="ManageArticle__statusDot" />
                      <span>{popup.article.status}</span>
                    </span>
                    <span className="ManageArticle__metaInline">
                      <LuEye />
                      <span>{popup.article.views} views</span>
                    </span>
                  </div>
                  <h4 className="ManageArticle__modalArticleTitle">
                    {popup.article.title}
                  </h4>
                  <p className="ManageArticle__modalExcerpt">
                    {popup.article.excerpt}
                  </p>
                  <div
                    className="ManageArticle__modalContent"
                    dangerouslySetInnerHTML={{
                      __html: popup.article.content || "",
                    }}
                  />
                </div>

                <div className="ManageArticle__modalFooter">
                  <div className="ManageArticle__quickStatus">
                    {["Published", "Draft", "Trash"].map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() =>
                          handleQuickStatusToggle(popup.article.id, st)
                        }
                        className={`ManageArticle__quickBtn ${
                          popup.article.status === st
                            ? "ManageArticle__quickBtn--active"
                            : ""
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                  <div className="ManageArticle__modalActions">
                    <button
                      type="button"
                      onClick={() => openEditPopup(popup.article)}
                      className="ManageArticle__btn ManageArticle__btn--primary"
                    >
                      <LuSquarePen />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setPopup({ type: "delete", article: popup.article })
                      }
                      className="ManageArticle__btn ManageArticle__btn--danger"
                    >
                      <LuTrash2 />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              </>
            )}

            {popup.type === "edit" && (
              <form onSubmit={handleSaveEdit}>
                <div className="ManageArticle__modalHeader">
                  <div className="ManageArticle__modalTitleGroup">
                    <span className="ManageArticle__modalBadge">
                      <LuSquarePen />
                    </span>
                    <div>
                      <h3 className="ManageArticle__modalTitle">Edit Article</h3>
                      <p className="ManageArticle__modalSub">
                        Update metadata, status, or featured visibility
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPopup(null)}
                    className="ManageArticle__modalClose"
                    aria-label="Close modal"
                  >
                    <LuX />
                  </button>
                </div>

                <div className="ManageArticle__modalBody ManageArticle__formGrid">
                  <label className="ManageArticle__field">
                    <span>Title</span>
                    <input
                      type="text"
                      value={editForm.title}
                      onChange={(e) =>
                        setEditForm((p) => ({ ...p, title: e.target.value }))
                      }
                      required
                    />
                  </label>

                  <div className="ManageArticle__formRow2">
                    <label className="ManageArticle__field">
                      <span>Category</span>
                      <select
                        value={editForm.category}
                        onChange={(e) =>
                          setEditForm((p) => ({
                            ...p,
                            category: e.target.value,
                          }))
                        }
                      >
                        <option value="Literature">Literature</option>
                        <option value="Inspiration">Inspiration</option>
                        <option value="Others">Others</option>
                      </select>
                    </label>

                    <label className="ManageArticle__field">
                      <span>Status</span>
                      <select
                        value={editForm.status}
                        onChange={(e) =>
                          setEditForm((p) => ({ ...p, status: e.target.value }))
                        }
                      >
                        <option value="Published">Published</option>
                        <option value="Draft">Draft</option>
                        <option value="Trash">Trash</option>
                      </select>
                    </label>
                  </div>

                  <label className="ManageArticle__field">
                    <span>Author</span>
                    <input
                      type="text"
                      value={editForm.author}
                      onChange={(e) =>
                        setEditForm((p) => ({ ...p, author: e.target.value }))
                      }
                    />
                  </label>

                  <label className="ManageArticle__field">
                    <span>Short Description</span>
                    <textarea
                      rows={3}
                      value={editForm.excerpt}
                      onChange={(e) =>
                        setEditForm((p) => ({ ...p, excerpt: e.target.value }))
                      }
                    />
                  </label>

                  <label className="ManageArticle__field">
                    <span>Meta Keywords (comma separated)</span>
                    <input
                      type="text"
                      value={editForm.keywordsText}
                      onChange={(e) =>
                        setEditForm((p) => ({
                          ...p,
                          keywordsText: e.target.value,
                        }))
                      }
                    />
                  </label>

                  <label className="ManageArticle__checkboxRow">
                    <input
                      type="checkbox"
                      checked={editForm.featured}
                      onChange={(e) =>
                        setEditForm((p) => ({
                          ...p,
                          featured: e.target.checked,
                        }))
                      }
                    />
                    <span>Feature this article on homepage</span>
                  </label>
                </div>

                <div className="ManageArticle__modalFooter">
                  <div />
                  <div className="ManageArticle__modalActions">
                    <button
                      type="button"
                      onClick={() => setPopup(null)}
                      className="ManageArticle__btn ManageArticle__btn--ghost"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="ManageArticle__btn ManageArticle__btn--primary"
                    >
                      <LuCheck />
                      <span>Save Changes</span>
                    </button>
                  </div>
                </div>
              </form>
            )}

            {popup.type === "delete" && (
              <>
                <div className="ManageArticle__modalHeader ManageArticle__modalHeader--danger">
                  <div className="ManageArticle__modalTitleGroup">
                    <span className="ManageArticle__modalBadge ManageArticle__modalBadge--danger">
                      <LuTriangleAlert />
                    </span>
                    <div>
                      <h3 className="ManageArticle__modalTitle">Delete Article</h3>
                      <p className="ManageArticle__modalSub">
                        This action cannot be undone
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPopup(null)}
                    className="ManageArticle__modalClose"
                    aria-label="Close modal"
                  >
                    <LuX />
                  </button>
                </div>

                <div className="ManageArticle__modalBody">
                  <p className="ManageArticle__deleteText">
                    Are you sure you want to delete{" "}
                    <strong>"{popup.article.title}"</strong>?
                  </p>
                </div>

                <div className="ManageArticle__modalFooter">
                  <div />
                  <div className="ManageArticle__modalActions">
                    <button
                      type="button"
                      onClick={() => setPopup(null)}
                      className="ManageArticle__btn ManageArticle__btn--ghost"
                    >
                      Keep Article
                    </button>
                    <button
                      type="button"
                      onClick={handleConfirmDelete}
                      className="ManageArticle__btn ManageArticle__btn--danger"
                    >
                      <LuTrash2 />
                      <span>Confirm Delete</span>
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </section>
  );
};

export default ManageArticle;