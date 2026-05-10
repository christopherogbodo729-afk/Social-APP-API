// src/routes/userRoutes.js
const express = require("express");
const router = express.Router();
const userController = require("../controllers/userController");
const { protect } = require("../middleware/auth");

// ─── Auth-required user routes ─────────────────────────────────────────────
// GET /api/users/me/following  — Who I follow
router.get("/me/following", protect, userController.getFollowing);

// GET /api/users/me/followers  — Who follows me
router.get("/me/followers", protect, userController.getFollowers);

// PATCH /api/users/me  — Update my profile
router.patch("/me", protect, userController.updateProfile);

// POST /api/users/:id/follow  — Follow a user
router.post("/:id/follow", protect, userController.followUser);

// DELETE /api/users/:id/follow  — Unfollow a user
router.delete("/:id/follow", protect, userController.unfollowUser);

// ─── Public user routes ───────────────────────────────────────────────────────
// GET /api/users/:username  — Public profile
router.get("/:username", userController.getUserProfile);

// ─── Feed ─────────────────────────────────────────────────────────────────────
const postController = require("../controllers/postController");
router.get("/feed/me", protect, postController.getFeed);

module.exports = router;

