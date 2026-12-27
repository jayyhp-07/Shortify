
const express = require("express");
const router = express.Router();
const crypto = require("crypto");

const { rateLimit } = require("express-rate-limit");

const {
  signup,
  login,
  getMe,
  logout,
} = require("../controllers/authController");

const authMiddleware = require("../middleware/authMiddleware");
const csrfProtection = require("../middleware/csrfMiddleware");

// Rate Limiter
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message: "Too many authentication attempts. Please try again after 15 minutes.",
  },
});

// Generate CSRF Token
router.get("/csrf", (req, res) => {
  const csrfToken = crypto.randomBytes(32).toString("hex");

  const isProduction = process.env.NODE_ENV === "production";

  res.cookie("csrfToken", csrfToken, {
    httpOnly: false,
    secure: isProduction,
    sameSite: isProduction ? "none" : "lax",
    path: "/",
    maxAge: 60 * 60 * 1000,
  });

  res.json({ csrfToken });
});

// Authentication Routes
router.post("/signup", authLimiter, csrfProtection, signup);
router.post("/login", authLimiter, csrfProtection, login);
router.get("/me", authMiddleware, getMe);
router.post("/logout", csrfProtection, logout);

module.exports = router;
