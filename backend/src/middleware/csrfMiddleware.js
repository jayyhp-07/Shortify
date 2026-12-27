
const crypto = require("crypto");

const csrfProtection = (req, res, next) => {
  const cookieToken = req.cookies.csrfToken;
  const headerToken = req.headers["x-csrf-token"];

  if (
    !cookieToken ||
    !headerToken ||
    cookieToken !== headerToken
  ) {
    return res.status(403).json({
      message: "Invalid or missing CSRF token",
    });
  }

  next();
};

module.exports = csrfProtection;
