// src/app.js
require("dotenv").config();
const express = require("express");
const path = require("path");
const morgan = require("morgan");
const cookieParser = require("cookie-parser");

const connectDB = require("./src/config/database");
const { errorHandler } = require("./src/middleware/errorHandler");
const { optionalAuth } = require("./src/middleware/auth");

// ─── Import Routes ────────────────────────────────────────────────────────────
const authRoutes = require("./src/routes/authRoutes");
const postRoutes = require("./src/routes/postRoutes");
const userRoutes = require("./src/routes/userRoutes");
const viewRoutes = require("./src/routes/viewRoutes");

const app = express();

// ─── View Engine ──────────────────────────────────────────────────────────────
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

// ─── Middleware ───────────────────────────────────────────────────────────────
if (process.env.NODE_ENV !== "test") {
  app.use(morgan("dev"));
}
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(express.static(path.join(__dirname, "public")));

// Make user available in all EJS templates via optionalAuth
app.use(optionalAuth);

// Initialize res.locals defaults so EJS templates can always check locals.user safely
app.use((req, res, next) => {
  if (!res.locals.user) res.locals.user = null;
  next();
});

// ─── API Routes ───────────────────────────────────────────────────────────────
app.use("/api/auth", authRoutes);
app.use("/api/posts", postRoutes);
app.use("/api/users", userRoutes);

// ─── View Routes (EJS) ────────────────────────────────────────────────────────
app.use("/", viewRoutes);

// ─── 404 Handler ─────────────────────────────────────────────────────────────
app.use((req, res) => {
  if (req.path.startsWith("/api/")) {
    return res
      .status(404)
      .json({ success: false, message: "Route not found." });
  }
  res
    .status(404)
    .render("error", {
      title: "Not Found",
      statusCode: 404,
      message: "Page not found.",
    });
});

// ─── Global Error Handler ─────────────────────────────────────────────────────
app.use(errorHandler);

// ─── Connect DB & Start Server ────────────────────────────────────────────────
if (process.env.NODE_ENV !== "test") {
  connectDB().then(() => {
    const PORT = process.env.PORT || 3000;
    app.listen(PORT, () => {
      console.log(`🚀 Threadline running at http://localhost:${PORT}`);
      console.log(`📡 API available at http://localhost:${PORT}/api`);
    });
  });
}

module.exports = app;
