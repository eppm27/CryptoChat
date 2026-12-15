// Define Schema for users
const mongoose = require("mongoose");
const { userDB } = require("../config/db");
const bcrypt = require("bcryptjs");

const cryptoBaseSchema = new mongoose.Schema({
  cryptoName: { type: String, required: true },
  cryptoSymbol: { type: String, required: true },
  cryptoId: { type: String, required: true },
});

const walletSchema = new mongoose.Schema({
  ...cryptoBaseSchema.obj,
  amount: { type: Number, required: true, min: 0 },
  purchasePrice: { type: Number, default: null },
  purchaseDate: { type: Date, default: Date.now },
  imageUrl: { type: String, default: null },
  addedAt: { type: Date, default: Date.now },
});

const watchlistSchema = new mongoose.Schema({
  ...cryptoBaseSchema.obj,
});

const userSchema = new mongoose.Schema({
  firstName: {
    type: String,
    required: true,
  },
  lastName: {
    type: String,
    required: true,
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
  },
  password: {
    type: String,
    required: true,
  },
  resetPasswordToken: String,
  resetPasswordExpires: Date,
  pfp: {
    type: String,
    default: "",
  },
  wallet: {
    type: [walletSchema],
    default: [],
  },
  savedPrompts: [
    {
      prompt: {
        type: String,
        required: true,
      },
    },
  ],
  watchlist: {
    type: [watchlistSchema],
    default: [],
  },
  searchHistory: [
    {
      prompt: {
        type: String, // The user's search query or prompt
        required: true,
      },
      response: {
        type: String,
      },
    },
  ],
});

// Never send secrets to the browser: whenever a user is turned into JSON (res.json, logging),
// the password hash and reset-link hash are left out.
const hideSecrets = (_doc, ret) => {
  delete ret.password;
  delete ret.resetPasswordToken;
  delete ret.resetPasswordExpires;
  delete ret.__v;
  return ret;
};
userSchema.set("toJSON", { transform: hideSecrets });

// Hash password
// Mongoose 9 runs async hooks without a `next` callback: returning (or throwing) is enough.
userSchema.pre("save", async function () {
  // Only run this if the password was modified
  if (!this.isModified("password")) return;
  this.password = await bcrypt.hash(this.password, 10);
});

// Compare password for login
userSchema.methods.comparePassword = async function (candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

module.exports = userDB.model("User", userSchema);
