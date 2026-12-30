const Article = require("../models/Article");
const {
  escapeRegex,
  isValidObjectId,
  safeDeleteUploadFile,
  convertFileToWebp,
  saveBase64Image,
} = require("../utils/helpers");

const slugify = (text = "") =>
  text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "");

const normalizeStatus = (raw = "Published") => {
  const s = String(raw || "").trim().toLowerCase();
  if (s === "draft") return "Draft";
  if (s === "scheduled") return "Scheduled";
  if (s === "trash") return "Trash";
  return "Published";
};

const parseKeywords = (raw) => {
  if (Array.isArray(raw)) {
    return raw.map((k) => String(k).trim()).filter(Boolean);
  }
  if (typeof raw === "string") {
    const trimmed = raw.trim();
    if (!trimmed) return [];
    if (trimmed.startsWith("[")) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) {
          return parsed.map((k) => String(k).trim()).filter(Boolean);
        }
      } catch (e) {
        // fallback to comma split
      }
    }
    return trimmed
      .split(",")
      .map((k) => k.trim())
      .filter(Boolean);
  }
  return [];
};

// =========================================================
// GET ALL ARTICLES
// =========================================================
exports.getArticles = async (req, res) => {
  try {
    const {
      search = "",
      status = "",
      category = "",
      featured = "",
      fields = "",
      includeContent = "true",
      includeStats = "true",
      page = 1,
      limit = 50,
    } = req.query;

    const query = {};

    if (search && search.trim()) {
      const escaped = escapeRegex(search.trim());
      query.$or = [
        { title: { $regex: escaped, $options: "i" } },
        { shortDescription: { $regex: escaped, $options: "i" } },
        { author: { $regex: escaped, $options: "i" } },
        { category: { $regex: escaped, $options: "i" } },
      ];
    }

    if (status && status !== "All" && status !== "All Status") {
      query.status = normalizeStatus(status);
    }

    if (category && category !== "All" && category !== "All Categories") {
      query.category = category.trim();
    }

    if (featured === "true") query.featured = true;
    if (featured === "false") query.featured = false;

    const pageNum = Math.max(parseInt(page, 10) || 1, 1);
    const limitNum = Math.min(Math.max(parseInt(limit, 10) || 50, 1), 100);
    const skip = (pageNum - 1) * limitNum;

    const isSummaryOnly = fields === "summary" || includeContent === "false";
    const shouldIncludeStats = includeStats !== "false";

    let articleQuery = Article.find(query).sort({ createdAt: -1 }).skip(skip).limit(limitNum);
    if (isSummaryOnly) {
      articleQuery = articleQuery.select("-content");
    }

    const [articles, total, allForStats] = await Promise.all([
      articleQuery.lean(),
      Article.countDocuments(query),
      shouldIncludeStats ? Article.find({}, "status featured views").lean() : Promise.resolve(null),
    ]);

    const stats = allForStats
      ? {
          totalArticles: allForStats.length,
          totalViews: allForStats.reduce((sum, a) => sum + (a.views || 0), 0),
          published: allForStats.filter((a) => a.status === "Published").length,
          draft: allForStats.filter((a) => a.status === "Draft").length,
          scheduled: allForStats.filter((a) => a.status === "Scheduled").length,
          trash: allForStats.filter((a) => a.status === "Trash").length,
          featured: allForStats.filter((a) => a.featured).length,
        }
      : undefined;

    res.status(200).json({
      success: true,
      count: articles.length,
      data: articles,
      stats,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum) || 1,
      },
    });
  } catch (error) {
    console.error("GET ARTICLES ERROR:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// =========================================================
// GET SINGLE ARTICLE BY ID OR SLUG
// =========================================================
exports.getArticleById = async (req, res) => {
  try {
    const { id } = req.params;
    const isEditMode = req.query.edit === "true" || req.query.preview === "true";
    const filter = isValidObjectId(id)
      ? { _id: id }
      : { slug: id.toLowerCase().trim() };

    const article = isEditMode
      ? await Article.findOne(filter).lean()
      : await Article.findOneAndUpdate(filter, { $inc: { views: 1 } }, { new: true }).lean();

    if (!article) {
      return res.status(404).json({ success: false, message: "Article not found" });
    }

    res.status(200).json({ success: true, data: article });
  } catch (error) {
    console.error("GET ARTICLE ERROR:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// =========================================================
// CREATE ARTICLE
// =========================================================
exports.createArticle = async (req, res) => {
  const uploadedFile = req.files?.featuredImage?.[0] || req.files?.image?.[0] || req.file;

  try {
    const {
      title,
      category,
      author,
      shortDescription,
      content,
      status = "Published",
      featured = true,
      metaTitle = "",
      metaDescription = "",
      metaKeywords = [],
      featuredImage: textImage = "",
    } = req.body || {};

    if (!title?.trim() || !category?.trim() || !author?.trim() || !shortDescription?.trim() || !content?.trim()) {
      if (uploadedFile) safeDeleteUploadFile(uploadedFile.r2Url || uploadedFile.r2Key);
      return res.status(400).json({
        success: false,
        message: "Title, category, author, short description, and content are required.",
      });
    }

    let baseSlug = slugify(title);
    if (!baseSlug) baseSlug = `article-${Date.now()}`;
    let uniqueSlug = baseSlug;
    let counter = 1;
    while (await Article.exists({ slug: uniqueSlug })) {
      uniqueSlug = `${baseSlug}-${counter++}`;
    }

    let finalImage = "";
    if (uploadedFile) {
      finalImage = await convertFileToWebp(uploadedFile, "article");
    } else if (textImage && typeof textImage === "string") {
      const trimmed = textImage.trim();
      finalImage = trimmed.startsWith("data:")
        ? await saveBase64Image(trimmed, "article")
        : trimmed;
    }

    const article = await Article.create({
      title: title.trim(),
      slug: uniqueSlug,
      category: category.trim(),
      author: author.trim(),
      shortDescription: shortDescription.trim(),
      content,
      featuredImage: finalImage,
      status: normalizeStatus(status),
      featured: featured === true || featured === "true",
      metaTitle: typeof metaTitle === "string" ? metaTitle.trim() : "",
      metaDescription: typeof metaDescription === "string" ? metaDescription.trim() : "",
      metaKeywords: parseKeywords(metaKeywords),
    });

    res.status(201).json({
      success: true,
      message: "Article created successfully",
      data: article,
    });
  } catch (error) {
    if (uploadedFile) safeDeleteUploadFile(uploadedFile.r2Url || uploadedFile.r2Key);
    console.error("CREATE ARTICLE ERROR:", error);
    res.status(400).json({ success: false, message: error.message });
  }
};

// =========================================================
// UPDATE ARTICLE
// =========================================================
exports.updateArticle = async (req, res) => {
  const uploadedFile = req.files?.featuredImage?.[0] || req.files?.image?.[0] || req.file;

  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      if (uploadedFile) safeDeleteUploadFile(uploadedFile.r2Url || uploadedFile.r2Key);
      return res.status(400).json({ success: false, message: "Invalid article ID format" });
    }

    const existing = await Article.findById(id);
    if (!existing) {
      if (uploadedFile) safeDeleteUploadFile(uploadedFile.r2Url || uploadedFile.r2Key);
      return res.status(404).json({ success: false, message: "Article not found" });
    }

    const body = req.body || {};
    const updateData = {};

    if (body.title !== undefined) {
      const trimmedTitle = body.title.trim();
      if (!trimmedTitle) {
        if (uploadedFile) safeDeleteUploadFile(uploadedFile.r2Url || uploadedFile.r2Key);
        return res.status(400).json({ success: false, message: "Article title cannot be empty." });
      }
      updateData.title = trimmedTitle;
    }

    if (body.category !== undefined) updateData.category = body.category.trim();
    if (body.author !== undefined) updateData.author = body.author.trim();
    if (body.shortDescription !== undefined) updateData.shortDescription = body.shortDescription.trim();
    if (body.content !== undefined) updateData.content = body.content;
    if (body.status !== undefined) updateData.status = normalizeStatus(body.status);
    if (body.featured !== undefined) {
      updateData.featured = body.featured === true || body.featured === "true";
    }
    if (body.metaTitle !== undefined) {
      updateData.metaTitle = typeof body.metaTitle === "string" ? body.metaTitle.trim() : "";
    }
    if (body.metaDescription !== undefined) {
      updateData.metaDescription =
        typeof body.metaDescription === "string" ? body.metaDescription.trim() : "";
    }
    if (body.metaKeywords !== undefined) {
      updateData.metaKeywords = parseKeywords(body.metaKeywords);
    }

    if (uploadedFile) {
      if (existing.featuredImage) safeDeleteUploadFile(existing.featuredImage);
      updateData.featuredImage = await convertFileToWebp(uploadedFile, "article");
    } else if (body.removeImage === "true" || body.removeImage === true) {
      if (existing.featuredImage) safeDeleteUploadFile(existing.featuredImage);
      updateData.featuredImage = "";
    } else if (body.featuredImage && typeof body.featuredImage === "string" && body.featuredImage.startsWith("data:")) {
      if (existing.featuredImage) safeDeleteUploadFile(existing.featuredImage);
      updateData.featuredImage = await saveBase64Image(body.featuredImage, "article");
    }

    const updated = await Article.findByIdAndUpdate(id, updateData, {
      new: true,
      runValidators: true,
    });

    res.status(200).json({
      success: true,
      message: "Article updated successfully",
      data: updated,
    });
  } catch (error) {
    if (uploadedFile) safeDeleteUploadFile(uploadedFile.r2Url || uploadedFile.r2Key);
    console.error("UPDATE ARTICLE ERROR:", error);
    res.status(400).json({ success: false, message: error.message });
  }
};

// =========================================================
// TOGGLE ARTICLE STATUS
// =========================================================
exports.toggleArticleStatus = async (req, res) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: "Invalid article ID format" });
    }

    const article = await Article.findById(id);
    if (!article) {
      return res.status(404).json({ success: false, message: "Article not found" });
    }

    const nextStatus = req.body?.status
      ? normalizeStatus(req.body.status)
      : article.status === "Published"
      ? "Draft"
      : "Published";

    article.status = nextStatus;
    await article.save();

    res.status(200).json({
      success: true,
      message: `Article status set to ${nextStatus}`,
      data: article,
    });
  } catch (error) {
    console.error("TOGGLE ARTICLE STATUS ERROR:", error);
    res.status(400).json({ success: false, message: error.message });
  }
};

// =========================================================
// DELETE ARTICLE
// =========================================================
exports.deleteArticle = async (req, res) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: "Invalid article ID format" });
    }

    const article = await Article.findById(id);
    if (!article) {
      return res.status(404).json({ success: false, message: "Article not found" });
    }

    if (article.featuredImage) {
      safeDeleteUploadFile(article.featuredImage);
    }

    await article.deleteOne();

    res.status(200).json({
      success: true,
      message: "Article deleted successfully",
    });
  } catch (error) {
    console.error("DELETE ARTICLE ERROR:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// =========================================================
// GET ARTICLE CATEGORIES WITH COUNTS
// =========================================================
exports.getArticleCategories = async (req, res) => {
  try {
    const grouped = await Article.aggregate([
      { $match: { status: "Published" } },
      { $group: { _id: "$category", count: { $sum: 1 } } },
      { $sort: { count: -1, _id: 1 } },
    ]);

    const data = grouped
      .filter((g) => g._id)
      .map((g) => ({ category: g._id, count: g.count }));

    res.status(200).json({ success: true, data });
  } catch (error) {
    console.error("GET ARTICLE CATEGORIES ERROR:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// =========================================================
// SERVE OPEN GRAPH META HTML FOR SOCIAL SHARE CRAWLERS
// (WhatsApp, Facebook, LinkedIn, X/Twitter)
// =========================================================
exports.shareArticleMeta = async (req, res) => {
  try {
    const { slug } = req.params;
    const article = isValidObjectId(slug)
      ? await Article.findById(slug).lean()
      : await Article.findOne({ slug: String(slug || "").toLowerCase().trim() }).lean();

    const clientBase = (process.env.CLIENT_URL || "http://localhost:5173").replace(/\/+$/, "");

    if (!article) {
      return res.redirect(`${clientBase}/article`);
    }

    const r2Base = (process.env.R2_PUBLIC_URL || "").replace(/\/+$/, "");
    let imageUrl = article.featuredImage || "";
    if (imageUrl && !imageUrl.startsWith("http") && r2Base) {
      imageUrl = `${r2Base}${imageUrl.startsWith("/") ? "" : "/"}${imageUrl}`;
    }
    if (!imageUrl) {
      imageUrl = `${r2Base || clientBase}/assets/06.webp`;
    }

    const escapeHtml = (str = "") =>
      String(str)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");

    const title = escapeHtml(article.metaTitle || article.title || "Lekhani Article");
    const description = escapeHtml(
      article.metaDescription || article.shortDescription || "Read the latest article on Lekhani Books."
    );
    const targetUrl = `${clientBase}/article/${encodeURIComponent(article.slug || article._id)}`;
    const safeImage = escapeHtml(imageUrl);
    const safeTarget = escapeHtml(targetUrl);

    res.setHeader("Content-Type", "text/html; charset=utf-8");
    return res.status(200).send(`<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${title}</title>
  <meta name="description" content="${description}" />
  <meta property="og:type" content="article" />
  <meta property="og:site_name" content="Lekhani Books" />
  <meta property="og:title" content="${title}" />
  <meta property="og:description" content="${description}" />
  <meta property="og:image" content="${safeImage}" />
  <meta property="og:url" content="${safeTarget}" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${title}" />
  <meta name="twitter:description" content="${description}" />
  <meta name="twitter:image" content="${safeImage}" />
  <meta http-equiv="refresh" content="0;url=${safeTarget}" />
</head>
<body>
  <script>window.location.replace(${JSON.stringify(targetUrl)});</script>
  <p>Redirecting to <a href="${safeTarget}">${title}</a>...</p>
</body>
</html>`);
  } catch (error) {
    console.error("SHARE ARTICLE META ERROR:", error);
    res.status(500).send("Error loading article share metadata");
  }
};
