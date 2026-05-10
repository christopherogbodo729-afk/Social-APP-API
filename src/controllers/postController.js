// src/controllers/postController.js
const Post = require("../models/Post");
const User = require("../models/User");
const { asyncHandler } = require("../middleware/errorHandler");

// ─────────────────────────────────────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────────────────────────────────────

const buildPaginationMeta = (total, page, limit) => ({
  total,
  page,
  limit,
  total_pages: Math.ceil(total / limit),
  has_next: page < Math.ceil(total / limit),
  has_prev: page > 1,
});

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/posts  — Public feed (published posts, paginated, searchable)
// ─────────────────────────────────────────────────────────────────────────────
exports.getAllPublishedPosts = asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const limit = Math.max(1, Math.min(100, parseInt(req.query.limit) || 20));
  const skip = (page - 1) * limit;

  // Build query
  const query = { state: "published" };

  // Search by title or tags (text search)
  if (req.query.search) {
    query.$text = { $search: req.query.search };
  }

  // Filter by tags
  if (req.query.tags) {
    const tags = req.query.tags.split(",").map((t) => t.trim().toLowerCase());
    query.tags = { $in: tags };
  }

  // Filter by author username
  let authorFilter = null;
  if (req.query.author) {
    authorFilter = await User.findOne({
      username: req.query.author.toLowerCase(),
    }).select("_id");
    if (authorFilter) {
      query.author = authorFilter._id;
    } else {
      // No such author — return empty
      return res.status(200).json({
        success: true,
        data: { posts: [], pagination: buildPaginationMeta(0, page, limit) },
      });
    }
  }

  // Sorting
  const sortMap = {
    like_count: { like_count: -1 },
    comment_count: { comment_count: -1 },
    timestamp: { createdAt: -1 },
    oldest: { createdAt: 1 },
  };
  const sort = sortMap[req.query.sort] || { createdAt: -1 };

  const [posts, total] = await Promise.all([
    Post.find(query)
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .populate("author", "username first_name last_name avatar_url"),
    Post.countDocuments(query),
  ]);

  res.status(200).json({
    success: true,
    data: {
      posts,
      pagination: buildPaginationMeta(total, page, limit),
    },
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/posts/:id  — Single published post (public)
// ─────────────────────────────────────────────────────────────────────────────
exports.getSinglePost = asyncHandler(async (req, res) => {
  const post = await Post.findOne({
    _id: req.params.id,
    state: "published",
  }).populate("author", "username first_name last_name avatar_url bio");

  if (!post) {
    return res
      .status(404)
      .json({ success: false, message: "Post not found or not published." });
  }

  res.status(200).json({ success: true, data: { post } });
});

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/posts  — Create post (auth required, starts as draft)
// ─────────────────────────────────────────────────────────────────────────────
exports.createPost = asyncHandler(async (req, res) => {
  const { title, content, tags } = req.body;

  const post = await Post.create({
    title,
    content,
    tags: tags || [],
    author: req.user._id,
    state: "draft", // Always starts as draft
  });

  await post.populate("author", "username first_name last_name avatar_url");

  res.status(201).json({ success: true, data: { post } });
});

// ─────────────────────────────────────────────────────────────────────────────
// PATCH /api/posts/:id  — Update post content (owner only)
// ─────────────────────────────────────────────────────────────────────────────
exports.updatePost = asyncHandler(async (req, res) => {
  const post = await Post.findById(req.params.id);

  if (!post)
    return res.status(404).json({ success: false, message: "Post not found." });
  if (post.author.toString() !== req.user._id.toString()) {
    return res
      .status(403)
      .json({ success: false, message: "You can only edit your own posts." });
  }

  const { title, content, tags } = req.body;
  if (title !== undefined) post.title = title;
  if (content !== undefined) post.content = content;
  if (tags !== undefined) post.tags = tags;

  await post.save();
  await post.populate("author", "username first_name last_name avatar_url");

  res.status(200).json({ success: true, data: { post } });
});

// ─────────────────────────────────────────────────────────────────────────────
// PATCH /api/posts/:id/state  — Publish/unpublish post (owner only)
// ─────────────────────────────────────────────────────────────────────────────
exports.updatePostState = asyncHandler(async (req, res) => {
  const post = await Post.findById(req.params.id);

  if (!post)
    return res.status(404).json({ success: false, message: "Post not found." });
  if (post.author.toString() !== req.user._id.toString()) {
    return res
      .status(403)
      .json({
        success: false,
        message: "Only the owner can change post state.",
      });
  }

  const { state } = req.body;
  if (!["draft", "published"].includes(state)) {
    return res
      .status(400)
      .json({
        success: false,
        message: 'State must be "draft" or "published".',
      });
  }

  post.state = state;
  await post.save();

  res.status(200).json({ success: true, data: { post } });
});

// ─────────────────────────────────────────────────────────────────────────────
// DELETE /api/posts/:id  — Delete post (owner only)
// ─────────────────────────────────────────────────────────────────────────────
exports.deletePost = asyncHandler(async (req, res) => {
  const post = await Post.findById(req.params.id);

  if (!post)
    return res.status(404).json({ success: false, message: "Post not found." });
  if (post.author.toString() !== req.user._id.toString()) {
    return res
      .status(403)
      .json({ success: false, message: "You can only delete your own posts." });
  }

  await post.deleteOne();

  res
    .status(200)
    .json({ success: true, message: "Post deleted successfully." });
});

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/posts/my-posts  — Owner's own posts (paginated + filterable)
// ─────────────────────────────────────────────────────────────────────────────
exports.getMyPosts = asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const limit = Math.max(1, Math.min(100, parseInt(req.query.limit) || 20));
  const skip = (page - 1) * limit;

  const query = { author: req.user._id };

  // Filter by state
  if (req.query.state && ["draft", "published"].includes(req.query.state)) {
    query.state = req.query.state;
  }

  const [posts, total] = await Promise.all([
    Post.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Post.countDocuments(query),
  ]);

  res.status(200).json({
    success: true,
    data: {
      posts,
      pagination: buildPaginationMeta(total, page, limit),
    },
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/posts/:id/like  — Like a post (auth required)
// ─────────────────────────────────────────────────────────────────────────────
exports.likePost = asyncHandler(async (req, res) => {
  const post = await Post.findOne({ _id: req.params.id, state: "published" });

  if (!post)
    return res
      .status(404)
      .json({ success: false, message: "Post not found or not published." });

  const userId = req.user._id.toString();
  const alreadyLiked = post.likes.map((id) => id.toString()).includes(userId);

  if (alreadyLiked) {
    return res
      .status(409)
      .json({ success: false, message: "You have already liked this post." });
  }

  post.likes.push(req.user._id);
  post.like_count = post.likes.length;
  await post.save();

  res
    .status(200)
    .json({
      success: true,
      message: "Post liked.",
      data: { like_count: post.like_count },
    });
});

// ─────────────────────────────────────────────────────────────────────────────
// DELETE /api/posts/:id/like  — Unlike a post
// ─────────────────────────────────────────────────────────────────────────────
exports.unlikePost = asyncHandler(async (req, res) => {
  const post = await Post.findOne({ _id: req.params.id, state: "published" });

  if (!post)
    return res
      .status(404)
      .json({ success: false, message: "Post not found or not published." });

  const userId = req.user._id.toString();
  const index = post.likes.map((id) => id.toString()).indexOf(userId);

  if (index === -1) {
    return res
      .status(409)
      .json({ success: false, message: "You have not liked this post." });
  }

  post.likes.splice(index, 1);
  post.like_count = post.likes.length;
  await post.save();

  res
    .status(200)
    .json({
      success: true,
      message: "Post unliked.",
      data: { like_count: post.like_count },
    });
});

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/feed  — Authenticated user's personal feed
// ─────────────────────────────────────────────────────────────────────────────
exports.getFeed = asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const limit = Math.max(1, Math.min(100, parseInt(req.query.limit) || 20));
  const skip = (page - 1) * limit;

  const user = await User.findById(req.user._id);
  const authorIds = [...user.following, user._id]; // Own posts + following

  const query = { author: { $in: authorIds }, state: "published" };

  const [posts, total] = await Promise.all([
    Post.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate("author", "username first_name last_name avatar_url"),
    Post.countDocuments(query),
  ]);

  res.status(200).json({
    success: true,
    data: {
      posts,
      pagination: buildPaginationMeta(total, page, limit),
    },
  });
});
