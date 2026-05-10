// src/controllers/userController.js
const User = require("../models/User");
const { asyncHandler } = require("../middleware/errorHandler");

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/users/:id/follow  — Follow a user
// ─────────────────────────────────────────────────────────────────────────────
exports.followUser = asyncHandler(async (req, res) => {
  if (req.params.id === req.user._id.toString()) {
    return res
      .status(400)
      .json({ success: false, message: "You cannot follow yourself." });
  }

  const targetUser = await User.findById(req.params.id);
  if (!targetUser)
    return res.status(404).json({ success: false, message: "User not found." });

  const currentUser = await User.findById(req.user._id);

  const alreadyFollowing = currentUser.following
    .map((id) => id.toString())
    .includes(req.params.id);
  if (alreadyFollowing) {
    return res
      .status(409)
      .json({
        success: false,
        message: "You are already following this user.",
      });
  }

  // Add to current user's following list
  currentUser.following.push(targetUser._id);
  await currentUser.save();

  // Add to target user's followers list
  targetUser.followers.push(currentUser._id);
  await targetUser.save();

  res
    .status(200)
    .json({
      success: true,
      message: `You are now following @${targetUser.username}.`,
    });
});

// ─────────────────────────────────────────────────────────────────────────────
// DELETE /api/users/:id/follow  — Unfollow a user
// ─────────────────────────────────────────────────────────────────────────────
exports.unfollowUser = asyncHandler(async (req, res) => {
  if (req.params.id === req.user._id.toString()) {
    return res
      .status(400)
      .json({ success: false, message: "You cannot unfollow yourself." });
  }

  const targetUser = await User.findById(req.params.id);
  if (!targetUser)
    return res.status(404).json({ success: false, message: "User not found." });

  const currentUser = await User.findById(req.user._id);

  const followingIndex = currentUser.following
    .map((id) => id.toString())
    .indexOf(req.params.id);
  if (followingIndex === -1) {
    return res
      .status(409)
      .json({ success: false, message: "You are not following this user." });
  }

  currentUser.following.splice(followingIndex, 1);
  await currentUser.save();

  const followerIndex = targetUser.followers
    .map((id) => id.toString())
    .indexOf(currentUser._id.toString());
  if (followerIndex !== -1) {
    targetUser.followers.splice(followerIndex, 1);
    await targetUser.save();
  }

  res
    .status(200)
    .json({
      success: true,
      message: `You have unfollowed @${targetUser.username}.`,
    });
});

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/users/me/following  — List users the current user follows
// ─────────────────────────────────────────────────────────────────────────────
exports.getFollowing = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).populate(
    "following",
    "username first_name last_name avatar_url bio",
  );

  res.status(200).json({
    success: true,
    data: { following: user.following, count: user.following.length },
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/users/me/followers  — List users following the current user
// ─────────────────────────────────────────────────────────────────────────────
exports.getFollowers = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).populate(
    "followers",
    "username first_name last_name avatar_url bio",
  );

  res.status(200).json({
    success: true,
    data: { followers: user.followers, count: user.followers.length },
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/users/:username  — Public profile
// ─────────────────────────────────────────────────────────────────────────────
exports.getUserProfile = asyncHandler(async (req, res) => {
  const user = await User.findOne({ username: req.params.username }).select(
    "-password -__v -following -followers",
  );

  if (!user)
    return res.status(404).json({ success: false, message: "User not found." });

  // Get follower/following counts separately to avoid leaking user IDs
  const full = await User.findById(user._id);

  res.status(200).json({
    success: true,
    data: {
      user: {
        ...user.toObject(),
        followers_count: full.followers.length,
        following_count: full.following.length,
      },
    },
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// PATCH /api/users/me  — Update own profile
// ─────────────────────────────────────────────────────────────────────────────
exports.updateProfile = asyncHandler(async (req, res) => {
  const allowedFields = ["first_name", "last_name", "bio", "avatar_url"];
  const updates = {};
  allowedFields.forEach((field) => {
    if (req.body[field] !== undefined) updates[field] = req.body[field];
  });

  const user = await User.findByIdAndUpdate(req.user._id, updates, {
    new: true,
    runValidators: true,
  });

  res.status(200).json({ success: true, data: { user: user.toSafeObject() } });
});
