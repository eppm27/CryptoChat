// Login sessions: a signed token in an httpOnly cookie.
// - "Remember me" off: a browser-session cookie (gone when the browser closes) that also expires
//   after SESSION_HOURS without use.
// - "Remember me" on: a cookie that lasts REMEMBER_DAYS from the last use.
// verifyToken renews the cookie as people use the app, so active sessions don't end mid-chat.
const jwt = require("jsonwebtoken");

const SESSION_HOURS = Number(process.env.SESSION_HOURS) || 12;
const REMEMBER_DAYS = 30;
const RENEW_AFTER_SECONDS = 10 * 60; // renew at most every 10 minutes

const cookieOptions = (remember = false) => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
  ...(remember ? { maxAge: REMEMBER_DAYS * 24 * 60 * 60 * 1000 } : {}),
});

const startSession = (res, userId, { remember = false } = {}) => {
  const payload = remember ? { userId: String(userId), rem: true } : { userId: String(userId) };
  const token = jwt.sign(payload, process.env.JWT_SECRET, {
    expiresIn: remember ? `${REMEMBER_DAYS}d` : `${SESSION_HOURS}h`,
  });
  res.cookie("token", token, cookieOptions(remember));
};

const endSession = (res) => res.clearCookie("token", cookieOptions());

module.exports = { RENEW_AFTER_SECONDS, cookieOptions, startSession, endSession };
