// src/routes/postRoutes.js
const express = require("express");
const router = express.Router();
const { body } = require("express-validator");
const postController = require("../controllers/postController");
const { protect, optionalAuth } = require("../middleware/auth");
const validate = require("../middleware/validate");

// ─── Public routes ─────────────────────────────────────────────────────────────
// GET /api/posts  — All published posts
router.get("/", optionalAuth, postController.getAllPublishedPosts);

// GET /api/posts/my-posts  — My posts (auth required, placed BEFORE /:id)
router.get("/my-posts", protect, postController.getMyPosts);

// GET /api/posts/:id  — Single published post
router.get("/:id", optionalAuth, postController.getSinglePost);

// ─── Auth-required routes ──────────────────────────────────────────────────────
// POST /api/posts  — Create a post
router.post(
  "/",
  protect,
  [
    body("title").trim().notEmpty().withMessage("Title is required"),
    body("content").trim().notEmpty().withMessage("Content is required"),
    body("tags").optional().isArray().withMessage("Tags must be an array"),
  ],
  validate,
  postController.createPost,
);

// PATCH /api/posts/:id  — Update post content
router.patch(
  "/:id",
  protect,
  [
    body("title")
      .optional()
      .trim()
      .notEmpty()
      .withMessage("Title cannot be empty"),
    body("content")
      .optional()
      .trim()
      .notEmpty()
      .withMessage("Content cannot be empty"),
  ],
  validate,
  postController.updatePost,
);

// PATCH /api/posts/:id/state  — Change draft/published state
router.patch("/:id/state", protect, postController.updatePostState);

// DELETE /api/posts/:id  — Delete a post
router.delete("/:id", protect, postController.deletePost);

// POST /api/posts/:id/like  — Like a post
router.post("/:id/like", protect, postController.likePost);

// DELETE /api/posts/:id/like  — Unlike a post
router.delete("/:id/like", protect, postController.unlikePost);

module.exports = router;
