const mongoose = require("mongoose");

const articleSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Article title is required"],
      trim: true,
      maxlength: [250, "Title cannot exceed 250 characters"],
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    category: {
      type: String,
      required: [true, "Category is required"],
      trim: true,
      index: true,
    },
    author: {
      type: String,
      required: [true, "Author name is required"],
      trim: true,
      maxlength: [120, "Author name cannot exceed 120 characters"],
    },
    shortDescription: {
      type: String,
      required: [true, "Short description is required"],
      trim: true,
      maxlength: [500, "Short description cannot exceed 500 characters"],
    },
    content: {
      type: String,
      required: [true, "Article content is required"],
    },
    featuredImage: {
      type: String,
      default: "",
    },
    status: {
      type: String,
      enum: ["Published", "Draft", "Scheduled", "Trash"],
      default: "Published",
      index: true,
    },
    featured: {
      type: Boolean,
      default: true,
      index: true,
    },
    metaTitle: {
      type: String,
      trim: true,
      default: "",
      maxlength: [160, "Meta title cannot exceed 160 characters"],
    },
    metaDescription: {
      type: String,
      trim: true,
      default: "",
      maxlength: [320, "Meta description cannot exceed 320 characters"],
    },
    metaKeywords: {
      type: [String],
      default: [],
    },
    views: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: true,
  }
);

articleSchema.index({ createdAt: -1 });
articleSchema.index({ status: 1, createdAt: -1 });
articleSchema.index({ status: 1, category: 1, createdAt: -1 });
articleSchema.index({ title: "text", shortDescription: "text", author: "text" });

module.exports = mongoose.model("Article", articleSchema);
