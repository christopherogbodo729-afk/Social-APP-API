// // src/routes/viewRoutes.js
// const express = require("express");
// const router = express.Router();
// const viewController = require("../controllers/viewController");
// const postController = require("../controllers/postController");
// const authController = require("../controllers/authController");
// const { protect, optionalAuth } = require("../middleware/auth");

// // ─── Auth Pages ───────────────────────────────────────────────────────────────
// router.get("/auth/login", optionalAuth, viewController.loginPage);
// router.get("/auth/signup", optionalAuth, viewController.signupPage);
// router.post("/auth/signup", authController.signup);
// router.post("/auth/signin", authController.signin);
// router.get("/auth/logout", authController.logout);

// // ─── Post Pages ───────────────────────────────────────────────────────────────
// router.get("/", optionalAuth, viewController.home);
// router.get("/posts", optionalAuth, viewController.home);
// router.get("/posts/new", protect, viewController.newPostForm);
// router.get("/posts/mine", protect, viewController.myPosts);
// router.get("/posts/feed", protect, viewController.myFeed);
// router.get("/posts/:id", optionalAuth, viewController.showPost);
// router.get("/posts/:id/edit", protect, viewController.editPostForm);

// // ─── Post Form Actions (method override for PUT/DELETE from HTML forms) ────────
// router.post("/posts", protect, async (req, res, next) => {
//   req.headers["content-type"] = "application/x-www-form-urlencoded";
//   try {
//     const Post = require("../models/Post");
//     const { title, content, tags } = req.body;
//     const post = await Post.create({
//       title,
//       content,
//       tags: tags ? tags.split(",").map((t) => t.trim()) : [],
//       author: req.user._id,
//       state: "draft",
//     });
//     res.redirect(`/posts/${post._id}`);
//   } catch (err) {
//     next(err);
//   }
// });

// router.post("/posts/:id/update", protect, async (req, res, next) => {
//   try {
//     const Post = require("../models/Post");
//     const post = await Post.findOne({
//       _id: req.params.id,
//       author: req.user._id,
//     });
//     if (!post) return res.redirect("/posts/mine");
//     if (req.body.title) post.title = req.body.title;
//     if (req.body.content) post.content = req.body.content;
//     if (req.body.tags !== undefined) {
//       post.tags = req.body.tags
//         ? req.body.tags.split(",").map((t) => t.trim())
//         : [];
//     }
//     if (req.body.state && ["draft", "published"].includes(req.body.state)) {
//       post.state = req.body.state;
//     }
//     await post.save();
//     res.redirect(`/posts/${post._id}`);
//   } catch (err) {
//     next(err);
//   }
// });

// router.post("/posts/:id/delete", protect, async (req, res, next) => {
//   try {
//     const Post = require("../models/Post");
//     await Post.findOneAndDelete({ _id: req.params.id, author: req.user._id });
//     res.redirect("/posts/mine");
//   } catch (err) {
//     next(err);
//   }
// });

// router.post("/posts/:id/like", protect, async (req, res, next) => {
//   try {
//     const Post = require("../models/Post");
//     const post = await Post.findOne({ _id: req.params.id, state: "published" });
//     if (post) {
//       const userId = req.user._id.toString();
//       const liked = post.likes.map((id) => id.toString()).includes(userId);
//       if (liked) {
//         post.likes = post.likes.filter((id) => id.toString() !== userId);
//       } else {
//         post.likes.push(req.user._id);
//       }
//       post.like_count = post.likes.length;
//       await post.save();
//     }
//     res.redirect(`/posts/${req.params.id}`);
//   } catch (err) {
//     next(err);
//   }
// });

// // ─── User / Profile Pages ─────────────────────────────────────────────────────
// router.get("/profile/:username", optionalAuth, viewController.profile);

// router.post("/users/:id/follow", protect, async (req, res, next) => {
//   try {
//     const User = require("../models/User");
//     const currentUser = await User.findById(req.user._id);
//     const targetUser = await User.findById(req.params.id);
//     if (!targetUser || req.params.id === req.user._id.toString()) {
//       return res.redirect("back");
//     }
//     const alreadyFollowing = currentUser.following
//       .map((id) => id.toString())
//       .includes(req.params.id);
//     if (!alreadyFollowing) {
//       currentUser.following.push(targetUser._id);
//       targetUser.followers.push(currentUser._id);
//       await currentUser.save();
//       await targetUser.save();
//     }
//     res.redirect(`/profile/${targetUser.username}`);
//   } catch (err) {
//     next(err);
//   }
// });

// router.post("/users/:id/unfollow", protect, async (req, res, next) => {
//   try {
//     const User = require("../models/User");
//     const currentUser = await User.findById(req.user._id);
//     const targetUser = await User.findById(req.params.id);
//     if (!targetUser) return res.redirect("back");
//     currentUser.following = currentUser.following.filter(
//       (id) => id.toString() !== req.params.id,
//     );
//     targetUser.followers = targetUser.followers.filter(
//       (id) => id.toString() !== req.user._id.toString(),
//     );
//     await currentUser.save();
//     await targetUser.save();
//     res.redirect(`/profile/${targetUser.username}`);
//   } catch (err) {
//     next(err);
//   }
// });

// module.exports = router;



// src/routes/viewRoutes.js
const express = require('express');
const router = express.Router();
const viewController = require('../controllers/viewController');
const authController = require('../controllers/authController');
const { protect, optionalAuth } = require('../middleware/auth');

// ─── Auth Pages ───────────────────────────────────────────────────────────────
router.get('/auth/login', optionalAuth, viewController.loginPage);
router.get('/auth/signup', optionalAuth, viewController.signupPage);
router.post('/auth/signup', authController.signup);
router.post('/auth/signin', authController.signin);
router.get('/auth/logout', authController.logout);

// ─── Post Pages ───────────────────────────────────────────────────────────────
router.get('/', optionalAuth, viewController.home);
router.get('/posts', optionalAuth, viewController.home);
router.get('/posts/new', protect, viewController.newPostForm);
router.get('/posts/mine', protect, viewController.myPosts);
router.get('/posts/feed', protect, viewController.myFeed);
router.get('/posts/:id', optionalAuth, viewController.showPost);
router.get('/posts/:id/edit', protect, viewController.editPostForm);

// ─── Post Form Actions ────────────────────────────────────────────────────────
router.post('/posts', protect, async (req, res, next) => {
  try {
    const Post = require('../models/Post');
    const { title, content, tags } = req.body;
    const post = await Post.create({
      title,
      content,
      tags: tags ? tags.split(',').map((t) => t.trim()) : [],
      author: req.user._id,
      state: 'draft',
    });
    res.redirect(`/posts/${post._id}`);
  } catch (err) {
    next(err);
  }
});

router.post('/posts/:id/update', protect, async (req, res, next) => {
  try {
    const Post = require('../models/Post');
    const post = await Post.findOne({ _id: req.params.id, author: req.user._id });
    if (!post) return res.redirect('/posts/mine');
    if (req.body.title) post.title = req.body.title;
    if (req.body.content) post.content = req.body.content;
    if (req.body.tags !== undefined) {
      post.tags = req.body.tags ? req.body.tags.split(',').map((t) => t.trim()) : [];
    }
    if (req.body.state && ['draft', 'published'].includes(req.body.state)) {
      post.state = req.body.state;
    }
    await post.save();
    res.redirect(`/posts/${post._id}`);
  } catch (err) {
    next(err);
  }
});

router.post('/posts/:id/delete', protect, async (req, res, next) => {
  try {
    const Post = require('../models/Post');
    await Post.findOneAndDelete({ _id: req.params.id, author: req.user._id });
    res.redirect('/posts/mine');
  } catch (err) {
    next(err);
  }
});

router.post('/posts/:id/like', protect, async (req, res, next) => {
  try {
    const Post = require('../models/Post');
    const post = await Post.findOne({ _id: req.params.id, state: 'published' });
    if (post) {
      const userId = req.user._id.toString();
      const liked = post.likes.map((id) => id.toString()).includes(userId);
      if (liked) {
        post.likes = post.likes.filter((id) => id.toString() !== userId);
      } else {
        post.likes.push(req.user._id);
      }
      post.like_count = post.likes.length;
      await post.save();
    }
    res.redirect(`/posts/${req.params.id}`);
  } catch (err) {
    next(err);
  }
});

// ─── User / Profile Pages ─────────────────────────────────────────────────────
router.get('/profile/:username', optionalAuth, viewController.profile);

router.post('/users/:id/follow', protect, async (req, res, next) => {
  try {
    const User = require('../models/User');
    const currentUser = await User.findById(req.user._id);
    const targetUser = await User.findById(req.params.id);

    // Guard: target must exist and user can't follow themselves
    if (!targetUser || req.params.id === req.user._id.toString()) {
      return res.redirect('/posts');
    }

    const alreadyFollowing = currentUser.following
      .map((id) => id.toString())
      .includes(req.params.id);

    if (!alreadyFollowing) {
      currentUser.following.push(targetUser._id);
      targetUser.followers.push(currentUser._id);
      await currentUser.save();
      await targetUser.save();
    }

    res.redirect(`/profile/${targetUser.username}`);
  } catch (err) {
    next(err);
  }
});

router.post('/users/:id/unfollow', protect, async (req, res, next) => {
  try {
    const User = require('../models/User');
    const currentUser = await User.findById(req.user._id);
    const targetUser = await User.findById(req.params.id);

    if (!targetUser) return res.redirect('/posts');

    currentUser.following = currentUser.following.filter(
      (id) => id.toString() !== req.params.id
    );
    targetUser.followers = targetUser.followers.filter(
      (id) => id.toString() !== req.user._id.toString()
    );

    await currentUser.save();
    await targetUser.save();

    res.redirect(`/profile/${targetUser.username}`);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
