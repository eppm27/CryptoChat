// Guards maintenance routes that trigger paid upstream API calls.
// Callers send the ADMIN_TOKEN from the server's environment in the x-admin-token header.
// With no ADMIN_TOKEN configured, the routes are switched off entirely.
const crypto = require("crypto");

const requireAdmin = (req, res, next) => {
  const expected = process.env.ADMIN_TOKEN;
  if (!expected) return res.status(404).json({ message: "Not found" });

  const given = String(req.get("x-admin-token") || "");
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return res.status(401).json({ message: "Unauthorized" });
  }
  next();
};

module.exports = { requireAdmin };
