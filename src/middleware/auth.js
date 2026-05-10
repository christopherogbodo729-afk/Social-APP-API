// src/middleware/auth.js
const jwt = require("jsonwebtoken");
const User = require("../models/User");

/**
 * Protects routes — requires a valid JWT.
 * Token can come from: Authorization header (Bearer) or cookie.
 */
const protect = async (req, res, next) => {
  try {
    let token;

    // 1. Check Authorization header
    if (
      req.headers.authorization &&
      req.headers.authorization.startsWith("Bearer ")
    ) {
      token = req.headers.authorization.split(" ")[1];
    }
    // 2. Fall back to cookie (for EJS views)
    else if (req.cookies && req.cookies.token) {
      token = req.cookies.token;
    }

    if (!token) {
      // If request is from browser (view), redirect to login
      if (req.accepts("html")) {
        return res.redirect(
          "/auth/login?error=Please+log+in+to+access+this+page",
        );
      }
      return res
        .status(401)
        .json({ success: false, message: "Not authenticated. Please log in." });
    }

    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select("-password");

    if (!user) {
      return res
        .status(401)
        .json({ success: false, message: "User no longer exists." });
    }

    req.user = user;
    res.locals.user = user; // Available in EJS templates
    next();
  } catch (error) {
    if (req.accepts("html")) {
      return res.redirect(
        "/auth/login?error=Session+expired.+Please+log+in+again",
      );
    }
    return res
      .status(401)
      .json({ success: false, message: "Invalid or expired token." });
  }
};

/**
 * Optionally loads user if token present, but does NOT block the request.
 * Used for routes accessible by both guests and logged-in users.
 */
const optionalAuth = async (req, res, next) => {
  try {
    let token;
    if (
      req.headers.authorization &&
      req.headers.authorization.startsWith("Bearer ")
    ) {
      token = req.headers.authorization.split(" ")[1];
    } else if (req.cookies && req.cookies.token) {
      token = req.cookies.token;
    }

    if (token) {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id).select("-password");
      if (user) {
        req.user = user;
        res.locals.user = user;
      }
    }
  } catch (_) {
    // Silently fail — user is just not authenticated
  }
  next();
};

/**
 * Signs a JWT for the given user ID.
 */
const signToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "1h",
  });
};

module.exports = { protect, optionalAuth, signToken };
