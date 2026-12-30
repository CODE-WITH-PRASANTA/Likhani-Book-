import React, { useState, useRef, useEffect, useMemo } from "react";
import { useNavigate, useParams, useSearchParams, useLocation } from "react-router-dom";
import { Editor } from "@tinymce/tinymce-react";
import API, { resolveMediaUrl } from "../../api/axios";
import {
  LuFileText,
  LuImagePlus,
  LuSlidersHorizontal,
  LuBookOpen,
  LuUser,
  LuCloudUpload,
  LuX,
  LuChevronDown,
  LuCheck,
  LuRotateCcw,
  LuSend,
  LuCircleCheck,
  LuCircleAlert,
} from "react-icons/lu";
import "./AddArticle.css";

const STATUS_OPTIONS = [
  { value: "published", label: "Published", tone: "published" },
  { value: "draft", label: "Draft", tone: "draft" },
  { value: "scheduled", label: "Scheduled", tone: "scheduled" },
];

const INITIAL_FORM = {
  title: "",
  category: "",
  author: "",
  shortDescription: "",
  content: "",
  status: "published",
  featured: true,
  metaTitle: "",
  metaDescription: "",
  metaKeywords: "",
};

const stripHtmlToText = (html = "") =>
  html
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, " ")
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/\s+/g, " ")
    .trim();

const PremiumDropdown = ({
  id,
  label,
  required = false,
  value,
  options,
  placeholder,
  leadingIcon: LeadingIcon,
  onChange,
  variant = "default",
}) => {
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef(null);

  const selectedOption = options.find((opt) => opt.value === value);

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (
        wrapperRef.current &&
        !wrapperRef.current.contains(event.target)
      ) {
        setOpen(false);
      }
    };

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  return (
    <div
      ref={wrapperRef}
      className={`AddArticle__field AddArticle__dropdownWrap ${
        variant === "status" ? "AddArticle__dropdownWrap--status" : ""
      }`}
    >
      <label htmlFor={id} className="AddArticle__label">
        {label}
        {required && <span className="AddArticle__required">*</span>}
      </label>

      <div className="AddArticle__selectBox">
        <button
          id={id}
          type="button"
          role="combobox"
          aria-expanded={open}
          aria-haspopup="listbox"
          onClick={() => setOpen((prev) => !prev)}
          className={`AddArticle__selectTrigger ${
            open ? "AddArticle__selectTrigger--open" : ""
          } ${
            variant === "status"
              ? `AddArticle__selectTrigger--status AddArticle__selectTrigger--${
                  selectedOption?.tone || "published"
                }`
              : ""
          }`}
        >
          <span className="AddArticle__selectValue">
            {LeadingIcon && (
              <LeadingIcon className="AddArticle__selectIcon" />
            )}
            {variant === "status" && (
              <LuCircleCheck className="AddArticle__statusDotIcon" />
            )}
            <span
              className={
                !selectedOption ? "AddArticle__placeholder" : ""
              }
            >
              {selectedOption ? selectedOption.label : placeholder}
            </span>
          </span>

          <LuChevronDown
            className={`AddArticle__selectChevron ${
              open ? "AddArticle__selectChevron--rotated" : ""
            }`}
          />
        </button>

        {open && (
          <ul
            role="listbox"
            aria-labelledby={id}
            className="AddArticle__selectMenu"
          >
            {options.length === 0 ? (
              <li className="AddArticle__selectEmpty">
                {placeholder || "No options available"}
              </li>
            ) : (
              options.map((option) => {
                const isSelected = option.value === value;
                return (
                  <li key={option.value} role="none">
                    <button
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onClick={() => {
                        onChange(option.value);
                        setOpen(false);
                      }}
                      className={`AddArticle__selectOption ${
                        isSelected ? "AddArticle__selectOption--active" : ""
                      }`}
                    >
                      <span className="AddArticle__optionLeft">
                        {option.tone && (
                          <span
                            className={`AddArticle__statusBadge AddArticle__statusBadge--${option.tone}`}
                          />
                        )}
                        <span>{option.label}</span>
                      </span>
                      {isSelected && (
                        <LuCheck className="AddArticle__optionCheck" />
                      )}
                    </button>
                  </li>
                );
              })
            )}
          </ul>
        )}
      </div>
    </div>
  );
};

const AddArticle = ({ onSubmitArticle, onCancel }) => {
  const navigate = useNavigate();
  const { id: paramId } = useParams();
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const editId = paramId || searchParams.get("edit") || location.state?.article?._id || location.state?.article?.id || "";
  const isEditMode = Boolean(editId);

  const editorRef = useRef(null);
  const fileInputRef = useRef(null);

  const [form, setForm] = useState(INITIAL_FORM);
  const [categories, setCategories] = useState([]);
  const [loadingCategories, setLoadingCategories] = useState(true);
  const [loadingArticle, setLoadingArticle] = useState(false);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState("");
  const [removeExistingImage, setRemoveExistingImage] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);

  // Fetch dynamic categories from backend
  useEffect(() => {
    let active = true;
    const loadCategories = async () => {
      try {
        setLoadingCategories(true);
        const res = await API.get("/categories");
        if (!active) return;
        const rawList = Array.isArray(res.data?.data)
          ? res.data.data
          : Array.isArray(res.data?.categories)
          ? res.data.categories
          : Array.isArray(res.data)
          ? res.data
          : [];
        const mapped = rawList
          .map((cat) => {
            const name = typeof cat === "string" ? cat : cat?.name || cat?.title || "";
            return { value: name.trim(), label: name.trim() };
          })
          .filter((c) => c.value);
        setCategories(mapped);
      } catch (err) {
        console.error("Failed to fetch categories:", err);
      } finally {
        if (active) setLoadingCategories(false);
      }
    };
    loadCategories();
    return () => {
      active = false;
    };
  }, []);

  // Load article data when editing
  useEffect(() => {
    if (!editId) {
      setForm(INITIAL_FORM);
      setImageFile(null);
      setImagePreview("");
      setRemoveExistingImage(false);
      return;
    }

    const populateFromArticle = (art) => {
      if (!art) return;
      const keywordsVal = Array.isArray(art.metaKeywords)
        ? art.metaKeywords.join(", ")
        : Array.isArray(art.keywords)
        ? art.keywords.join(", ")
        : art.metaKeywords || "";

      const statusVal = String(art.status || "published").toLowerCase();
      const validStatus = ["published", "draft", "scheduled"].includes(statusVal)
        ? statusVal
        : "published";

      setForm({
        title: art.title || "",
        category: art.category || "",
        author: art.author || "",
        shortDescription: art.shortDescription || art.excerpt || "",
        content: art.content || "",
        status: validStatus,
        featured: art.featured !== undefined ? Boolean(art.featured) : true,
        metaTitle: art.metaTitle || "",
        metaDescription: art.metaDescription || "",
        metaKeywords: keywordsVal,
      });

      const rawImg = art.featuredImage || art.image || "";
      setImagePreview(rawImg ? resolveMediaUrl(rawImg) : "");
      setImageFile(null);
      setRemoveExistingImage(false);
      if (editorRef.current) {
        editorRef.current.setContent(art.content || "");
      }
    };

    if (location.state?.article) {
      populateFromArticle(location.state.article);
    }

    let active = true;
    const fetchArticle = async () => {
      try {
        setLoadingArticle(true);
        const res = await API.get(`/articles/${editId}`, { params: { edit: true } });
        if (active && res.data?.success && res.data.data) {
          populateFromArticle(res.data.data);
        }
      } catch (err) {
        if (active && !location.state?.article) {
          setFeedback({
            type: "error",
            message: err.response?.data?.message || "Failed to load article for editing.",
          });
        }
      } finally {
        if (active) setLoadingArticle(false);
      }
    };

    fetchArticle();
    return () => {
      active = false;
    };
  }, [editId, location.state]);

  const categoryOptions = useMemo(() => {
    if (form.category && !categories.some((c) => c.value === form.category)) {
      return [...categories, { value: form.category, label: form.category }];
    }
    return categories;
  }, [categories, form.category]);

  const plainTextContent = stripHtmlToText(form.content);
  const wordCount = plainTextContent
    ? plainTextContent.split(/\s+/).length
    : 0;

  useEffect(() => {
    return () => {
      if (imagePreview && imagePreview.startsWith("blob:")) {
        URL.revokeObjectURL(imagePreview);
      }
    };
  }, [imagePreview]);

  const handleFieldChange = (field) => (event) => {
    setForm((prev) => ({ ...prev, [field]: event.target.value }));
    if (feedback) setFeedback(null);
  };

  const applyImageFile = (file) => {
    if (!file) return;

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
    if (!allowedTypes.includes(file.type)) {
      setFeedback({
        type: "error",
        message: "Only JPG, PNG, and WEBP images are supported.",
      });
      return;
    }

    const maxBytes = 5 * 1024 * 1024;
    if (file.size > maxBytes) {
      setFeedback({
        type: "error",
        message: "Image size must be 5 MB or less.",
      });
      return;
    }

    if (imagePreview && imagePreview.startsWith("blob:")) {
      URL.revokeObjectURL(imagePreview);
    }

    const nextPreview = URL.createObjectURL(file);
    setImageFile(file);
    setImagePreview(nextPreview);
    setRemoveExistingImage(false);
    setFeedback(null);
  };

  const handleFileInputChange = (event) => {
    const file = event.target.files?.[0];
    applyImageFile(file);
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer.files?.[0];
    applyImageFile(file);
  };

  const handleRemoveImage = () => {
    if (imagePreview && imagePreview.startsWith("blob:")) {
      URL.revokeObjectURL(imagePreview);
    }
    setImageFile(null);
    setImagePreview("");
    setRemoveExistingImage(true);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleReset = () => {
    setForm(INITIAL_FORM);
    handleRemoveImage();
    setFeedback(null);
    if (editorRef.current) {
      editorRef.current.setContent("");
    }
  };

  const handleCancel = () => {
    if (onCancel) {
      onCancel();
      return;
    }
    navigate("/articles/management");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFeedback(null);

    const editorHtml = editorRef.current
      ? editorRef.current.getContent()
      : form.content;
    const cleanText = stripHtmlToText(editorHtml);

    if (!form.title.trim()) {
      setFeedback({ type: "error", message: "Please enter an article title." });
      return;
    }
    if (!form.category) {
      setFeedback({ type: "error", message: "Please select a category." });
      return;
    }
    if (!form.author.trim()) {
      setFeedback({ type: "error", message: "Please enter the author name." });
      return;
    }
    if (!form.shortDescription.trim()) {
      setFeedback({
        type: "error",
        message: "Please enter a short description.",
      });
      return;
    }
    if (!cleanText) {
      setFeedback({
        type: "error",
        message: "Please write the article content.",
      });
      return;
    }

    const keywordsArray = form.metaKeywords
      .split(",")
      .map((tag) => tag.trim())
      .filter(Boolean);

    const formData = new FormData();
    formData.append("title", form.title.trim());
    formData.append("category", form.category);
    formData.append("author", form.author.trim());
    formData.append("shortDescription", form.shortDescription.trim());
    formData.append("content", editorHtml);
    formData.append("status", form.status);
    formData.append("featured", String(Boolean(form.featured)));
    formData.append("metaTitle", form.metaTitle.trim());
    formData.append("metaDescription", form.metaDescription.trim());
    formData.append("metaKeywords", JSON.stringify(keywordsArray));

    if (imageFile) {
      formData.append("featuredImage", imageFile);
    } else if (isEditMode && removeExistingImage) {
      formData.append("removeImage", "true");
    }

    try {
      setSubmitting(true);
      if (onSubmitArticle) {
        await onSubmitArticle({
          ...form,
          title: form.title.trim(),
          author: form.author.trim(),
          shortDescription: form.shortDescription.trim(),
          content: editorHtml,
          metaKeywords: keywordsArray,
          featuredImageFile: imageFile,
        });
      } else if (isEditMode) {
        await API.put(`/articles/${editId}`, formData);
      } else {
        await API.post("/articles", formData);
      }

      setFeedback({
        type: "success",
        message: isEditMode
          ? "Article updated successfully."
          : form.status === "published"
          ? "Article published successfully."
          : "Article saved successfully.",
      });

      setTimeout(() => {
        navigate("/articles/management");
      }, 700);
    } catch (err) {
      setFeedback({
        type: "error",
        message:
          err?.response?.data?.message ||
          err?.message ||
          "Failed to save article. Please try again.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const tinyApiKey =
    import.meta.env.VITE_TINYMCE_API_KEY ||
    "czj65v9x2uy3y9jz7l7xmjpm3hnnass9rwcy9zhzx46lxpis";

  return (
    <section className="AddArticle__page" aria-label="Add Article">
      <form
        className="AddArticle__form"
        onSubmit={handleSubmit}
        noValidate
      >
        {feedback && (
          <div
            role="alert"
            className={`AddArticle__alert AddArticle__alert--${feedback.type}`}
          >
            {feedback.type === "success" ? (
              <LuCircleCheck className="AddArticle__alertIcon" />
            ) : (
              <LuCircleAlert className="AddArticle__alertIcon" />
            )}
            <span>{feedback.message}</span>
          </div>
        )}

        <div className="AddArticle__grid">
          {/* LEFT COLUMN: ARTICLE DETAILS */}
          <div className="AddArticle__card AddArticle__detailsCard">
            <div className="AddArticle__cardHeader">
              <span className="AddArticle__cardBadge">
                <LuFileText />
              </span>
              <h1 className="AddArticle__cardTitle">
                {isEditMode ? "Edit Article" : "Article Details"}
              </h1>
            </div>

            <div className="AddArticle__cardBody">
              <div className="AddArticle__field">
                <label htmlFor="AddArticle__title" className="AddArticle__label">
                  Article Title
                  <span className="AddArticle__required">*</span>
                </label>
                <input
                  id="AddArticle__title"
                  type="text"
                  className="AddArticle__input"
                  placeholder="Enter article title here..."
                  value={form.title}
                  onChange={handleFieldChange("title")}
                />
              </div>

              <div className="AddArticle__row2">
                <PremiumDropdown
                  id="AddArticle__category"
                  label="Category"
                  required
                  value={form.category}
                  options={categoryOptions}
                  placeholder={
                    loadingCategories
                      ? "Loading categories..."
                      : categoryOptions.length === 0
                      ? "No categories available"
                      : "Select Category"
                  }
                  leadingIcon={LuBookOpen}
                  onChange={(value) => {
                    setForm((prev) => ({ ...prev, category: value }));
                    if (feedback) setFeedback(null);
                  }}
                />

                <div className="AddArticle__field">
                  <label
                    htmlFor="AddArticle__author"
                    className="AddArticle__label"
                  >
                    Author
                    <span className="AddArticle__required">*</span>
                  </label>
                  <div className="AddArticle__inputGroup">
                    <LuUser className="AddArticle__inputIcon" />
                    <input
                      id="AddArticle__author"
                      type="text"
                      className="AddArticle__input AddArticle__input--withIcon"
                      placeholder="Enter author name..."
                      value={form.author}
                      onChange={handleFieldChange("author")}
                    />
                  </div>
                </div>
              </div>

              <div className="AddArticle__field">
                <div className="AddArticle__labelRow">
                  <label
                    htmlFor="AddArticle__shortDesc"
                    className="AddArticle__label"
                  >
                    Short Description
                    <span className="AddArticle__required">*</span>
                  </label>
                  <span className="AddArticle__charCount">
                    {form.shortDescription.length}/160
                  </span>
                </div>
                <textarea
                  id="AddArticle__shortDesc"
                  rows={3}
                  maxLength={220}
                  className="AddArticle__textarea"
                  placeholder="Enter a short description (100-160 characters)..."
                  value={form.shortDescription}
                  onChange={handleFieldChange("shortDescription")}
                />
              </div>

              <div className="AddArticle__field">
                <div className="AddArticle__labelRow">
                  <label
                    htmlFor="AddArticle__content"
                    className="AddArticle__label"
                  >
                    Article Content
                    <span className="AddArticle__required">*</span>
                  </label>
                  <span className="AddArticle__wordCount">
                    Words: {wordCount}
                  </span>
                </div>

                <div className="AddArticle__editorWrapper">
                  <Editor
                    apiKey={tinyApiKey}
                    onInit={(_evt, editor) => {
                      editorRef.current = editor;
                    }}
                    value={form.content}
                    onEditorChange={(content) => {
                      setForm((prev) => ({ ...prev, content }));
                      if (feedback) setFeedback(null);
                    }}
                    init={{
                      height: 330,
                      menubar: false,
                      branding: false,
                      promotion: false,
                      statusbar: false,
                      plugins: [
                        "advlist",
                        "autolink",
                        "lists",
                        "link",
                        "image",
                        "charmap",
                        "preview",
                        "anchor",
                        "searchreplace",
                        "visualblocks",
                        "code",
                        "fullscreen",
                        "insertdatetime",
                        "media",
                        "table",
                        "wordcount",
                      ],
                      toolbar:
                        "bold italic underline strikethrough | blocks | " +
                        "bullist numlist | alignleft aligncenter alignright | " +
                        "link image media table | code fullscreen",
                      block_formats:
                        "Paragraph=p; Heading 1=h1; Heading 2=h2; Heading 3=h3",
                      content_style:
                        "body { font-family: Inter, system-ui, -apple-system, sans-serif; font-size: 14px; line-height: 1.65; color: #1e293b; margin: 12px 14px; }",
                    }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: FEATURED IMAGE + ARTICLE SETTINGS */}
          <div className="AddArticle__sideColumn">
            <div className="AddArticle__card AddArticle__imageCard">
              <div className="AddArticle__cardHeader AddArticle__cardHeader--navy">
                <span className="AddArticle__cardBadge AddArticle__cardBadge--light">
                  <LuImagePlus />
                </span>
                <h2 className="AddArticle__cardTitle AddArticle__cardTitle--light">
                  Featured Image
                </h2>
              </div>

              <div className="AddArticle__cardBody">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleFileInputChange}
                  className="AddArticle__fileInput"
                  aria-label="Upload featured image"
                />

                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => fileInputRef.current?.click()}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      fileInputRef.current?.click();
                    }
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={handleDrop}
                  className={`AddArticle__dropzone ${
                    isDragging ? "AddArticle__dropzone--dragging" : ""
                  }`}
                >
                  <LuCloudUpload className="AddArticle__uploadIcon" />
                  <p className="AddArticle__uploadTitle">
                    Click to upload image
                  </p>
                  <p className="AddArticle__uploadSubtitle">
                    or drag and drop
                  </p>
                  <p className="AddArticle__uploadHint">
                    Supports: JPG, PNG, WEBP (Max 5MB)
                  </p>
                </div>

                {imagePreview && (
                  <div className="AddArticle__previewBox">
                    <img
                      src={imagePreview}
                      alt="Featured preview"
                      className="AddArticle__previewImg"
                    />
                    <button
                      type="button"
                      onClick={handleRemoveImage}
                      className="AddArticle__removeImgBtn"
                      aria-label="Remove featured image"
                      title="Remove image"
                    >
                      <LuX />
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div className="AddArticle__card AddArticle__settingsCard">
              <div className="AddArticle__cardHeader AddArticle__cardHeader--navy">
                <span className="AddArticle__cardBadge AddArticle__cardBadge--light">
                  <LuSlidersHorizontal />
                </span>
                <h2 className="AddArticle__cardTitle AddArticle__cardTitle--light">
                  Article Settings
                </h2>
              </div>

              <div className="AddArticle__cardBody">
                <PremiumDropdown
                  id="AddArticle__status"
                  label="Status"
                  required
                  value={form.status}
                  options={STATUS_OPTIONS}
                  placeholder="Select Status"
                  variant="status"
                  onChange={(value) => {
                    setForm((prev) => ({ ...prev, status: value }));
                    if (feedback) setFeedback(null);
                  }}
                />

                <div className="AddArticle__toggleRow">
                  <div className="AddArticle__toggleMeta">
                    <span className="AddArticle__toggleTitle">
                      Featured Article
                    </span>
                    <span className="AddArticle__toggleDesc">
                      Show this article in featured section
                    </span>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={form.featured}
                    aria-label="Featured Article"
                    onClick={() =>
                      setForm((prev) => ({
                        ...prev,
                        featured: !prev.featured,
                      }))
                    }
                    className={`AddArticle__switch ${
                      form.featured ? "AddArticle__switch--on" : ""
                    }`}
                  >
                    <span className="AddArticle__switchThumb" />
                  </button>
                </div>

                <div className="AddArticle__field">
                  <div className="AddArticle__labelRow">
                    <label
                      htmlFor="AddArticle__metaTitle"
                      className="AddArticle__label"
                    >
                      Meta Title
                    </label>
                    <span className="AddArticle__charCount">
                      {form.metaTitle.length}/70
                    </span>
                  </div>
                  <input
                    id="AddArticle__metaTitle"
                    type="text"
                    maxLength={160}
                    className="AddArticle__input"
                    placeholder="Enter SEO meta title..."
                    value={form.metaTitle}
                    onChange={handleFieldChange("metaTitle")}
                  />
                </div>

                <div className="AddArticle__field">
                  <div className="AddArticle__labelRow">
                    <label
                      htmlFor="AddArticle__metaDesc"
                      className="AddArticle__label"
                    >
                      Meta Description
                    </label>
                    <span className="AddArticle__charCount">
                      {form.metaDescription.length}/160
                    </span>
                  </div>
                  <textarea
                    id="AddArticle__metaDesc"
                    rows={3}
                    maxLength={320}
                    className="AddArticle__textarea"
                    placeholder="Enter SEO meta description..."
                    value={form.metaDescription}
                    onChange={handleFieldChange("metaDescription")}
                  />
                </div>

                <div className="AddArticle__field">
                  <label
                    htmlFor="AddArticle__keywords"
                    className="AddArticle__label"
                  >
                    Meta Keywords
                  </label>
                  <input
                    id="AddArticle__keywords"
                    type="text"
                    className="AddArticle__input"
                    placeholder="Enter keywords (comma separated)..."
                    value={form.metaKeywords}
                    onChange={handleFieldChange("metaKeywords")}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* BOTTOM ACTION BAR */}
        <div className="AddArticle__actionBar">
          <button
            type="button"
            onClick={handleReset}
            disabled={submitting}
            className="AddArticle__btn AddArticle__btn--reset"
          >
            <LuRotateCcw />
            <span>Reset Form</span>
          </button>

          <div className="AddArticle__actionRight">
            <button
              type="button"
              onClick={handleCancel}
              disabled={submitting}
              className="AddArticle__btn AddArticle__btn--cancel"
            >
              <LuX />
              <span>Cancel</span>
            </button>

            <button
              type="submit"
              disabled={submitting || loadingArticle}
              className="AddArticle__btn AddArticle__btn--submit"
            >
              <LuSend />
              <span>
                {submitting
                  ? isEditMode
                    ? "Updating..."
                    : "Publishing..."
                  : isEditMode
                  ? "Update Article"
                  : "Publish Article"}
              </span>
            </button>
          </div>
        </div>
      </form>
    </section>
  );
};

export default AddArticle;