const User = require("../dbSchema/userSchema");
const mongoose = require("mongoose");

// ---- Input checks ----------------------------------------------------------------------------

const MAX_AMOUNT = 1e12;

// A non-empty string of at most `max` characters, trimmed; otherwise null.
const text = (value, max = 100) => {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed && trimmed.length <= max ? trimmed : null;
};

// A finite number in (0, MAX_AMOUNT], or null.
const positiveAmount = (value) => {
  const n = typeof value === "string" ? Number(value) : value;
  return typeof n === "number" && Number.isFinite(n) && n > 0 && n <= MAX_AMOUNT ? n : null;
};

const isObjectId = (value) => typeof value === "string" && mongoose.Types.ObjectId.isValid(value);

const bad = (res, message) => res.status(400).json({ message });

// Runs a handler for a logged-in user, with one error reply for anything unexpected.
const handler = (name, fn) => async (req, res) => {
  if (!req.user?._id) return res.status(401).json({ message: "Unauthorized" });
  try {
    await fn(req, res);
  } catch (error) {
    console.error(`Error in ${name}:`, error);
    res.status(500).json({ message: "Server error" });
  }
};

const update = (userId, change, options = {}) =>
  User.findByIdAndUpdate(userId, change, { new: true, runValidators: true, ...options });

// ---- Wallet ----------------------------------------------------------------------------------

const addCryptoToWallet = handler("addCryptoToWallet", async (req, res) => {
  const { amount, purchasePrice, purchaseDate, imageUrl } = req.body;
  const cryptoName = text(req.body.cryptoName);
  const cryptoSymbol = text(req.body.cryptoSymbol, 20);
  const cryptoId = text(req.body.cryptoId);
  if (!cryptoName || !cryptoSymbol || !cryptoId) return bad(res, "Choose a cryptocurrency to add");

  const parsedAmount = positiveAmount(amount);
  if (parsedAmount === null) return bad(res, "Enter an amount greater than zero");

  let parsedPrice = null;
  if (purchasePrice !== undefined && purchasePrice !== null && purchasePrice !== "") {
    parsedPrice = positiveAmount(purchasePrice);
    if (parsedPrice === null) return bad(res, "Enter a purchase price greater than zero");
  }

  let parsedDate = new Date();
  if (purchaseDate) {
    parsedDate = new Date(purchaseDate);
    if (Number.isNaN(parsedDate.getTime()) || parsedDate.getTime() > Date.now() + 24 * 60 * 60 * 1000) {
      return bad(res, "Enter a purchase date that isn't in the future");
    }
  }

  const user = await update(req.user._id, {
    $push: {
      wallet: {
        cryptoName,
        cryptoSymbol,
        cryptoId,
        amount: parsedAmount,
        purchasePrice: parsedPrice,
        purchaseDate: parsedDate,
        imageUrl: text(imageUrl, 500),
        addedAt: new Date(),
      },
    },
  });
  res.status(200).json({ message: "Crypto added to wallet", wallet: user.wallet });
});

const updateCryptoAmountFromWallet = handler("updateCryptoAmountFromWallet", async (req, res) => {
  const cryptoID = req.body.rowData?._id;
  if (!isObjectId(cryptoID)) return bad(res, "Crypto ID is required");
  const newAmount = positiveAmount(req.body.newAmount);
  if (newAmount === null) return bad(res, "Enter an amount greater than zero");

  const user = await update(
    req.user._id,
    { $set: { "wallet.$[crypto].amount": newAmount } },
    { arrayFilters: [{ "crypto._id": new mongoose.Types.ObjectId(cryptoID) }] }
  );
  res.status(200).json({ message: "Crypto updated from wallet", wallet: user.wallet });
});

const deleteCryptoFromWallet = handler("deleteCryptoFromWallet", async (req, res) => {
  const cryptoID = req.body.rowData?._id;
  if (!isObjectId(cryptoID)) return bad(res, "Crypto ID is required");
  const user = await update(req.user._id, { $pull: { wallet: { _id: cryptoID } } });
  res.status(200).json({ message: "Crypto removed from wallet", wallet: user.wallet });
});

// ---- Watchlist -------------------------------------------------------------------------------

const addCryptoToWatchlist = handler("addCryptoToWatchlist", async (req, res) => {
  const cryptoName = text(req.body.cryptoName);
  const cryptoSymbol = text(req.body.cryptoSymbol, 20);
  const cryptoId = text(req.body.cryptoId);
  if (!cryptoName || !cryptoSymbol || !cryptoId) return bad(res, "Choose a cryptocurrency to watch");

  const user = await update(req.user._id, {
    $push: { watchlist: { cryptoName, cryptoSymbol, cryptoId } },
  });
  res.status(200).json({ message: "Crypto added to watchlist", watchlist: user.watchlist });
});

const deleteCryptoFromWatchlist = handler("deleteCryptoFromWatchlist", async (req, res) => {
  const cryptoID = req.body.rowData?._id;
  if (!isObjectId(cryptoID)) return bad(res, "Crypto ID is required");
  const user = await update(req.user._id, { $pull: { watchlist: { _id: cryptoID } } });
  res.status(200).json({ message: "Crypto removed from watchlist", watchlist: user.watchlist });
});

// ---- Saved prompts ---------------------------------------------------------------------------

const addPromptToSaved = handler("addPromptToSaved", async (req, res) => {
  const prompt = text(req.body.savePrompt, 2000);
  if (!prompt) return bad(res, "Enter a prompt of up to 2,000 characters");
  const user = await update(req.user._id, { $push: { savedPrompts: { prompt } } });
  res.status(200).json({ message: "Prompt added to Saved", savedPrompts: user.savedPrompts });
});

const deleteCryptoFromSaved = handler("deleteCryptoFromSaved", async (req, res) => {
  const promptID = req.body.rowData?._id;
  if (!isObjectId(promptID)) return bad(res, "Prompt ID is required");
  const user = await update(req.user._id, { $pull: { savedPrompts: { _id: promptID } } });
  res.status(200).json({ message: "Prompt removed from saved", savedPrompts: user.savedPrompts });
});

// ---- Profile ---------------------------------------------------------------------------------

const getUserData = handler("getUserData", async (req, res) => {
  const user = await User.findById(req.user._id);
  if (!user) return res.status(404).json({ message: "Account not found" });
  res.status(200).json({ user });
});

const updateUserInfo = handler("updateUserInfo", async (req, res) => {
  const firstName = text(req.body.firstName, 50);
  const lastName = text(req.body.lastName, 50);
  if (!firstName || !lastName) return bad(res, "Enter a first and last name of up to 50 characters");

  const change = { firstName, lastName };
  const { pfp } = req.body;
  if (pfp !== undefined && pfp !== null) {
    if (typeof pfp !== "string" || pfp.length > 200000) return bad(res, "That profile picture is too large");
    change.pfp = pfp;
  }

  const user = await update(req.user._id, { $set: change });
  res.status(200).json({ message: "user info updated", firstName: user.firstName });
});

module.exports = {
  addCryptoToWallet,
  addCryptoToWatchlist,
  addPromptToSaved,
  getUserData,
  deleteCryptoFromWallet,
  deleteCryptoFromWatchlist,
  deleteCryptoFromSaved,
  updateCryptoAmountFromWallet,
  updateUserInfo,
};
