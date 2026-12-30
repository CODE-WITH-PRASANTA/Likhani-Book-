const { createR2FieldsUpload } = require("./upload");

module.exports = createR2FieldsUpload([
  { name: "logo", maxCount: 1 },
  { name: "profileImage", maxCount: 1 },
  { name: "featuredImage", maxCount: 1 },
  { name: "avatarFile", maxCount: 1 },
  { name: "avatar", maxCount: 1 },
  { name: "image", maxCount: 1 },
  { name: "images", maxCount: 10 },
  { name: "document", maxCount: 1 },
  { name: "pdf", maxCount: 1 },
]);
