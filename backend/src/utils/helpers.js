const mongoose = require("mongoose");
const {
  uploadBufferToR2,
  uploadBase64ToR2,
  removeUploadedFile,
} = require("../middleware/upload");

/**
 * Escapes special regex characters in user input to prevent ReDoS / RegExp syntax crashes
 */
const escapeRegex = (text) => {
  if (!text || typeof text !== "string") return "";
  return text.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, "\\$&");
};

/**
 * Validates whether a given string is a valid MongoDB 24-character hexadecimal ObjectId
 */
const isValidObjectId = (id) => {
  return mongoose.isValidObjectId(id);
};

/**
 * Basic email regex validator
 */
const isValidEmail = (email) => {
  if (!email || typeof email !== "string") return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
};

/**
 * Deletes an uploaded object from Cloudflare R2 given its R2 public URL or `/uploads/...` path.
 * Also supports legacy callers passing a bare key or URL.
 */
const safeDeleteUploadFile = (fileUrlOrKey) => {
  if (!fileUrlOrKey || typeof fileUrlOrKey !== "string") return;
  return removeUploadedFile(fileUrlOrKey);
};

/**
 * Uploads a base64 data URL string to Cloudflare R2 in WebP format.
 * Returns the public R2 CDN URL.
 */
const saveBase64Image = async (dataString, moduleName = "general") => {
  if (!dataString || typeof dataString !== "string") return dataString;
  const matches = dataString.match(/^data:([A-Za-z-+/]+);base64,(.+)$/);
  if (!matches || matches.length !== 3) {
    return dataString;
  }

  try {
    return await uploadBase64ToR2(dataString, moduleName);
  } catch (err) {
    console.error("Failed to upload base64 image to R2:", err.message);
    return dataString;
  }
};

/**
 * Resolves an uploaded multer memory file (already uploaded to R2 by middleware,
 * or uploads from buffer if not yet uploaded) and returns its public R2 CDN URL.
 */
const convertFileToWebp = async (fileOrUrl, moduleName = "general") => {
  if (!fileOrUrl) return "";

  if (typeof fileOrUrl === "string") {
    return fileOrUrl;
  }

  if (typeof fileOrUrl === "object") {
    if (fileOrUrl.r2Url) return fileOrUrl.r2Url;
    if (fileOrUrl.url) return fileOrUrl.url;
    if (fileOrUrl.location) return fileOrUrl.location;

    if (fileOrUrl.buffer) {
      const uploaded = await uploadBufferToR2({
        buffer: fileOrUrl.buffer,
        originalname: fileOrUrl.originalname || "image",
        mimetype: fileOrUrl.mimetype || "image/jpeg",
        moduleName,
      });
      fileOrUrl.r2Url = uploaded.url;
      fileOrUrl.r2Key = uploaded.key;
      return uploaded.url;
    }
  }

  return "";
};

module.exports = {
  escapeRegex,
  isValidObjectId,
  isValidEmail,
  safeDeleteUploadFile,
  removeUploadedFile,
  saveBase64Image,
  convertFileToWebp,
};
