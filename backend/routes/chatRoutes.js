const express = require("express");
const { rateLimit } = require("express-rate-limit");
const router = express.Router();
const chatController = require("../controllers/chatController");
const { verifyToken } = require("../middleware/authMiddleware");

// Every new chat and message calls Gemini, so each account gets an hourly allowance.
const CHAT_LIMIT_PER_HOUR = Number(process.env.CHAT_LIMIT_PER_HOUR) || 40;
const aiLimit = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: CHAT_LIMIT_PER_HOUR,
  keyGenerator: (req) => `user:${req.user._id}`,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    message: `You've reached the limit of ${CHAT_LIMIT_PER_HOUR} AI messages an hour. Please try again later.`,
  },
});

// Chat routes
router.get("/:chatId/messages", verifyToken, chatController.getMessages);
router.delete("/:chatId", verifyToken, chatController.deleteChat);

router.post("/", verifyToken, aiLimit, chatController.createChat);
router.get("/", verifyToken, chatController.getAllChats);

// Message routes
router.post("/:chatId/messages", verifyToken, aiLimit, chatController.addMessage);
router.get("/:chatId/messages/stream", verifyToken, aiLimit, chatController.streamMessage);
router.post("/:chatId/report", verifyToken, chatController.reportMessage);

module.exports = router;
