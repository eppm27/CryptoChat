// Login sessions: a signed token in an httpOnly cookie. The session lasts SESSION_HOURS from the
// last request, not from login, because verifyToken renews the cookie as people use the app.
const jwt = require("jsonwebtoken");

const SESSION_HOURS = Number(process.env.SESSION_HOURS) || 12;
const SESSION_MS = SESSION_HOURS * 60 * 60 * 1000;
const RENEW_AFTER_SECONDS = 10 * 60; // renew at most every 10 minutes

const cookieOptions = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
  maxAge: SESSION_MS,
});

const startSession = (res, userId) => {
  const token = jwt.sign({ userId: String(userId) }, process.env.JWT_SECRET, {
    expiresIn: `${SESSION_HOURS}h`,
  });
  res.cookie("token", token, cookieOptions());
};

const endSession = (res) => {
  const { maxAge, ...clearOptions } = cookieOptions(); // eslint-disable-line no-unused-vars
  res.clearCookie("token", clearOptions);
};

module.exports = { RENEW_AFTER_SECONDS, cookieOptions, startSession, endSession };
