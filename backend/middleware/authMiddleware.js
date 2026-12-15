// Checks the login token and renews it while the session is in use.
const jwt = require("jsonwebtoken");
const { RENEW_AFTER_SECONDS, startSession } = require("../utils/session");

const verifyToken = (req, res, next) => {
  const cookieToken = req.cookies?.token;
  const headerToken = req.headers.authorization?.split(" ")[1];
  const token = cookieToken || headerToken;

  if (!token) {
    return res.status(401).json({ message: "Please log in" });
  }

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return res.status(401).json({ message: "Your session has ended. Please log in again." });
  }

  req.user = { _id: decoded.userId };
  if (cookieToken && Date.now() / 1000 - decoded.iat > RENEW_AFTER_SECONDS) {
    startSession(res, decoded.userId, { remember: Boolean(decoded.rem) });
  }
  next();
};

module.exports = { verifyToken };
