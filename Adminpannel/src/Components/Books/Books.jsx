import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Editor } from "@tinymce/tinymce-react";
import {
  Search,
  Plus,
  Download,
  Eye,
  Edit3,
  Trash2,
  X,
  BookOpen,
  CheckCircle2,
  Clock3,
  AlertCircle,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Upload,
  Image as ImageIcon,
  AlertTriangle,
  Check,
} from "lucide-react";

import API, { resolveMediaUrl } from "../../api/axios";
import "./Books.css";

const FALLBACK_BOOK_IMAGE =
  "https://images.unsplash.com/photo-1543002588-bfa74002ed7e?auto=format&fit=crop&w=300&q=85";

const getImageUrl = (imagePath) =>
  resolveMediaUrl(imagePath, FALLBACK_BOOK_IMAGE);

const slugifyClass = (value, fallback) =>
  (value || fallback)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/* ================= PREMIUM CUSTOM DROPDOWN ================= */
const PremiumDropdown = ({
  value,
  options,
  onChange,
  placeholder = "Select option",
  ariaLabel,
  className = "",
  align = "left",
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  const normalizedOptions = useMemo(
    () =>
      options.map((opt) =>
        typeof opt === "string" ? { label: opt, value: opt } : opt
      ),
    [options]
  );

  const selectedOption = normalizedOptions.find((opt) => opt.value === value);

  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("touchstart", handleClickOutside);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("touchstart", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isOpen]);

  return (
    <div
      ref={dropdownRef}
      className={`Books__dropdown ${isOpen ? "Books__dropdown--open" : ""} ${
        align === "right" ? "Books__dropdown--alignRight" : ""
      } ${className}`}
    >
      <button
        type="button"
        className="Books__dropdownTrigger"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-label={ariaLabel || placeholder}
      >
        <span
          className={`Books__dropdownValue ${
            !selectedOption ? "Books__dropdownValue--placeholder" : ""
          }`}
        >
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown
          size={15}
          className="Books__dropdownChevron"
          aria-hidden="true"
        />
      </button>

      {isOpen && (
        <ul className="Books__dropdownMenu" role="listbox" aria-label={ariaLabel}>
          {normalizedOptions.map((option) => {
            const isSelected = option.value === value;
            return (
              <li
                key={option.value}
                role="option"
                aria-selected={isSelected}
                className={`Books__dropdownOption ${
                  isSelected ? "Books__dropdownOption--selected" : ""
                }`}
                onClick={() => {
                  onChange(option.value);
                  setIsOpen(false);
                }}
              >
                <span>{option.label}</span>
                {isSelected && <Check size={14} className="Books__dropdownCheck" />}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};

const Books = () => {
  const navigate = useNavigate();

  const [books, setBooks] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All Categories");
  const [statusFilter, setStatusFilter] = useState("All Status");
  const [stockFilter, setStockFilter] = useState("All Stock");
  const [sortFilter, setSortFilter] = useState("Sort By: Latest");
  const [currentPage, setCurrentPage] = useState(1);

  const [pagination, setPagination] = useState({
    page: 1,
    limit: 8,
    total: 0,
    totalPages: 1,
  });

  const [serverStats, setServerStats] = useState({
    total: 0,
    published: 0,
    draft: 0,
    outOfStock: 0,
  });

  const [selectedIds, setSelectedIds] = useState([]);
  const [modalType, setModalType] = useState(null);
  const [selectedBook, setSelectedBook] = useState(null);

  const [imagePreview, setImagePreview] = useState("");
  const [imageFile, setImageFile] = useState(null);

  const [formData, setFormData] = useState({
    title: "",
    isbn: "",
    author: "",
    category: "",
    price: "",
    stock: "",
    status: "Published",
    description: "",
    publisher: "",
    pages: "",
    language: "English",
    year: "",
    image: "",
  });

  const [errors, setErrors] = useState({});
  const ITEMS_PER_PAGE = 8;

  const fetchCategories = useCallback(async () => {
    try {
      const res = await API.get("/categories");
      if (res.data?.success && Array.isArray(res.data.data)) {
        setCategories(res.data.data.map((c) => c.name));
      }
    } catch (err) {
      console.error("Failed to load dynamic categories:", err);
    }
  }, []);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  const fetchBooks = useCallback(async () => {
    try {
      setLoading(true);
      const res = await API.get("/books", {
        params: {
          search: searchTerm,
          category: categoryFilter,
          status: statusFilter,
          stock: stockFilter,
          sort: sortFilter,
          page: currentPage,
          limit: ITEMS_PER_PAGE,
        },
      });

      if (res.data?.success) {
        const fetched = (res.data.data || []).map((b) => ({
          ...b,
          id: b._id || b.id,
          image: b.image || (Array.isArray(b.images) && b.images[0]) || "",
        }));
        setBooks(fetched);
        if (res.data.pagination) {
          setPagination(res.data.pagination);
        }
        if (res.data.stats) {
          setServerStats(res.data.stats);
        }
      }
    } catch (err) {
      console.error("Failed to fetch books:", err);
    } finally {
      setLoading(false);
    }
  }, [
    searchTerm,
    categoryFilter,
    statusFilter,
    stockFilter,
    sortFilter,
    currentPage,
  ]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchBooks();
    }, 250);
    return () => clearTimeout(timer);
  }, [fetchBooks]);

  useEffect(() => {
    return () => {
      if (imagePreview && imagePreview.startsWith("blob:")) {
        URL.revokeObjectURL(imagePreview);
      }
    };
  }, [imagePreview]);

  const totalPages = pagination.totalPages || 1;
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const startIndex = (safeCurrentPage - 1) * ITEMS_PER_PAGE;
  const currentBooks = books;

  const currentBookIds = useMemo(
    () => currentBooks.map((book) => book.id),
    [currentBooks]
  );

  const isAllSelected =
    currentBookIds.length > 0 &&
    currentBookIds.every((id) => selectedIds.includes(id));

  const isSomeSelected =
    currentBookIds.some((id) => selectedIds.includes(id)) && !isAllSelected;

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (searchTerm.trim()) count += 1;
    if (categoryFilter !== "All Categories") count += 1;
    if (statusFilter !== "All Status") count += 1;
    if (stockFilter !== "All Stock") count += 1;
    return count;
  }, [searchTerm, categoryFilter, statusFilter, stockFilter]);

  const categoryOptions = useMemo(
    () => ["All Categories", ...categories],
    [categories]
  );

  const statusOptions = ["All Status", "Published", "Draft", "Out of Stock"];
  const stockOptions = ["All Stock", "In Stock", "Low Stock", "Out of Stock"];
  const sortOptions = [
    "Sort By: Latest",
    "Sort By: A-Z",
    "Sort By: Price Low",
    "Sort By: Price High",
    "Sort By: Stock",
  ];

  const handleSelectAll = () => {
    if (isAllSelected) {
      setSelectedIds((previous) =>
        previous.filter((id) => !currentBookIds.includes(id))
      );
    } else {
      setSelectedIds((previous) => [
        ...new Set([...previous, ...currentBookIds]),
      ]);
    }
  };

  const handleSelectOne = (id) => {
    setSelectedIds((previous) =>
      previous.includes(id)
        ? previous.filter((selectedId) => selectedId !== id)
        : [...previous, id]
    );
  };

  const clearSelection = () => setSelectedIds([]);

  const totalBooks = serverStats.total || 0;
  const publishedBooks = serverStats.published || 0;
  const draftBooks = serverStats.draft || 0;
  const outOfStockBooks = serverStats.outOfStock || 0;

  const handleInputChange = (event) => {
    const { name, value } = event.target;
    setFormData((previous) => ({ ...previous, [name]: value }));
    setErrors((previous) => ({ ...previous, [name]: "" }));
  };

  const handleImageChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setErrors((previous) => ({
        ...previous,
        image: "Please select a valid image.",
      }));
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setErrors((previous) => ({
        ...previous,
        image: "Image must be less than 5MB.",
      }));
      return;
    }

    if (imagePreview && imagePreview.startsWith("blob:")) {
      URL.revokeObjectURL(imagePreview);
    }

    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
    setErrors((previous) => ({ ...previous, image: "" }));
  };

  const resetForm = useCallback(() => {
    if (imagePreview && imagePreview.startsWith("blob:")) {
      URL.revokeObjectURL(imagePreview);
    }
    setFormData({
      title: "",
      isbn: "",
      author: "",
      category: categories.length > 0 ? categories[0] : "",
      price: "",
      stock: "",
      status: "Published",
      description: "",
      publisher: "",
      pages: "",
      language: "English",
      year: new Date().getFullYear(),
      image: "",
    });
    setImageFile(null);
    setImagePreview("");
    setErrors({});
  }, [categories, imagePreview]);

  const openAddModal = () => navigate("/book-posting");

  const openViewModal = (book) => {
    setSelectedBook(book);
    setModalType("view");
  };

  const openEditModal = (book) => {
    if (!book) return;
    const bookId = book.id || book._id;
    navigate(`/book-posting?edit=${bookId}`, {
      state: { editBook: book, bookId },
    });
  };

  const openDeleteModal = (book) => {
    setSelectedBook(book);
    setModalType("delete");
  };

  const closeModal = useCallback(() => {
    setModalType(null);
    setSelectedBook(null);
    resetForm();
  }, [resetForm]);

  useEffect(() => {
    if (!modalType) return;
    const onKeyDown = (event) => {
      if (event.key === "Escape") closeModal();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [modalType, closeModal]);

  const validateForm = () => {
    const newErrors = {};
    if (!formData.title?.trim()) newErrors.title = "Book title is required.";
    if (!formData.author?.trim()) newErrors.author = "Author is required.";
    if (!formData.category?.trim() && categories.length > 0) {
      newErrors.category = "Please select a category.";
    }
    if (
      formData.price === "" ||
      Number.isNaN(Number(formData.price)) ||
      Number(formData.price) < 0
    ) {
      newErrors.price = "Enter a valid positive price.";
    }
    if (
      formData.stock === "" ||
      Number.isNaN(Number(formData.stock)) ||
      Number(formData.stock) < 0
    ) {
      newErrors.stock = "Enter a valid stock number.";
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const buildFormPayload = () => {
    const payload = new FormData();
    payload.append("title", formData.title.trim());
    payload.append("isbn", formData.isbn.trim());
    payload.append("author", formData.author.trim());
    payload.append("category", formData.category || categories[0] || "General");
    payload.append("price", Number(formData.price));
    payload.append("stock", Number(formData.stock));
    payload.append("status", formData.status);
    payload.append("description", formData.description.trim());
    payload.append("publisher", formData.publisher.trim());
    payload.append("pages", Number(formData.pages) || 0);
    payload.append("language", formData.language.trim() || "English");
    payload.append("year", Number(formData.year) || new Date().getFullYear());

    if (imageFile) {
      payload.append("image", imageFile);
    } else if (formData.image) {
      payload.append("image", formData.image);
    }
    return payload;
  };

  const handleAddBook = async (event) => {
    event.preventDefault();
    if (!validateForm()) return;

    try {
      const res = await API.post("/books", buildFormPayload(), {
        headers: { "Content-Type": "multipart/form-data" },
      });
      if (res.data?.success) {
        closeModal();
        setCurrentPage(1);
        await fetchBooks();
      }
    } catch (err) {
      console.error("Create book error:", err);
      alert(err.response?.data?.message || "Failed to create book");
    }
  };

  const handleUpdateBook = async (event) => {
    event.preventDefault();
    if (!validateForm() || !selectedBook) return;

    try {
      const bookId = selectedBook.id || selectedBook._id;
      const res = await API.put(`/books/${bookId}`, buildFormPayload(), {
        headers: { "Content-Type": "multipart/form-data" },
      });
      if (res.data?.success) {
        closeModal();
        await fetchBooks();
      }
    } catch (err) {
      console.error("Update book error:", err);
      alert(err.response?.data?.message || "Failed to update book");
    }
  };

  const handleDeleteBook = async () => {
    if (!selectedBook) return;
    try {
      const bookId = selectedBook.id || selectedBook._id;
      const res = await API.delete(`/books/${bookId}`);
      if (res.data?.success) {
        setSelectedIds((previous) => previous.filter((id) => id !== bookId));
        closeModal();
        await fetchBooks();
      }
    } catch (err) {
      console.error("Delete book error:", err);
      alert(err.response?.data?.message || "Failed to delete book");
    }
  };

  const handleBulkDelete = async () => {
    if (!selectedIds.length) return;
    if (
      !window.confirm(`Permanently delete ${selectedIds.length} selected books?`)
    ) {
      return;
    }
    try {
      const res = await API.post("/books/bulk-delete", { ids: selectedIds });
      if (res.data?.success) {
        setSelectedIds([]);
        await fetchBooks();
      }
    } catch (err) {
      console.error("Bulk delete error:", err);
      alert(err.response?.data?.message || "Failed to delete selected books");
    }
  };

  const toggleBookStatus = async (book) => {
    try {
      const bookId = book.id || book._id;
      const res = await API.patch(`/books/${bookId}/status`);
      if (res.data?.success) {
        await fetchBooks();
      }
    } catch (err) {
      console.error("Toggle status error:", err);
    }
  };

  const handleExport = () => {
    const headers = [
      "ID",
      "Book Title",
      "ISBN",
      "Author",
      "Category",
      "Price",
      "Stock",
      "Status",
    ];
    const rows = books.map((book) => [
      book.id,
      book.title,
      book.isbn,
      book.author,
      book.category,
      book.price,
      book.stock,
      book.status,
    ]);
    const csv = [headers, ...rows]
      .map((row) =>
        row
          .map((value) => `"${String(value ?? "").replace(/"/g, '""')}"`)
          .join(",")
      )
      .join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "books.csv";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const resetFilters = () => {
    setSearchTerm("");
    setCategoryFilter("All Categories");
    setStatusFilter("All Status");
    setStockFilter("All Stock");
    setSortFilter("Sort By: Latest");
    setCurrentPage(1);
  };

  const previousPage = () => setCurrentPage((page) => Math.max(1, page - 1));
  const nextPage = () =>
    setCurrentPage((page) => Math.min(totalPages, page + 1));

  const formatPrice = (price) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(price || 0);

  return (
    <div className="Books">
      {/* HEADER */}
      <section className="Books__header">
        <div className="Books__headerLeft">
          <div className="Books__eyebrow">CATALOG INVENTORY</div>
          <h1 className="Books__title">Books</h1>
          <p className="Books__subtitle">
            Manage your books. Add, edit, or remove titles across your store.
          </p>
        </div>

        <div className="Books__headerRight">
          <nav className="Books__breadcrumb" aria-label="Breadcrumb">
            <span>Dashboard</span>
            <span aria-hidden="true">›</span>
            <strong>Books</strong>
          </nav>

          <button
            type="button"
            className="Books__addButton"
            onClick={openAddModal}
          >
            <Plus size={18} />
            Add Book
          </button>
        </div>
      </section>

      {/* STATISTICS */}
      <section className="Books__stats" aria-label="Inventory summary">
        <div className="Books__statCard Books__statCard--blue">
          <div className="Books__statIcon">
            <BookOpen size={22} />
          </div>
          <div className="Books__statInfo">
            <span>Total Books</span>
            <strong>{totalBooks}</strong>
          </div>
          <BookOpen className="Books__statWatermark" aria-hidden="true" />
        </div>

        <div className="Books__statCard Books__statCard--green">
          <div className="Books__statIcon">
            <CheckCircle2 size={22} />
          </div>
          <div className="Books__statInfo">
            <span>Published</span>
            <strong>{publishedBooks}</strong>
          </div>
          <BookOpen className="Books__statWatermark" aria-hidden="true" />
        </div>

        <div className="Books__statCard Books__statCard--orange">
          <div className="Books__statIcon">
            <Clock3 size={22} />
          </div>
          <div className="Books__statInfo">
            <span>Draft</span>
            <strong>{draftBooks}</strong>
          </div>
          <BookOpen className="Books__statWatermark" aria-hidden="true" />
        </div>

        <div className="Books__statCard Books__statCard--red">
          <div className="Books__statIcon">
            <AlertCircle size={22} />
          </div>
          <div className="Books__statInfo">
            <span>Out of Stock</span>
            <strong>{outOfStockBooks}</strong>
          </div>
          <BookOpen className="Books__statWatermark" aria-hidden="true" />
        </div>
      </section>

      {/* TOOLBAR */}
      <section className="Books__toolbar" aria-label="Book filters and actions">
        <div className="Books__filters">
          <div className="Books__search">
            <Search size={18} aria-hidden="true" />
            <input
              type="text"
              value={searchTerm}
              onChange={(event) => {
                setSearchTerm(event.target.value);
                setCurrentPage(1);
              }}
              placeholder="Search books by title, author, ISBN..."
              aria-label="Search books"
            />
            {searchTerm && (
              <button
                type="button"
                className="Books__searchClear"
                onClick={() => {
                  setSearchTerm("");
                  setCurrentPage(1);
                }}
                aria-label="Clear search"
              >
                <X size={14} />
              </button>
            )}
          </div>

          <PremiumDropdown
            value={categoryFilter}
            options={categoryOptions}
            onChange={(val) => {
              setCategoryFilter(val);
              setCurrentPage(1);
            }}
            ariaLabel="Filter by category"
            className="Books__filterDropdown"
          />

          <PremiumDropdown
            value={statusFilter}
            options={statusOptions}
            onChange={(val) => {
              setStatusFilter(val);
              setCurrentPage(1);
            }}
            ariaLabel="Filter by status"
            className="Books__filterDropdown"
            align="right"
          />

          <PremiumDropdown
            value={stockFilter}
            options={stockOptions}
            onChange={(val) => {
              setStockFilter(val);
              setCurrentPage(1);
            }}
            ariaLabel="Filter by stock"
            className="Books__filterDropdown"
          />

          <PremiumDropdown
            value={sortFilter}
            options={sortOptions}
            onChange={(val) => {
              setSortFilter(val);
              setCurrentPage(1);
            }}
            ariaLabel="Sort books"
            className="Books__filterDropdown Books__filterDropdown--sort"
            align="right"
          />
        </div>

        <div className="Books__toolbarActions">
          {selectedIds.length > 0 && (
            <div className="Books__selectedCount">
              <CheckCircle2 size={15} />
              <span>{selectedIds.length} selected</span>
              <button
                type="button"
                className="Books__bulkDeleteBtn"
                onClick={handleBulkDelete}
                title="Delete selected"
                aria-label="Delete selected books"
              >
                <Trash2 size={13} />
              </button>
              <button
                type="button"
                onClick={clearSelection}
                title="Clear selection"
                aria-label="Clear selection"
              >
                <X size={13} />
              </button>
            </div>
          )}

          {activeFilterCount > 0 && (
            <button
              type="button"
              className="Books__resetChip"
              onClick={resetFilters}
            >
              Reset ({activeFilterCount})
            </button>
          )}

          <button
            type="button"
            className="Books__exportButton"
            onClick={handleExport}
          >
            <Download size={16} />
            Export Excel
          </button>
        </div>
      </section>

      {/* TABLE */}
      <section className="Books__tableCard">
        <div className="Books__tableScroll">
          <table className="Books__table">
            <thead>
              <tr>
                <th className="Books__checkboxCell">
                  <input
                    type="checkbox"
                    checked={isAllSelected}
                    ref={(input) => {
                      if (input) input.indeterminate = isSomeSelected;
                    }}
                    onChange={handleSelectAll}
                    aria-label="Select all books"
                  />
                </th>
                <th>#</th>
                <th>Cover</th>
                <th>Book Title</th>
                <th>Author</th>
                <th>Category</th>
                <th>Price</th>
                <th>Stock</th>
                <th>Status</th>
                <th className="Books__actionsHeader">Actions</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                Array.from({ length: 5 }).map((_, idx) => (
                  <tr key={`skel-${idx}`} className="Books__skeletonRow">
                    <td colSpan="10">
                      <div className="Books__skeletonBar" />
                    </td>
                  </tr>
                ))
              ) : currentBooks.length > 0 ? (
                currentBooks.map((book, index) => (
                  <tr
                    key={book.id}
                    className={
                      selectedIds.includes(book.id) ? "Books__rowSelected" : ""
                    }
                  >
                    <td>
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(book.id)}
                        onChange={() => handleSelectOne(book.id)}
                        aria-label={`Select ${book.title}`}
                      />
                    </td>

                    <td>
                      <span className="Books__number">
                        {startIndex + index + 1}
                      </span>
                    </td>

                    <td>
                      <div className="Books__bookImage">
                        <img
                          src={getImageUrl(book.image)}
                          alt={book.title}
                          loading="lazy"
                          onError={(e) => {
                            e.currentTarget.src = FALLBACK_BOOK_IMAGE;
                          }}
                        />
                      </div>
                    </td>

                    <td>
                      <div className="Books__bookTitle">
                        <strong>{book.title}</strong>
                        <span>ISBN: {book.isbn || "N/A"}</span>
                      </div>
                    </td>

                    <td>
                      <span className="Books__author">{book.author}</span>
                    </td>

                    <td>
                      <span
                        className={`Books__category Books__category--${slugifyClass(
                          book.category,
                          "general"
                        )}`}
                      >
                        {book.category}
                      </span>
                    </td>

                    <td>
                      <strong className="Books__price">
                        {formatPrice(book.price)}
                      </strong>
                    </td>

                    <td>
                      <span
                        className={`Books__stock ${
                          book.stock === 0
                            ? "Books__stock--out"
                            : book.stock <= 10
                            ? "Books__stock--low"
                            : "Books__stock--good"
                        }`}
                      >
                        {book.stock}
                      </span>
                    </td>

                    <td>
                      <div className="Books__statusWrapper">
                        <span
                          className={`Books__status Books__status--${slugifyClass(
                            book.status,
                            "published"
                          )}`}
                        >
                          {book.status}
                        </span>

                        <button
                          type="button"
                          className={`Books__toggle ${
                            book.status === "Published"
                              ? "Books__toggle--active"
                              : "Books__toggle--inactive"
                          }`}
                          onClick={() => toggleBookStatus(book)}
                          title="Click to toggle status"
                          aria-label={`Toggle status for ${book.title}`}
                        >
                          <span />
                        </button>
                      </div>
                    </td>

                    <td>
                      <div className="Books__actions">
                        <button
                          type="button"
                          className="Books__action Books__action--view"
                          onClick={() => openViewModal(book)}
                          title="View Book"
                          aria-label={`View ${book.title}`}
                        >
                          <Eye size={16} />
                        </button>

                        <button
                          type="button"
                          className="Books__action Books__action--edit"
                          onClick={() => openEditModal(book)}
                          title="Edit Book"
                          aria-label={`Edit ${book.title}`}
                        >
                          <Edit3 size={16} />
                        </button>

                        <button
                          type="button"
                          className="Books__action Books__action--delete"
                          onClick={() => openDeleteModal(book)}
                          title="Delete Book"
                          aria-label={`Delete ${book.title}`}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="10" className="Books__empty">
                    <div className="Books__emptyContent">
                      <BookOpen size={40} />
                      <h3>No books found</h3>
                      <p>
                        Try changing your filters or add a new book to your store.
                      </p>
                      <div className="Books__emptyActions">
                        <button
                          type="button"
                          className="Books__emptySecondary"
                          onClick={resetFilters}
                        >
                          Clear Filters
                        </button>
                        <button
                          type="button"
                          className="Books__emptyPrimary"
                          onClick={() => navigate("/book-posting")}
                        >
                          <Plus size={16} />
                          Add Book
                        </button>
                      </div>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* TABLE FOOTER */}
        <div className="Books__tableFooter">
          <span>
            Showing {pagination.total === 0 ? 0 : startIndex + 1} to{" "}
            {Math.min(startIndex + ITEMS_PER_PAGE, pagination.total)} of{" "}
            {pagination.total} books
          </span>

          <div className="Books__pagination">
            <button
              type="button"
              onClick={previousPage}
              disabled={safeCurrentPage === 1}
              aria-label="Previous Page"
            >
              <ChevronLeft size={16} />
            </button>

            {Array.from({ length: totalPages }, (_, index) => index + 1).map(
              (page) => (
                <button
                  key={page}
                  type="button"
                  className={safeCurrentPage === page ? "Books__pageActive" : ""}
                  onClick={() => setCurrentPage(page)}
                >
                  {page}
                </button>
              )
            )}

            <button
              type="button"
              onClick={nextPage}
              disabled={safeCurrentPage === totalPages}
              aria-label="Next Page"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </section>

      {/* ADD / EDIT MODAL */}
      {(modalType === "add" || modalType === "edit") && (
        <div
          className="Books__overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeModal();
          }}
        >
          <div
            className="Books__formModal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="books-form-title"
          >
            <div className="Books__modalHeader">
              <div>
                <span className="Books__modalEyebrow">BOOK MANAGEMENT</span>
                <h2 id="books-form-title">
                  {modalType === "add" ? "Add New Book" : "Edit Book"}
                </h2>
                <p>
                  {modalType === "add"
                    ? "Add a new book to your bookstore."
                    : "Update the book information below."}
                </p>
              </div>

              <button
                type="button"
                className="Books__closeButton"
                onClick={closeModal}
                aria-label="Close modal"
              >
                <X size={19} />
              </button>
            </div>

            <form
              className="Books__form"
              onSubmit={modalType === "add" ? handleAddBook : handleUpdateBook}
            >
              <div className="Books__formImageArea">
                <div className="Books__imagePreview">
                  {imagePreview ? (
                    <img src={imagePreview} alt="Book Preview" />
                  ) : (
                    <>
                      <ImageIcon size={25} />
                      <span>Cover</span>
                    </>
                  )}
                </div>

                <div className="Books__uploadInfo">
                  <label className="Books__uploadButton">
                    <Upload size={15} />
                    {imagePreview ? "Change Cover" : "Upload Cover"}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageChange}
                    />
                  </label>
                  <span>JPG, PNG, WEBP • Max 5MB</span>
                  {errors.image && <small>{errors.image}</small>}
                </div>
              </div>

              <div className="Books__formGrid Books__formGrid--two">
                <div className="Books__field">
                  <label htmlFor="book-title">
                    Book Title <b>*</b>
                  </label>
                  <input
                    id="book-title"
                    name="title"
                    value={formData.title}
                    onChange={handleInputChange}
                    placeholder="Enter book title"
                  />
                  {errors.title && <small>{errors.title}</small>}
                </div>

                <div className="Books__field">
                  <label htmlFor="book-isbn">ISBN</label>
                  <input
                    id="book-isbn"
                    name="isbn"
                    value={formData.isbn}
                    onChange={handleInputChange}
                    placeholder="978XXXXXXXXXX"
                  />
                </div>
              </div>

              <div className="Books__formGrid Books__formGrid--two">
                <div className="Books__field">
                  <label htmlFor="book-author">
                    Author <b>*</b>
                  </label>
                  <input
                    id="book-author"
                    name="author"
                    value={formData.author}
                    onChange={handleInputChange}
                    placeholder="Author name"
                  />
                  {errors.author && <small>{errors.author}</small>}
                </div>

                <div className="Books__field">
                  <label>
                    Category <b>*</b>
                  </label>
                  <PremiumDropdown
                    value={formData.category}
                    options={categories}
                    placeholder="Select Category"
                    ariaLabel="Select Category"
                    className="Books__formDropdown"
                    onChange={(val) => {
                      setFormData((prev) => ({ ...prev, category: val }));
                      setErrors((prev) => ({ ...prev, category: "" }));
                    }}
                  />
                  {errors.category && <small>{errors.category}</small>}
                </div>
              </div>

              <div className="Books__formGrid Books__formGrid--three">
                <div className="Books__field">
                  <label htmlFor="book-price">
                    Price (₹) <b>*</b>
                  </label>
                  <input
                    id="book-price"
                    name="price"
                    type="number"
                    min="0"
                    step="any"
                    value={formData.price}
                    onChange={handleInputChange}
                    placeholder="0"
                  />
                  {errors.price && <small>{errors.price}</small>}
                </div>

                <div className="Books__field">
                  <label htmlFor="book-stock">
                    Stock <b>*</b>
                  </label>
                  <input
                    id="book-stock"
                    name="stock"
                    type="number"
                    min="0"
                    value={formData.stock}
                    onChange={handleInputChange}
                    placeholder="0"
                  />
                  {errors.stock && <small>{errors.stock}</small>}
                </div>

                <div className="Books__field">
                  <label>Status</label>
                  <PremiumDropdown
                    value={formData.status}
                    options={["Published", "Draft", "Out of Stock"]}
                    ariaLabel="Select Status"
                    className="Books__formDropdown"
                    align="right"
                    onChange={(val) =>
                      setFormData((prev) => ({ ...prev, status: val }))
                    }
                  />
                </div>
              </div>

              <div className="Books__formGrid Books__formGrid--four">
                <div className="Books__field">
                  <label htmlFor="book-publisher">Publisher</label>
                  <input
                    id="book-publisher"
                    name="publisher"
                    value={formData.publisher}
                    onChange={handleInputChange}
                    placeholder="Publisher"
                  />
                </div>

                <div className="Books__field">
                  <label htmlFor="book-pages">Pages</label>
                  <input
                    id="book-pages"
                    name="pages"
                    type="number"
                    min="0"
                    value={formData.pages}
                    onChange={handleInputChange}
                    placeholder="0"
                  />
                </div>

                <div className="Books__field">
                  <label htmlFor="book-language">Language</label>
                  <input
                    id="book-language"
                    name="language"
                    value={formData.language}
                    onChange={handleInputChange}
                    placeholder="English"
                  />
                </div>

                <div className="Books__field">
                  <label htmlFor="book-year">Year</label>
                  <input
                    id="book-year"
                    name="year"
                    type="number"
                    value={formData.year}
                    onChange={handleInputChange}
                    placeholder="2026"
                  />
                </div>
              </div>

              <div className="Books__field">
                <label>Description</label>
                <div className="Books__editorWrapper">
                  <Editor
                    apiKey={
                      import.meta.env.VITE_TINYMCE_API_KEY ||
                      "czj65v9x2uy3y9jz7l7xmjpm3hnnass9rwcy9zhzx46lxpis"
                    }
                    value={formData.description || ""}
                    onEditorChange={(content) =>
                      setFormData((prev) => ({ ...prev, description: content }))
                    }
                    init={{
                      height: 220,
                      menubar: false,
                      branding: false,
                      resize: true,
                      plugins: [
                        "advlist",
                        "autolink",
                        "lists",
                        "link",
                        "charmap",
                        "preview",
                        "searchreplace",
                        "visualblocks",
                        "code",
                        "fullscreen",
                        "table",
                        "wordcount",
                      ],
                      toolbar:
                        "undo redo | blocks | bold italic underline strikethrough | alignleft aligncenter alignright | bullist numlist outdent indent | link table | blockquote code | removeformat",
                      content_style:
                        "body { font-family: Inter, -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, sans-serif; font-size: 13.5px; line-height: 1.65; color: #1e293b; padding: 10px; }",
                      placeholder: "Provide a detailed description of the book...",
                    }}
                  />
                </div>
              </div>

              <div className="Books__modalFooter">
                <button
                  type="button"
                  className="Books__cancelButton"
                  onClick={closeModal}
                >
                  Cancel
                </button>
                <button type="submit" className="Books__saveButton">
                  {modalType === "add" ? "Save Book" : "Update Book"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* VIEW MODAL */}
      {modalType === "view" && selectedBook && (
        <div
          className="Books__overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeModal();
          }}
        >
          <div
            className="Books__viewModal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="books-view-title"
          >
            <div className="Books__viewModalHeader">
              <div>
                <span className="Books__modalEyebrow">BOOK PREVIEW</span>
                <h3 id="books-view-title">Book Details</h3>
              </div>
              <button
                type="button"
                className="Books__closeButton"
                onClick={closeModal}
                aria-label="Close preview"
              >
                <X size={18} />
              </button>
            </div>

            <div className="Books__viewModalBody">
              <div className="Books__viewImage">
                <img
                  src={getImageUrl(selectedBook.image)}
                  alt={selectedBook.title}
                  onError={(e) => {
                    e.currentTarget.src = FALLBACK_BOOK_IMAGE;
                  }}
                />
              </div>

              <div className="Books__viewInfo">
                <div className="Books__viewBadges">
                  <span
                    className={`Books__category Books__category--${slugifyClass(
                      selectedBook.category,
                      "general"
                    )}`}
                  >
                    {selectedBook.category}
                  </span>
                  <span
                    className={`Books__status Books__status--${slugifyClass(
                      selectedBook.status,
                      "published"
                    )}`}
                  >
                    {selectedBook.status}
                  </span>
                </div>

                <h2>{selectedBook.title}</h2>
                <p className="Books__viewAuthor">By {selectedBook.author}</p>

                <div className="Books__viewPriceRow">
                  <strong>{formatPrice(selectedBook.price)}</strong>
                  <span>•</span>
                  <span>{selectedBook.stock} in stock</span>
                </div>

                <div className="Books__viewGrid">
                  <div>
                    <label>ISBN</label>
                    <span>{selectedBook.isbn || "N/A"}</span>
                  </div>
                  <div>
                    <label>Publisher</label>
                    <span>{selectedBook.publisher || "N/A"}</span>
                  </div>
                  <div>
                    <label>Pages</label>
                    <span>{selectedBook.pages || "N/A"}</span>
                  </div>
                  <div>
                    <label>Language</label>
                    <span>{selectedBook.language || "English"}</span>
                  </div>
                  <div>
                    <label>Year</label>
                    <span>{selectedBook.year || "N/A"}</span>
                  </div>
                </div>

                {selectedBook.description && (
                  <div className="Books__viewDescription">
                    <label>Description</label>
                    {/<[a-z][\s\S]*>/i.test(selectedBook.description) ? (
                      <div
                        className="Books__viewDescriptionRich"
                        dangerouslySetInnerHTML={{
                          __html: selectedBook.description,
                        }}
                      />
                    ) : (
                      <p>{selectedBook.description}</p>
                    )}
                  </div>
                )}
              </div>
            </div>

            <div className="Books__modalFooter">
              <button
                type="button"
                className="Books__cancelButton"
                onClick={closeModal}
              >
                Close
              </button>
              <button
                type="button"
                className="Books__saveButton"
                onClick={() => {
                  const bookToEdit = selectedBook;
                  closeModal();
                  openEditModal(bookToEdit);
                }}
              >
                Edit Book
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DELETE MODAL */}
      {modalType === "delete" && selectedBook && (
        <div
          className="Books__overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeModal();
          }}
        >
          <div
            className="Books__deleteModal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="books-delete-title"
          >
            <div className="Books__deleteIcon">
              <AlertTriangle size={27} />
            </div>

            <h2 id="books-delete-title">Delete Book?</h2>

            <p>
              You are about to permanently delete{" "}
              <strong>{selectedBook.title}</strong>. This action cannot be
              undone.
            </p>

            <div className="Books__deleteActions">
              <button
                type="button"
                className="Books__cancelButton"
                onClick={closeModal}
              >
                Cancel
              </button>

              <button
                type="button"
                className="Books__deleteButton"
                onClick={handleDeleteBook}
              >
                <Trash2 size={16} />
                Delete Book
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Books;