// src/controllers/authController.js
const User = require("../models/User");
const { signToken } = require("../middleware/auth");
const { asyncHandler } = require("../middleware/errorHandler");

// Helper: send token in both JSON and cookie
const sendAuthResponse = (user, statusCode, req, res) => {
  const token = signToken(user._id);
  const cookieOptions = {
    expires: new Date(Date.now() + 60 * 60 * 1000), // 1 hour
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
  };

  res.cookie("token", token, cookieOptions);

  // API callers get JSON
  if (
    req.headers["content-type"] === "application/json" ||
    req.path.startsWith("/api/")
  ) {
    return res.status(statusCode).json({
      success: true,
      token,
      data: { user: user.toSafeObject() },
    });
  }

  // View callers get redirected
  res.redirect("/posts");
};

// ─────────────────────────────────────────────
// POST /api/auth/signup   |   POST /auth/signup
// ─────────────────────────────────────────────
exports.signup = asyncHandler(async (req, res) => {
  const { first_name, last_name, username, email, password, bio } = req.body;

  const user = await User.create({
    first_name,
    last_name,
    username,
    email,
    password,
    bio,
  });
  sendAuthResponse(user, 201, req, res);
});

// ─────────────────────────────────────────────
// POST /api/auth/signin   |   POST /auth/signin
// ─────────────────────────────────────────────
exports.signin = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res
      .status(400)
      .json({ success: false, message: "Email and password are required." });
  }

  const user = await User.findOne({ email }).select("+password");
  if (!user || !(await user.comparePassword(password))) {
    // For EJS view, redirect with error
    if (req.accepts("html") && !req.path.startsWith("/api/")) {
      return res.redirect("/auth/login?error=Invalid+email+or+password");
    }
    return res
      .status(401)
      .json({ success: false, message: "Invalid email or password." });
  }

  sendAuthResponse(user, 200, req, res);
});

// ─────────────────────────────────────────────
// POST /api/auth/logout   |   GET /auth/logout
// ─────────────────────────────────────────────
exports.logout = asyncHandler(async (req, res) => {
  res.cookie("token", "loggedout", {
    expires: new Date(Date.now() + 1000),
    httpOnly: true,
  });

  if (req.accepts("html") && !req.path.startsWith("/api/")) {
    return res.redirect("/auth/login");
  }
  res.status(200).json({ success: true, message: "Logged out successfully." });
});

// ─────────────────────────────────────────────
// GET /api/auth/me
// ─────────────────────────────────────────────
exports.getMe = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  res.status(200).json({ success: true, data: { user: user.toSafeObject() } });
});
