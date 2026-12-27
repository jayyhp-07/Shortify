
const Url = require("../models/Url");
const shortid = require("shortid");
const mongoose = require("mongoose");

// Validate Original URL
const validateOriginalUrl = (value) => {
  if (typeof value !== "string" || !value.trim()) {
    return "Original URL is required";
  }

  const originalUrl = value.trim();

  if (originalUrl.length > 2048) {
    return "URL must be 2048 characters or fewer";
  }

  try {
    const parsed = new URL(originalUrl);

    if (!["http:", "https:"].includes(parsed.protocol)) {
      return "Only HTTP and HTTPS URLs are allowed";
    }

    if (parsed.username || parsed.password) {
      return "URLs containing credentials are not allowed";
    }
  } catch {
    return "Please enter a valid URL";
  }

  return null;
};

// Validate Expiry
const validateExpiry = (value) => {
  if (value === undefined || value === null || value === "") {
    return { error: null, date: null };
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return { error: "Invalid expiry date", date: null };
  }

  if (date <= new Date()) {
    return { error: "Expiry date must be in the future", date: null };
  }

  return { error: null, date };
};

// Create Short URL
const createShortUrl = async (req, res) => {
  try {
    console.log("CREATE SHORT URL FUNCTION CALLED");
  const { originalUrl, title, expiresAt } = req.body;
const customAlias = req.body.customAlias || req.body.alias;
console.log("CUSTOM ALIAS RECEIVED:", customAlias);
    const urlError = validateOriginalUrl(originalUrl);
    if (urlError) {
      return res.status(400).json({ message: urlError });
    }

    const expiry = validateExpiry(expiresAt);
    if (expiry.error) {
      return res.status(400).json({ message: expiry.error });
    }

    if (
      title !== undefined &&
      (typeof title !== "string" || title.length > 100)
    ) {
      return res.status(400).json({
        message: "Title must be 100 characters or fewer",
      });
    }

   let shortCode = shortid.generate();

if (customAlias && customAlias.trim()) {
  const alias = customAlias.trim();

  if (!/^[a-zA-Z0-9_-]{3,30}$/.test(alias)) {
    return res.status(400).json({
      message: "Alias must be 3-30 characters and contain only letters, numbers, hyphens or underscores",
    });
  }

  const existingAlias = await Url.findOne({
    shortCode: alias,
  });

  if (existingAlias) {
    return res.status(409).json({
      message: "This custom alias is already taken",
    });
  }

  shortCode = alias;
}

    const newUrl = await Url.create({
      userId: req.userId,
      originalUrl: originalUrl.trim(),
      shortCode,
      title: typeof title === "string" ? title.trim() : "",
      expiresAt: expiry.date,
    });

    return res.status(201).json({
      id: newUrl._id.toString(),
      originalUrl: newUrl.originalUrl,
      shortUrl: `https://shortify-backend-va7c.onrender.com/api/urls/${shortCode}`,
      alias: shortCode,
      status: "active",
      clicks: newUrl.clicks,
      createdAt: newUrl.createdAt,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: "This alias is already taken",
      });
    }

    return res.status(500).json({
      message: "Server error while creating URL",
    });
  }
};

// Get All URLs
const getAllUrls = async (req, res) => {
  try {
    const urls = await Url.find({
      userId: req.userId,
    }).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: urls.length,
      urls,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Server error while fetching URLs",
    });
  }
};

// Get Single URL
const getUrlById = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid URL ID" });
    }

    const url = await Url.findOne({
      _id: req.params.id,
      userId: req.userId,
    });

    if (!url) {
      return res.status(404).json({ message: "URL not found" });
    }

    return res.status(200).json({
      id: url._id.toString(),
      originalUrl: url.originalUrl,
      shortUrl: `https://shortify-backend-va7c.onrender.com/api/urls/${url.shortCode}`,
      alias: url.shortCode,
      title: url.title,
      expiresAt: url.expiresAt,
      status: url.expiresAt && url.expiresAt <= new Date()
        ? "expired" : "active",
      clicks: url.clicks,
      createdAt: url.createdAt,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Server error while fetching URL",
    });
  }
};

// Update URL
const updateUrl = async (req, res) => {
  try {
    const { originalUrl, title, expiresAt } = req.body;

    const urlError = validateOriginalUrl(originalUrl);
    if (urlError) {
      return res.status(400).json({ message: urlError });
    }

    const expiry = validateExpiry(expiresAt);
    if (expiry.error) {
      return res.status(400).json({ message: expiry.error });
    }

    if (
      title !== undefined &&
      (typeof title !== "string" || title.length > 100)
    ) {
      return res.status(400).json({
        message: "Title must be 100 characters or fewer",
      });
    }

    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid URL ID" });
    }

    const url = await Url.findOne({
      _id: req.params.id,
      userId: req.userId,
    });

    if (!url) {
      return res.status(404).json({ message: "URL not found" });
    }

    url.originalUrl = originalUrl.trim();

    if (title !== undefined) {
      url.title = title.trim();
    }

    url.expiresAt = expiry.date;

    await url.save();

    return res.status(200).json({
      id: url._id.toString(),
      originalUrl: url.originalUrl,
      shortUrl: `https://shortify-backend-va7c.onrender.com/api/urls/${url.shortCode}`,
      alias: url.shortCode,
      title: url.title,
      expiresAt: url.expiresAt,
      status: "active",
      clicks: url.clicks,
      createdAt: url.createdAt,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Server error while updating URL",
    });
  }
};

// Delete URL
const deleteUrl = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid URL ID" });
    }

    const url = await Url.findOne({
      _id: req.params.id,
      userId: req.userId,
    });

    if (!url) {
      return res.status(404).json({ message: "URL not found" });
    }

    await url.deleteOne();

    return res.status(200).json({
      message: "URL deleted successfully",
    });
  } catch (error) {
    return res.status(500).json({
      message: "Server error while deleting URL",
    });
  }
};

// Redirect URL
const redirectUrl = async (req, res) => {
  try {
    const { shortCode } = req.params;

    const url = await Url.findOne({ shortCode });

    if (!url) {
      return res.status(404).json({
        message: "Short URL not found",
      });
    }

    if (url.expiresAt && url.expiresAt <= new Date()) {
      return res.status(410).json({
        message: "This short URL has expired",
      });
    }

    url.clicks += 1;
    await url.save();

    return res.redirect(url.originalUrl);
  } catch (error) {
    return res.status(500).json({
      message: "Server error while redirecting URL",
    });
  }
};

module.exports = {
  createShortUrl,
  getAllUrls,
  getUrlById,
  updateUrl,
  deleteUrl,
  redirectUrl,
};
