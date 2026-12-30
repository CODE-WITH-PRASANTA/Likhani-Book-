const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const cookieParser = require("cookie-parser");
const path = require("path");
const multer = require("multer");

const connectDB = require("./src/config/db");

dotenv.config();

const app = express();

const supportRoutes = require("./src/routes/supportRoutes");
const enquiryRoutes = require("./src/routes/enquiryRoutes");
const testimonialRoutes = require("./src/routes/testimonialRoutes");
const profileRoutes = require("./src/routes/profileRoutes");
const bookRoutes = require("./src/routes/bookRoutes");
const bookPostingRoutes = require("./src/routes/bookPostingRoutes");
const blogRoutes = require("./src/routes/blogRoutes");
const articleRoutes = require("./src/routes/articleRoutes");
const commentRoutes = require("./src/routes/commentRoutes");
const categoryRoutes = require("./src/routes/categoryRoutes");
const couponRoutes = require("./src/routes/couponRoutes");
const reviewRoutes = require("./src/routes/reviewRoutes");
const galleryRoutes = require("./src/routes/galleryRoutes");
const authRoutes = require("./src/routes/authRoutes");
const userRoutes = require("./src/routes/userRoutes");
const paymentRoutes = require("./src/routes/paymentRoutes");
const adminRoutes = require("./src/routes/adminRoutes");
const { seedInitialAdmin } = require("./src/controllers/adminAuthController");

/* ==============================
   DATABASE
============================== */

connectDB().then(() => {
  seedInitialAdmin();
});

/* ==============================
   MIDDLEWARE (ENV-Driven CORS)
============================== */

const normalizeOrigin = (url = "") => url.trim().replace(/\/+$/, "");

const envCorsOrigins = (process.env.CORS_ORIGINS || "")
  .split(",")
  .map(normalizeOrigin)
  .filter(Boolean);

const allowedOrigins = Array.from(
  new Set(
    [
      ...envCorsOrigins,
      normalizeOrigin(process.env.CLIENT_URL || ""),
      normalizeOrigin(process.env.ADMIN_URL || ""),
    ].filter(Boolean)
  )
);

const allowAllOrigins = allowedOrigins.includes("*");

const corsOptions = {
  origin: (origin, callback) => {
    if (!origin || allowAllOrigins) {
      return callback(null, true);
    }
    const cleanOrigin = normalizeOrigin(origin);
    if (allowedOrigins.includes(cleanOrigin)) {
      return callback(null, true);
    }
    return callback(new Error(`CORS policy blocked origin: ${origin}`));
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: [
    "Content-Type",
    "Authorization",
    "X-Requested-With",
    "Accept",
    "Origin",
  ],
  optionsSuccessStatus: 204,
};

app.use(cors(corsOptions));
app.options("/{*any}", cors(corsOptions));

app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ extended: true, limit: "50mb" }));
app.use(cookieParser());

/* ==============================
   STATIC UPLOADS
============================== */

app.use("/uploads", express.static(path.join(__dirname, "uploads")));

/* ==============================
   HEALTH CHECK ROUTE
============================== */

app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "Backend API is running successfully",
  });
});

/* ==============================
   API ROUTES
============================== */

app.use("/api/supports", supportRoutes);
app.use("/api/enquiries", enquiryRoutes);
app.use("/api/testimonials", testimonialRoutes);
app.use("/api/testimonial", testimonialRoutes);
app.use("/api/profiles", profileRoutes);
app.use("/api/books", bookRoutes);
app.use("/api/book-posting", bookPostingRoutes);
app.use("/api/book-postings", bookPostingRoutes);
app.use("/api/blogs", blogRoutes);
app.use("/api/articles", articleRoutes);
app.use("/api/comments", commentRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/coupons", couponRoutes);
app.use("/api/coupon", couponRoutes);
app.use("/api/reviews", reviewRoutes);
app.use("/api/gallery", galleryRoutes);
app.use("/api/galleries", galleryRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/admin-users", adminRoutes);
app.use("/api/users", userRoutes);
app.use("/api/payment", paymentRoutes);
app.use("/api/orders", paymentRoutes);

/* ==============================
   404 HANDLER
============================== */

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
});

/* ==============================
   GLOBAL ERROR HANDLER
============================== */

app.use((err, req, res, next) => {
  console.error("Server Error:", err.message);

  // Multer specific errors
  if (err instanceof multer.MulterError) {
    if (err.code === "LIMIT_FILE_SIZE") {
      return res.status(400).json({
        success: false,
        message: "File size exceeds the 10MB limit.",
      });
    }
    return res.status(400).json({
      success: false,
      message: err.message,
    });
  }

  // Multer file filter custom error
  if (err.message && err.message.includes("Invalid file format")) {
    return res.status(400).json({
      success: false,
      message: err.message,
    });
  }

  // Mongoose CastError (invalid ObjectId)
  if (err.name === "CastError") {
    return res.status(400).json({
      success: false,
      message: `Invalid ID format for resource at path '${err.path}'`,
    });
  }

  res.status(err.status || 500).json({
    success: false,
    message: err.message || "Internal Server Error",
  });
});

/* ==============================
   SERVER
============================== */

const PORT = process.env.PORT || 5000;

const server = app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});

module.exports = app;