const multer = require("multer");
const path = require("path");
const sharp = require("sharp");
const { S3Client, PutObjectCommand, DeleteObjectCommand } = require("@aws-sdk/client-s3");

let s3ClientInstance = null;

const getR2Config = () => {
  const accountId = (process.env.R2_ACCOUNT_ID || "").trim();
  const accessKeyId = (process.env.R2_ACCESS_KEY_ID || "").trim();
  const secretAccessKey = (process.env.R2_SECRET_ACCESS_KEY || "").trim();
  const bucket = (process.env.R2_BUCKET || "").trim();
  const publicUrl = (process.env.R2_PUBLIC_URL || "").trim().replace(/\/+$/, "");

  return { accountId, accessKeyId, secretAccessKey, bucket, publicUrl };
};

const getS3Client = () => {
  if (s3ClientInstance) return s3ClientInstance;
  const { accountId, accessKeyId, secretAccessKey } = getR2Config();
  if (!accountId || !accessKeyId || !secretAccessKey) {
    throw new Error("Cloudflare R2 credentials are missing in environment variables.");
  }

  s3ClientInstance = new S3Client({
    region: "auto",
    endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId,
      secretAccessKey,
    },
  });

  return s3ClientInstance;
};

/**
 * Sanitizes original filename into URL-safe lowercase slug without extension.
 */
const sanitizeFileName = (originalName = "file") => {
  const baseName = path.basename(originalName, path.extname(originalName));
  const safe = baseName
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return safe || "file";
};

const MODULE_FOLDER_MAP = {
  "book-posting": "book",
  "book-postings": "book",
  books: "book",
  book: "book",
  gallery: "gallery",
  galleries: "gallery",
  blogs: "blog",
  blog: "blog",
  testimonials: "testimonial",
  testimonial: "testimonial",
  profiles: "profile",
  profile: "profile",
  admin: "admin",
  "admin-users": "admin",
  articles: "article",
  article: "article",
};

/**
 * Resolves canonical module folder name from Express request URL or explicit module name
 * (e.g., "book-posting" -> "book", "gallery" -> "gallery", "blogs" -> "blog").
 */
const resolveModuleName = (req, explicitModule = "") => {
  if (explicitModule) {
    const clean = explicitModule.toLowerCase().replace(/[^a-z0-9-_]/g, "");
    return MODULE_FOLDER_MAP[clean] || clean || "general";
  }
  const urlPath = (req?.baseUrl || req?.originalUrl || "").split("?")[0];
  const segments = urlPath.split("/").filter(Boolean);
  let rawModule = "";
  if (segments.length >= 2 && segments[0] === "api") {
    rawModule = segments[1];
  } else if (segments.length >= 1) {
    rawModule = segments[0];
  }
  const clean = rawModule.toLowerCase().replace(/[^a-z0-9-_]/g, "");
  return MODULE_FOLDER_MAP[clean] || clean || "general";
};

const ALLOWED_IMAGE_MIME = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/svg+xml",
]);

const ALLOWED_DOC_MIME = new Set(["application/pdf"]);

const fileFilter = (req, file, cb) => {
  if (ALLOWED_IMAGE_MIME.has(file.mimetype) || ALLOWED_DOC_MIME.has(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error("Invalid file format. Only JPG, PNG, WEBP, GIF, SVG, and PDF allowed."));
  }
};

// Pure in-memory storage: never writes to local disk
const multerMemory = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
  fileFilter,
});

/**
 * Processes a single multer memory file (image -> WebP via sharp, PDF/SVG -> raw buffer)
 * and uploads it directly to Cloudflare R2.
 */
const uploadBufferToR2 = async ({ buffer, originalname, mimetype, moduleName = "general" }) => {
  const { bucket, publicUrl } = getR2Config();
  if (!bucket || !publicUrl) {
    throw new Error("R2_BUCKET or R2_PUBLIC_URL is missing in environment variables.");
  }

  const client = getS3Client();
  const safeModule = resolveModuleName(null, moduleName);
  const safeName = sanitizeFileName(originalname);
  const timestamp = `${Date.now()}-${Math.round(Math.random() * 1e6)}`;

  let outputBuffer = buffer;
  let contentType = mimetype;
  let ext = ".webp";

  if (mimetype === "application/pdf") {
    ext = ".pdf";
    contentType = "application/pdf";
  } else if (mimetype === "image/svg+xml") {
    ext = ".svg";
    contentType = "image/svg+xml";
  } else {
    // Convert JPG, PNG, WebP, GIF to optimized WebP in memory
    outputBuffer = await sharp(buffer)
      .rotate()
      .resize({ width: 1600, withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer();
    ext = ".webp";
    contentType = "image/webp";
  }

  const filename = `${timestamp}-${safeName}${ext}`;
  const key = `uploads/${safeModule}/${filename}`;

  await client.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: outputBuffer,
      ContentType: contentType,
      CacheControl: "public, max-age=31536000, immutable",
    })
  );

  const url = `${publicUrl}/${key}`;
  return { key, url, filename, contentType, size: outputBuffer.length };
};

/**
 * Uploads a base64 data URL image to Cloudflare R2 as WebP.
 */
const uploadBase64ToR2 = async (dataString, moduleName = "general") => {
  if (!dataString || typeof dataString !== "string") return dataString;
  const matches = dataString.match(/^data:([A-Za-z-+/]+);base64,(.+)$/);
  if (!matches || matches.length !== 3) {
    return dataString;
  }

  const mime = matches[1];
  const buffer = Buffer.from(matches[2], "base64");
  const { url } = await uploadBufferToR2({
    buffer,
    originalname: "image",
    mimetype: mime,
    moduleName,
  });
  return url;
};

/**
 * Extracts the R2 object key (`uploads/...`) from a full R2 URL or `/uploads/...` path.
 */
const extractR2Key = (fileUrl) => {
  if (!fileUrl || typeof fileUrl !== "string") return "";
  const trimmed = fileUrl.trim();
  if (!trimmed || trimmed.startsWith("data:") || trimmed.startsWith("blob:")) return "";

  const { publicUrl } = getR2Config();
  if (publicUrl && trimmed.startsWith(publicUrl)) {
    return trimmed.slice(publicUrl.length).replace(/^\/+/, "");
  }

  const uploadsIndex = trimmed.indexOf("/uploads/");
  if (uploadsIndex !== -1) {
    return trimmed.slice(uploadsIndex + 1); // strips leading '/' -> 'uploads/...'
  }

  if (trimmed.startsWith("uploads/")) {
    return trimmed;
  }

  return "";
};

/**
 * Deletes an uploaded object from Cloudflare R2 given its public R2 URL or `/uploads/...` path.
 */
const removeUploadedFile = async (fileUrl) => {
  try {
    const key = extractR2Key(fileUrl);
    if (!key) return false;

    const { bucket } = getR2Config();
    if (!bucket) return false;

    const client = getS3Client();
    await client.send(
      new DeleteObjectCommand({
        Bucket: bucket,
        Key: key,
      })
    );
    return true;
  } catch (err) {
    console.error("R2 DeleteObject error:", err.message);
    return false;
  }
};

/**
 * Express middleware that parses multipart fields into memory, converts images to WebP via sharp,
 * uploads all files to Cloudflare R2, and attaches `r2Url`, `r2Key`, `url`, and `filename` on each file.
 */
const createR2FieldsUpload = (fieldsConfig) => {
  const multerMiddleware = multerMemory.fields(fieldsConfig);

  return (req, res, next) => {
    multerMiddleware(req, res, async (err) => {
      if (err) return next(err);

      try {
        const moduleName = resolveModuleName(req);

        if (req.file) {
          const uploaded = await uploadBufferToR2({
            buffer: req.file.buffer,
            originalname: req.file.originalname,
            mimetype: req.file.mimetype,
            moduleName,
          });
          req.file.r2Url = uploaded.url;
          req.file.r2Key = uploaded.key;
          req.file.url = uploaded.url;
          req.file.location = uploaded.url;
          req.file.filename = uploaded.filename;
          req.file.size = uploaded.size;
        }

        if (req.files && typeof req.files === "object") {
          const fieldNames = Object.keys(req.files);
          await Promise.all(
            fieldNames.map(async (fieldName) => {
              const fileList = Array.isArray(req.files[fieldName]) ? req.files[fieldName] : [];
              await Promise.all(
                fileList.map(async (file) => {
                  const uploaded = await uploadBufferToR2({
                    buffer: file.buffer,
                    originalname: file.originalname,
                    mimetype: file.mimetype,
                    moduleName,
                  });
                  file.r2Url = uploaded.url;
                  file.r2Key = uploaded.key;
                  file.url = uploaded.url;
                  file.location = uploaded.url;
                  file.filename = uploaded.filename;
                  file.size = uploaded.size;
                })
              );
            })
          );
        }

        next();
      } catch (uploadErr) {
        console.error("R2 Upload Middleware Error:", uploadErr);
        next(uploadErr);
      }
    });
  };
};

module.exports = {
  multerMemory,
  createR2FieldsUpload,
  uploadBufferToR2,
  uploadBase64ToR2,
  removeUploadedFile,
  extractR2Key,
  getR2Config,
  getS3Client,
};
