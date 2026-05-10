// src/routes/authRoutes.js
const express = require("express");
const router = express.Router();
const { body } = require("express-validator");
const authController = require("../controllers/authController");
const { protect } = require("../middleware/auth");
const validate = require("../middleware/validate");

// ─── Signup ───────────────────────────────────────────────────────────────────
router.post(
  "/signup",
  [
    body("first_name").trim().notEmpty().withMessage("First name is required"),
    body("last_name").trim().notEmpty().withMessage("Last name is required"),
    body("username")
      .trim()
      .notEmpty()
      .isLength({ min: 3, max: 30 })
      .withMessage("Username must be 3–30 characters")
      .matches(/^[a-zA-Z0-9_]+$/)
      .withMessage(
        "Username can only contain letters, numbers and underscores",
      ),
    body("email")
      .isEmail()
      .normalizeEmail()
      .withMessage("Valid email is required"),
    body("password")
      .isLength({ min: 6 })
      .withMessage("Password must be at least 6 characters"),
  ],
  validate,
  authController.signup,
);

// ─── Signin ───────────────────────────────────────────────────────────────────
router.post(
  "/signin",
  [
    body("email")
      .isEmail()
      .normalizeEmail()
      .withMessage("Valid email is required"),
    body("password").notEmpty().withMessage("Password is required"),
  ],
  validate,
  authController.signin,
);

// ─── Logout ───────────────────────────────────────────────────────────────────
router.post("/logout", authController.logout);

// ─── Get Current User ─────────────────────────────────────────────────────────
router.get("/me", protect, authController.getMe);

module.exports = router;
