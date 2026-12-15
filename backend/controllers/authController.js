const jwt = require("jsonwebtoken");
const User = require("../dbSchema/userSchema");
const {
  transporter,
  getPasswordResetURL,
  resetPasswordTemplate,
} = require("../services/emailService");
const bcrypt = require("bcryptjs");
const crypto = require("crypto");

const cookieOptions = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
  maxAge: 3600000,
});

const isValidEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
const normalizeEmail = (email) => String(email || "").trim().toLowerCase();

// Register Controller
const register = async (req, res) => {
  try {
    const { firstName, lastName, password } = req.body;
    const email = normalizeEmail(req.body.email);

    if (!firstName || !lastName || !email || !password) {
      return res.status(400).json({ message: "All input is required" });
    }
    if (!isValidEmail(email) || password.length < 8) {
      return res.status(400).json({
        message: "Enter a valid email and a password of at least 8 characters",
      });
    }

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: "User already exists" });
    }

    // Create new user
    const user = new User({ firstName, lastName, email, password });
    await user.save();

    // Generate JWT token
    const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET, {
      expiresIn: "1h",
    });

    res.cookie("token", token, cookieOptions());
    res.status(201).json({ message: "Registration successful" });
  } catch (error) {
    console.error("Error:", error);
    res.status(500).json({ message: "Something went wrong" });
  }
};

// Login Controller
const login = async (req, res) => {
  try {
    const { password } = req.body;
    const email = normalizeEmail(req.body.email);

    // Check inputs
    if (!(email && password)) {
      return res.status(400).json({ message: "All input is required" });
    }

    // Find user by email
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ message: "Invalid credentials" });
    }

    // Compare passwords
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(400).json({ message: "Invalid credentials" });
    }

    // Generate JWT token
    const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET, {
      expiresIn: "1h",
    });

    res.cookie("token", token, cookieOptions());

    res.status(200).json({ message: "Login successful" });
  } catch (error) {
    console.error("Error:", error);
    res.status(500).json({ message: "Something went wrong" });
  }
};

// Logout controller
const logout = (req, res) => {
  const { maxAge, ...clearOptions } = cookieOptions();
  res.clearCookie("token", clearOptions);
  res.json({ message: "Logged out successfully" });
};

//// Password reset controllers ////

// Generate reset token, save to user
const generateResetToken = async (req, res) => {
  try {
    const email = normalizeEmail(req.body.email);
    // Find user by email
    // Same answer whether or not the email has an account, so the form can't be used
    // to find out who is registered.
    const sent = { message: "If that email has an account, a reset link is on its way" };
    if (!isValidEmail(email)) {
      return res.status(400).json({ message: "Enter a valid email" });
    }
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(200).json(sent);
    }

    // Generate token
    const token = crypto.randomBytes(32).toString("hex");
    const hashedToken = await bcrypt.hash(token, 10);

    // Set token and expiry (1 hour from now)
    user.resetPasswordToken = hashedToken;
    user.resetPasswordExpires = Date.now() + 3600000; // 1 hour
    await user.save();

    // Send email
    const resetURL = getPasswordResetURL(user, token);
    const emailTemplate = resetPasswordTemplate(user, resetURL);

    await transporter.sendMail(emailTemplate);

    res.status(200).json(sent);
  } catch (error) {
    console.error("Email send error:", error);
    res.status(500).json({ message: "Error sending reset email" });
  }
};

// Verify token and allow password reset
const verifyResetToken = async (req, res) => {
  try {
    const { userId, token } = req.params;
    const user = await User.findOne({
      _id: userId,
      resetPasswordExpires: { $gt: Date.now() },
    });

    if (!user) {
      return res
        .status(400)
        .json({ message: "Password reset token is invalid or has expired" });
    }

    const isValid = await bcrypt.compare(token, user.resetPasswordToken);
    if (!isValid) {
      return res
        .status(400)
        .json({ message: "Password reset token is invalid or has expired" });
    }

    res.status(200).json({ message: "Token verified", userId });
  } catch (error) {
    console.error("Verify reset token error:", error);
    res.status(500).json({ message: "Error verifying token" });
  }
};

// Update password
const updatePassword = async (req, res) => {
  try {
    const { userId, token, password } = req.body;

    if (!userId || !token || !password) {
      return res.status(400).json({ message: "All input is required" });
    }
    if (String(password).length < 8) {
      return res.status(400).json({ message: "Use a password of at least 8 characters" });
    }

    const user = await User.findOne({
      _id: userId,
      resetPasswordToken: { $exists: true },
      resetPasswordExpires: { $gt: Date.now() },
    });

    if (!user) {
      return res.status(400).json({
        message: "Password reset token is invalid or has expired",
      });
    }

    // 2. Verify token matches (bcrypt comparison)
    const isValidToken = await bcrypt.compare(token, user.resetPasswordToken);
    if (!isValidToken) {
      return res.status(400).json({
        message: "Invalid password reset token",
      });
    }

    // Hash new password
    user.password = password;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();

    res.status(200).json({ message: "Password updated successfully" });
  } catch (error) {
    console.error("Update password error:", error);
    res.status(500).json({ message: "Error updating password" });
  }
};

module.exports = {
  register,
  login,
  logout,
  generateResetToken,
  verifyResetToken,
  updatePassword,
};
