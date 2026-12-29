import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FaSearch,
  FaFilter,
  FaList,
  FaThLarge,
  FaEye,
  FaPencilAlt,
  FaTrashAlt,
  FaChevronLeft,
  FaChevronRight,
  FaChevronDown,
  FaTimes,
  FaPlus,
  FaCalendarAlt,
  FaUser,
  FaCheck,
} from 'react-icons/fa';
import API, { resolveMediaUrl } from '../../api/axios';
import './BlogManagement.css';

const getImageUrl = (imagePath) => {
  return resolveMediaUrl(
    imagePath,
    'https://images.unsplash.com/photo-1503676260728-1c00da094a0b?auto=format&fit=crop&w=500&q=80'
  );
};

const BlogSelect = ({ value, options, placeholder, ariaLabel, onChange }) => {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);

  const normalized = useMemo(
    () =>
      options.map((opt) =>
        typeof opt === 'string' ? { label: opt, value: opt } : opt
      ),
    [options]
  );

  const active = normalized.find((opt) => opt.value === value);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('touchstart', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('touchstart', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  return (
    <div
      ref={rootRef}
      className={`BlogManagement-select ${open ? 'is-open' : ''}`}
    >
      <button
        type="button"
        className="BlogManagement-selectTrigger"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        onClick={() => setOpen((prev) => !prev)}
      >
        <span className={!active ? 'is-placeholder' : ''}>
          {active ? active.label : placeholder}
        </span>
        <FaChevronDown className="BlogManagement-selectChevron" aria-hidden="true" />
      </button>

      {open && (
        <ul className="BlogManagement-selectMenu" role="listbox" aria-label={ariaLabel}>
          {normalized.map((opt) => {
            const selected = opt.value === value;
            return (
              <li
                key={opt.value || '__empty'}
                role="option"
                aria-selected={selected}
                className={`BlogManagement-selectOption ${selected ? 'is-selected' : ''}`}
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
              >
                <span>{opt.label}</span>
                {selected && <FaCheck aria-hidden="true" />}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};

const BlogManagement = () => {
  const navigate = useNavigate();

  // Data States
  const [blogs, setBlogs] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);

  // View & Filter States
  const [viewMode, setViewMode] = useState('list'); // 'list' | 'grid'
  const [searchQuery, setSearchQuery] = useState('');
  const [showFilterDropdown, setShowFilterDropdown] = useState(false);
  const [filterCategory, setFilterCategory] = useState('');
  const [filterStatus, setFilterStatus] = useState('');

  const filterWrapperRef = useRef(null);

  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  // View Modal State
  const [viewingBlog, setViewingBlog] = useState(null);

  const fetchCategories = useCallback(async () => {
    try {
      const res = await API.get('/categories');
      if (res.data?.success && Array.isArray(res.data.data)) {
        setCategories(res.data.data.map((c) => c.name));
      }
    } catch (err) {
      console.error('Failed to load categories:', err);
    }
  }, []);

  const fetchBlogs = useCallback(async () => {
    try {
      setLoading(true);
      const res = await API.get('/blogs', { params: { limit: 100 } });
      if (res.data?.success && Array.isArray(res.data.data)) {
        const fetched = res.data.data.map((b) => ({
          id: b._id || b.id,
          _id: b._id || b.id,
          title: b.title || '',
          slug: b.slug || '',
          category: b.category || '',
          author: b.author || 'Admin',
          date: b.createdAt
            ? new Date(b.createdAt).toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
              })
            : 'Recently',
          status: b.status || 'Published',
          shortDescription: b.shortDescription || '',
          description: b.description || '',
          tags: Array.isArray(b.tags) ? b.tags : [],
          image: b.image || '',
          pageTitle: b.pageTitle || '',
          metaTitle: b.metaTitle || '',
          metaDescription: b.metaDescription || '',
          metaKeywords: b.metaKeywords || '',
        }));
        setBlogs(fetched);
      }
    } catch (err) {
      console.error('Failed to load blogs:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCategories();
    fetchBlogs();
  }, [fetchCategories, fetchBlogs]);

  useEffect(() => {
    if (!showFilterDropdown) return;
    const onPointerDown = (e) => {
      if (filterWrapperRef.current && !filterWrapperRef.current.contains(e.target)) {
        setShowFilterDropdown(false);
      }
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setShowFilterDropdown(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('touchstart', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('touchstart', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [showFilterDropdown]);

  useEffect(() => {
    if (!viewingBlog) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setViewingBlog(null);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [viewingBlog]);

  const handleEdit = (blog) => {
    navigate(`/blogs/create?edit=${blog.id}`, { state: { editBlog: blog } });
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this blog post?')) {
      try {
        await API.delete(`/blogs/${id}`);
        setSelectedIds((prev) => prev.filter((item) => item !== id));
        if (viewingBlog && viewingBlog.id === id) setViewingBlog(null);
        await fetchBlogs();
      } catch (err) {
        console.error('Failed to delete blog:', err);
        alert(err.response?.data?.message || 'Failed to delete blog');
      }
    }
  };

  const handleBulkDelete = async () => {
    if (
      window.confirm(
        `Are you sure you want to delete ${selectedIds.length} selected blog(s)?`
      )
    ) {
      try {
        await API.post('/blogs/bulk-delete', { ids: selectedIds });
        setSelectedIds([]);
        if (viewingBlog && selectedIds.includes(viewingBlog.id)) setViewingBlog(null);
        await fetchBlogs();
      } catch (err) {
        console.error('Failed to bulk delete blogs:', err);
        alert(err.response?.data?.message || 'Failed to delete selected blogs');
      }
    }
  };

  const filteredBlogs = useMemo(() => {
    return blogs.filter((blog) => {
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        (blog.title || '').toLowerCase().includes(q) ||
        (blog.category || '').toLowerCase().includes(q) ||
        (blog.author || '').toLowerCase().includes(q);

      const matchesCat = filterCategory ? blog.category === filterCategory : true;
      const matchesStatus = filterStatus ? blog.status === filterStatus : true;

      return matchesSearch && matchesCat && matchesStatus;
    });
  }, [blogs, searchQuery, filterCategory, filterStatus]);

  const totalPages = Math.ceil(filteredBlogs.length / itemsPerPage) || 1;
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * itemsPerPage;
  const paginatedBlogs = useMemo(() => {
    return filteredBlogs.slice(startIndex, startIndex + itemsPerPage);
  }, [filteredBlogs, startIndex, itemsPerPage]);

  const handleSelectAll = (e) => {
    if (e.target.checked) {
      setSelectedIds(paginatedBlogs.map((b) => b.id));
    } else {
      setSelectedIds([]);
    }
  };

  const handleSelectOne = (id) => {
    if (selectedIds.includes(id)) {
      setSelectedIds(selectedIds.filter((i) => i !== id));
    } else {
      setSelectedIds([...selectedIds, id]);
    }
  };

  const counts = useMemo(() => {
    return {
      all: blogs.length,
      published: blogs.filter((b) => b.status === 'Published').length,
      drafts: blogs.filter((b) => b.status === 'Draft').length,
    };
  }, [blogs]);

  const categoryDropdownOptions = useMemo(
    () => [
      { label: 'All Categories', value: '' },
      ...categories.map((c) => ({ label: c, value: c })),
    ],
    [categories]
  );

  const statusDropdownOptions = [
    { label: 'All Statuses', value: '' },
    { label: 'Published', value: 'Published' },
    { label: 'Draft', value: 'Draft' },
  ];

  const hasActiveFilters = Boolean(filterCategory || filterStatus || searchQuery.trim());

  return (
    <div className="BlogManagement">
      {/* Header */}
      <div className="BlogManagement-header">
        <div className="BlogManagement-headerLeft">
          <p className="BlogManagement-breadcrumb">
            Dashboard <span aria-hidden="true">/</span> Blogs{' '}
            <span aria-hidden="true">/</span> Blog Management
          </p>
          <h1>Blog Management</h1>
          <p className="BlogManagement-subtitle">
            View, filter, search, preview, and manage published and draft articles.
          </p>
        </div>

        <div className="BlogManagement-headerRight">
          <div className="BlogManagement-statsPills" aria-label="Blog statistics">
            <div className="BlogManagement-statPill">
              <span className="stat-label">Total</span>
              <span className="stat-value">{counts.all}</span>
            </div>
            <div className="BlogManagement-statPill published">
              <span className="stat-label">Published</span>
              <span className="stat-value">{counts.published}</span>
            </div>
            <div className="BlogManagement-statPill draft">
              <span className="stat-label">Drafts</span>
              <span className="stat-value">{counts.drafts}</span>
            </div>
          </div>

          <button
            type="button"
            className="BlogManagement-btnCreateNew"
            onClick={() => navigate('/blogs/create')}
          >
            <FaPlus aria-hidden="true" /> New Post
          </button>
        </div>
      </div>

      {/* FULL WIDTH LIST CARD */}
      <div className="BlogManagement-container">
        <div className="BlogManagement-listCard">
          {/* List Header Toolbar */}
          <div className="BlogManagement-listHeader">
            <div className="BlogManagement-listTitleGroup">
              <h2>Articles ({filteredBlogs.length})</h2>
              {hasActiveFilters && (
                <span className="BlogManagement-filterNotice">Filtered</span>
              )}
            </div>

            <div className="BlogManagement-controls">
              {selectedIds.length > 0 && (
                <button
                  type="button"
                  className="BlogManagement-btnBulkDelete"
                  onClick={handleBulkDelete}
                >
                  <FaTrashAlt aria-hidden="true" /> Delete ({selectedIds.length})
                </button>
              )}

              <div className="BlogManagement-searchBox">
                <FaSearch aria-hidden="true" />
                <input
                  type="text"
                  placeholder="Search title, author, category..."
                  aria-label="Search blog posts"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setCurrentPage(1);
                  }}
                />
                {searchQuery && (
                  <button
                    type="button"
                    className="BlogManagement-searchClear"
                    aria-label="Clear search"
                    onClick={() => {
                      setSearchQuery('');
                      setCurrentPage(1);
                    }}
                  >
                    <FaTimes aria-hidden="true" />
                  </button>
                )}
              </div>

              <div className="BlogManagement-filterWrapper" ref={filterWrapperRef}>
                <button
                  type="button"
                  className={`BlogManagement-filterBtn ${
                    filterCategory || filterStatus ? 'active' : ''
                  }`}
                  aria-expanded={showFilterDropdown}
                  onClick={() => setShowFilterDropdown((prev) => !prev)}
                >
                  <FaFilter aria-hidden="true" />
                  <span>Filters{filterCategory || filterStatus ? ' •' : ''}</span>
                  <FaChevronDown
                    className={`BlogManagement-filterChevron ${
                      showFilterDropdown ? 'is-open' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>

                {showFilterDropdown && (
                  <div
                    className="BlogManagement-filterDropdown"
                    role="dialog"
                    aria-label="Filter options"
                  >
                    <div className="BlogManagement-filterItem">
                      <label>Category</label>
                      <BlogSelect
                        value={filterCategory}
                        options={categoryDropdownOptions}
                        placeholder="All Categories"
                        ariaLabel="Filter by category"
                        onChange={(val) => {
                          setFilterCategory(val);
                          setCurrentPage(1);
                        }}
                      />
                    </div>

                    <div className="BlogManagement-filterItem">
                      <label>Status</label>
                      <BlogSelect
                        value={filterStatus}
                        options={statusDropdownOptions}
                        placeholder="All Statuses"
                        ariaLabel="Filter by status"
                        onChange={(val) => {
                          setFilterStatus(val);
                          setCurrentPage(1);
                        }}
                      />
                    </div>

                    <button
                      type="button"
                      className="BlogManagement-clearFilterBtn"
                      onClick={() => {
                        setFilterCategory('');
                        setFilterStatus('');
                        setSearchQuery('');
                        setShowFilterDropdown(false);
                        setCurrentPage(1);
                      }}
                    >
                      Clear Filters
                    </button>
                  </div>
                )}
              </div>

              <div className="BlogManagement-viewToggle" role="group" aria-label="View mode">
                <button
                  type="button"
                  className={viewMode === 'list' ? 'active' : ''}
                  onClick={() => setViewMode('list')}
                  title="Table List View"
                  aria-label="Table List View"
                >
                  <FaList />
                </button>
                <button
                  type="button"
                  className={viewMode === 'grid' ? 'active' : ''}
                  onClick={() => setViewMode('grid')}
                  title="Grid Cards View"
                  aria-label="Grid Cards View"
                >
                  <FaThLarge />
                </button>
              </div>
            </div>
          </div>

          {/* Table View */}
          {loading ? (
            <div className="BlogManagement-loadingState">
              <div className="BlogManagement-spinner" />
              <p>Loading blog posts...</p>
            </div>
          ) : viewMode === 'list' ? (
            <div className="BlogManagement-tableWrapper">
              <table className="BlogManagement-table">
                <thead>
                  <tr>
                    <th>
                      <input
                        type="checkbox"
                        aria-label="Select all posts on page"
                        onChange={handleSelectAll}
                        checked={
                          paginatedBlogs.length > 0 &&
                          paginatedBlogs.every((b) => selectedIds.includes(b.id))
                        }
                      />
                    </th>
                    <th>#</th>
                    <th>Cover</th>
                    <th>Title &amp; Excerpt</th>
                    <th>Category</th>
                    <th>Author</th>
                    <th>Date</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedBlogs.length > 0 ? (
                    paginatedBlogs.map((blog, idx) => (
                      <tr
                        key={blog.id}
                        className={selectedIds.includes(blog.id) ? 'selected-row' : ''}
                      >
                        <td>
                          <input
                            type="checkbox"
                            aria-label={`Select ${blog.title}`}
                            checked={selectedIds.includes(blog.id)}
                            onChange={() => handleSelectOne(blog.id)}
                          />
                        </td>
                        <td>{startIndex + idx + 1}</td>
                        <td>
                          <img
                            src={getImageUrl(blog.image)}
                            alt={blog.title}
                            className="BlogManagement-tableImg"
                          />
                        </td>
                        <td className="BlogManagement-titleCell">
                          <strong>{blog.title}</strong>
                          {blog.shortDescription && (
                            <p className="BlogManagement-tableExcerpt">
                              {blog.shortDescription}
                            </p>
                          )}
                          {blog.slug && (
                            <span className="BlogManagement-tableSlug">/blog/{blog.slug}</span>
                          )}
                        </td>
                        <td>
                          <span
                            className={`BlogManagement-catBadge ${(blog.category || '')
                              .toLowerCase()
                              .replace(/\s+/g, '-')}`}
                          >
                            {blog.category}
                          </span>
                        </td>
                        <td>{blog.author}</td>
                        <td className="BlogManagement-dateCell">{blog.date}</td>
                        <td>
                          <span
                            className={`BlogManagement-statusBadge ${(
                              blog.status || ''
                            ).toLowerCase()}`}
                          >
                            {blog.status}
                          </span>
                        </td>
                        <td>
                          <div className="BlogManagement-actionGroup">
                            <button
                              type="button"
                              className="BlogManagement-actionBtn view"
                              onClick={() => setViewingBlog(blog)}
                              title="Quick View"
                              aria-label={`Preview ${blog.title}`}
                            >
                              <FaEye />
                            </button>
                            <button
                              type="button"
                              className="BlogManagement-actionBtn edit"
                              onClick={() => handleEdit(blog)}
                              title="Edit in Blog Posting"
                              aria-label={`Edit ${blog.title}`}
                            >
                              <FaPencilAlt />
                            </button>
                            <button
                              type="button"
                              className="BlogManagement-actionBtn delete"
                              onClick={() => handleDelete(blog.id)}
                              title="Delete Post"
                              aria-label={`Delete ${blog.title}`}
                            >
                              <FaTrashAlt />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="9" className="BlogManagement-emptyRow">
                        No blog posts found matching your criteria.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          ) : (
            /* Grid View */
            <div className="BlogManagement-gridWrapper">
              {paginatedBlogs.length > 0 ? (
                paginatedBlogs.map((blog) => (
                  <div key={blog.id} className="BlogManagement-gridCard">
                    <div className="BlogManagement-gridCardImg">
                      <img src={getImageUrl(blog.image)} alt={blog.title} />
                      <span
                        className={`BlogManagement-statusBadge ${(
                          blog.status || ''
                        ).toLowerCase()}`}
                      >
                        {blog.status}
                      </span>
                    </div>
                    <div className="BlogManagement-gridCardBody">
                      <div className="BlogManagement-gridCardHeader">
                        <span
                          className={`BlogManagement-catBadge ${(blog.category || '')
                            .toLowerCase()
                            .replace(/\s+/g, '-')}`}
                        >
                          {blog.category}
                        </span>
                        <span className="BlogManagement-gridDate">{blog.date}</span>
                      </div>

                      <h3>{blog.title}</h3>
                      <p className="BlogManagement-gridDesc">
                        {blog.shortDescription || 'No description provided.'}
                      </p>

                      <div className="BlogManagement-gridCardFooter">
                        <span className="BlogManagement-gridAuthor">
                          <FaUser aria-hidden="true" /> {blog.author}
                        </span>

                        <div className="BlogManagement-actionGroup">
                          <button
                            type="button"
                            className="BlogManagement-actionBtn view"
                            onClick={() => setViewingBlog(blog)}
                            title="Quick View"
                            aria-label={`Preview ${blog.title}`}
                          >
                            <FaEye />
                          </button>
                          <button
                            type="button"
                            className="BlogManagement-actionBtn edit"
                            onClick={() => handleEdit(blog)}
                            title="Edit in Blog Posting"
                            aria-label={`Edit ${blog.title}`}
                          >
                            <FaPencilAlt />
                          </button>
                          <button
                            type="button"
                            className="BlogManagement-actionBtn delete"
                            onClick={() => handleDelete(blog.id)}
                            title="Delete"
                            aria-label={`Delete ${blog.title}`}
                          >
                            <FaTrashAlt />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="BlogManagement-emptyGrid">
                  <p>No blog posts found matching your criteria.</p>
                </div>
              )}
            </div>
          )}

          {/* Footer & Pagination */}
          <div className="BlogManagement-paginationContainer">
            <span className="BlogManagement-showingText">
              Showing {filteredBlogs.length === 0 ? 0 : startIndex + 1} to{' '}
              {Math.min(startIndex + itemsPerPage, filteredBlogs.length)} of{' '}
              {filteredBlogs.length} posts
            </span>

            {filteredBlogs.length > 0 && (
              <div className="BlogManagement-pagination">
                <button
                  type="button"
                  aria-label="Previous page"
                  disabled={safePage === 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                >
                  <FaChevronLeft />
                </button>

                {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                  <button
                    key={page}
                    type="button"
                    className={safePage === page ? 'active' : ''}
                    onClick={() => setCurrentPage(page)}
                  >
                    {page}
                  </button>
                ))}

                <button
                  type="button"
                  aria-label="Next page"
                  disabled={safePage === totalPages}
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                >
                  <FaChevronRight />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* View Modal */}
      {viewingBlog && (
        <div
          className="BlogManagement-modalOverlay"
          onClick={() => setViewingBlog(null)}
        >
          <div
            className="BlogManagement-modalCard"
            role="dialog"
            aria-modal="true"
            aria-label="Article details"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="BlogManagement-modalHeader">
              <h3>Article Details</h3>
              <button
                type="button"
                className="BlogManagement-modalCloseBtn"
                aria-label="Close preview"
                onClick={() => setViewingBlog(null)}
              >
                <FaTimes />
              </button>
            </div>
            <div className="BlogManagement-modalBody">
              <div className="BlogManagement-modalImgWrapper">
                <img
                  src={getImageUrl(viewingBlog.image)}
                  alt={viewingBlog.title}
                  className="BlogManagement-modalImg"
                />
              </div>

              <h2>{viewingBlog.title}</h2>

              <div className="BlogManagement-modalMeta">
                <span
                  className={`BlogManagement-catBadge ${(viewingBlog.category || '')
                    .toLowerCase()
                    .replace(/\s+/g, '-')}`}
                >
                  {viewingBlog.category}
                </span>
                <span>
                  <FaCalendarAlt aria-hidden="true" /> {viewingBlog.date}
                </span>
                <span>
                  <FaUser aria-hidden="true" /> {viewingBlog.author}
                </span>
                <span
                  className={`BlogManagement-statusBadge ${(
                    viewingBlog.status || ''
                  ).toLowerCase()}`}
                >
                  {viewingBlog.status}
                </span>
              </div>

              {viewingBlog.slug && (
                <p className="BlogManagement-modalSlug">
                  <strong>URL Slug:</strong> /blog/{viewingBlog.slug}
                </p>
              )}

              {viewingBlog.shortDescription && (
                <div className="BlogManagement-modalExcerpt">
                  <strong>Excerpt:</strong>
                  <p>{viewingBlog.shortDescription}</p>
                </div>
              )}

              <div className="BlogManagement-modalContentWrapper">
                <strong>Article Content:</strong>
                <div
                  className="BlogManagement-modalContentArea"
                  dangerouslySetInnerHTML={{ __html: viewingBlog.description }}
                />
              </div>

              {viewingBlog.tags && viewingBlog.tags.length > 0 && (
                <div className="BlogManagement-modalTags">
                  <strong>Tags:</strong>
                  <div className="BlogManagement-tagsList">
                    {viewingBlog.tags.map((t) => (
                      <span key={t} className="BlogManagement-tagChip">
                        #{t}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="BlogManagement-modalFooter">
              <button
                type="button"
                className="BlogManagement-modalBtnEdit"
                onClick={() => {
                  const b = viewingBlog;
                  setViewingBlog(null);
                  handleEdit(b);
                }}
              >
                <FaPencilAlt aria-hidden="true" /> Edit in Studio
              </button>
              <button
                type="button"
                className="BlogManagement-modalBtnClose"
                onClick={() => setViewingBlog(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default BlogManagement;