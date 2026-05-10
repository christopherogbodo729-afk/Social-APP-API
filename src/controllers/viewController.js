// src/controllers/viewController.js
const Post = require("../models/Post");
const User = require("../models/User");
const { asyncHandler } = require("../middleware/errorHandler");

// ─── Home / Feed ─────────────────────────────────────────────────────────────
exports.home = asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const limit = 10;
  const skip = (page - 1) * limit;

  const query = { state: "published" };
  if (req.query.search) query.$text = { $search: req.query.search };
  if (req.query.tags) {
    query.tags = {
      $in: req.query.tags.split(",").map((t) => t.trim().toLowerCase()),
    };
  }

  const sortMap = {
    like_count: { like_count: -1 },
    comment_count: { comment_count: -1 },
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

  res.render("posts/index", {
    title: "Explore Posts",
    posts,
    pagination: {
      page,
      total_pages: Math.ceil(total / limit),
      has_next: page < Math.ceil(total / limit),
      has_prev: page > 1,
    },
    query: req.query,
  });
});

// ─── Single Post ─────────────────────────────────────────────────────────────
exports.showPost = asyncHandler(async (req, res) => {
  const post = await Post.findOne({
    _id: req.params.id,
    state: "published",
  }).populate("author", "username first_name last_name avatar_url bio");

  if (!post) {
    return res
      .status(404)
      .render("error", {
        title: "Not Found",
        statusCode: 404,
        message: "Post not found.",
      });
  }

  const likedByUser = req.user
    ? post.likes.map((id) => id.toString()).includes(req.user._id.toString())
    : false;

  res.render("posts/show", { title: post.title, post, likedByUser });
});

// ─── Create Post Form ─────────────────────────────────────────────────────────
exports.newPostForm = (req, res) => {
  res.render("posts/new", { title: "New Post", error: null });
};

// ─── My Posts ────────────────────────────────────────────────────────────────
exports.myPosts = asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const limit = 10;
  const skip = (page - 1) * limit;

  const query = { author: req.user._id };
  if (req.query.state && ["draft", "published"].includes(req.query.state)) {
    query.state = req.query.state;
  }

  const [posts, total] = await Promise.all([
    Post.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Post.countDocuments(query),
  ]);

  res.render("posts/mine", {
    title: "My Posts",
    posts,
    pagination: {
      page,
      total_pages: Math.ceil(total / limit),
      has_next: page < Math.ceil(total / limit),
      has_prev: page > 1,
    },
    query: req.query,
  });
});

// ─── Edit Post Form ───────────────────────────────────────────────────────────
exports.editPostForm = asyncHandler(async (req, res) => {
  const post = await Post.findOne({ _id: req.params.id, author: req.user._id });
  if (!post) {
    return res
      .status(404)
      .render("error", {
        title: "Not Found",
        statusCode: 404,
        message: "Post not found.",
      });
  }
  res.render("posts/edit", { title: "Edit Post", post, error: null });
});

// ─── Profile ──────────────────────────────────────────────────────────────────
exports.profile = asyncHandler(async (req, res) => {
  const profileUser = await User.findOne({ username: req.params.username });
  if (!profileUser) {
    return res
      .status(404)
      .render("error", {
        title: "Not Found",
        statusCode: 404,
        message: "User not found.",
      });
  }

  const posts = await Post.find({ author: profileUser._id, state: "published" })
    .sort({ createdAt: -1 })
    .limit(10);

  const isFollowing = req.user
    ? (await User.findById(req.user._id)).following
        .map((id) => id.toString())
        .includes(profileUser._id.toString())
    : false;

  const isOwn = req.user
    ? req.user._id.toString() === profileUser._id.toString()
    : false;

  res.render("users/profile", {
    title: `@${profileUser.username}`,
    profileUser,
    posts,
    isFollowing,
    isOwn,
  });
});

// ─── Auth Pages ───────────────────────────────────────────────────────────────
exports.loginPage = (req, res) => {
  if (req.user) return res.redirect("/posts");
  res.render("auth/login", {
    title: "Sign In",
    error: req.query.error || null,
  });
};

exports.signupPage = (req, res) => {
  if (req.user) return res.redirect("/posts");
  res.render("auth/signup", {
    title: "Create Account",
    error: req.query.error || null,
  });
};

// ─── My Feed ─────────────────────────────────────────────────────────────────
exports.myFeed = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  const authorIds = [...user.following, user._id];
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const limit = 10;
  const skip = (page - 1) * limit;

  const query = { author: { $in: authorIds }, state: "published" };
  const [posts, total] = await Promise.all([
    Post.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate("author", "username first_name last_name avatar_url"),
    Post.countDocuments(query),
  ]);

  res.render("posts/feed", {
    title: "My Feed",
    posts,
    pagination: {
      page,
      total_pages: Math.ceil(total / limit),
      has_next: page < Math.ceil(total / limit),
      has_prev: page > 1,
    },
  });
});
