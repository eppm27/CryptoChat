const NewsArticle = require("../dbSchema/newsSchema");

const getLatestNews = async (req, res) => {
  try {
    const { limit = 10, offset = 0 } = req.query;
    const limitNumber = Number(limit);
    const offsetNumber = Number(offset);

    const parsedLimit = Number.isFinite(limitNumber)
      ? Math.min(50, Math.max(1, Math.floor(limitNumber)))
      : 10;
    const parsedOffset = Number.isFinite(offsetNumber)
      ? Math.max(0, Math.floor(offsetNumber))
      : 0;

    let query = NewsArticle.find().sort({ published_at: -1 });
    if (parsedOffset > 0) query = query.skip(parsedOffset);
    const news = await query.limit(parsedLimit);
    res.json(news);
  } catch (error) {
    console.error("newsController error:", error);
    res.status(500).json({ error: "Something went wrong. Please try again." });
  }
};

const getNewsByTicker = async (req, res) => {
  try {
    const { ticker } = req.params;
    const { limit = 10, offset = 0 } = req.query;

    if (!ticker) {
      return res.status(400).json({ error: "Ticker is required" });
    }

    const formattedTicker = ticker.toUpperCase();
    const limitNumber = Number(limit);
    const offsetNumber = Number(offset);

    const parsedLimit = Number.isFinite(limitNumber)
      ? Math.min(50, Math.max(1, Math.floor(limitNumber)))
      : 10;
    const parsedOffset = Number.isFinite(offsetNumber)
      ? Math.max(0, Math.floor(offsetNumber))
      : 0;

    let query = NewsArticle.find({
      $or: [
        { tickers: `CRYPTO:${formattedTicker}` }, // Alpha Vantage format
        { tickers: formattedTicker }, // Other APIs (RapidAPI, etc.)
      ],
    }).sort({ published_at: -1 }); // Newest first
    if (parsedOffset > 0) query = query.skip(parsedOffset);
    const news = await query.limit(parsedLimit);

    res.json(news);
  } catch (error) {
    console.error("newsController error:", error);
    res.status(500).json({ error: "Something went wrong. Please try again." });
  }
};

module.exports = {
  getLatestNews,
  getNewsByTicker,
};
