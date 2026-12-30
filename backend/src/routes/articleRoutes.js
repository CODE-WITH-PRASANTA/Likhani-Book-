const express = require("express");
const router = express.Router();
const articleController = require("../controllers/articleController");
const upload = require("../middleware/multer");

router.get("/categories", articleController.getArticleCategories);
router.get("/share/:slug", articleController.shareArticleMeta);

router
  .route("/")
  .get(articleController.getArticles)
  .post(upload, articleController.createArticle);

router
  .route("/:id")
  .get(articleController.getArticleById)
  .put(upload, articleController.updateArticle)
  .delete(articleController.deleteArticle);

router.patch("/:id/status", articleController.toggleArticleStatus);

module.exports = router;
