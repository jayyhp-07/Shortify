
const express = require("express");
const router = express.Router();

const authMiddleware = require("../middleware/authMiddleware");
const csrfProtection = require("../middleware/csrfMiddleware");

const {
  createShortUrl,
  getAllUrls,
  getUrlById,
  updateUrl,
  deleteUrl,
  redirectUrl,
} = require("../controllers/urlController");

// Protected routes
router.post("/shorten", authMiddleware, csrfProtection, createShortUrl);
router.get("/all", authMiddleware, getAllUrls);
router.get("/id/:id", authMiddleware, getUrlById);
router.patch("/id/:id", authMiddleware, csrfProtection, updateUrl);
router.delete("/id/:id", authMiddleware, csrfProtection, deleteUrl);

// Public redirect route
router.get("/:shortCode", redirectUrl);

module.exports = router;
