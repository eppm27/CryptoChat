const DEMO_KEY = "cryptochat-demo";

// Set VITE_DEMO_ONLY=true for a frontend-only deployment (no API server): the sample-data demo
// is always on and the sign-in, sign-up and password-reset screens are hidden.
export const DEMO_ONLY = import.meta.env.VITE_DEMO_ONLY === "true";

export const isDemoMode = () =>
  DEMO_ONLY ||
  (typeof window !== "undefined" && sessionStorage.getItem(DEMO_KEY) === "true");

export const enableDemoMode = () => sessionStorage.setItem(DEMO_KEY, "true");
export const disableDemoMode = () => sessionStorage.removeItem(DEMO_KEY);

export const demoUser = {
  _id: "demo-user",
  firstName: "Demo",
  lastName: "Investor",
  email: "demo@cryptochat.app",
  wallet: [
    { _id: "demo-btc", cryptoId: "bitcoin", cryptoName: "Bitcoin", cryptoSymbol: "BTC", amount: 0.18, purchasePrice: 89900 },
    { _id: "demo-eth", cryptoId: "ethereum", cryptoName: "Ethereum", cryptoSymbol: "ETH", amount: 2.4, purchasePrice: 4340 },
    { _id: "demo-sol", cryptoId: "solana", cryptoName: "Solana", cryptoSymbol: "SOL", amount: 18, purchasePrice: 178.25 },
  ],
  watchlist: [
    { _id: "watch-btc", cryptoId: "bitcoin", cryptoName: "Bitcoin", cryptoSymbol: "BTC" },
    { _id: "watch-eth", cryptoId: "ethereum", cryptoName: "Ethereum", cryptoSymbol: "ETH" },
    { _id: "watch-sol", cryptoId: "solana", cryptoName: "Solana", cryptoSymbol: "SOL" },
    { _id: "watch-link", cryptoId: "chainlink", cryptoName: "Chainlink", cryptoSymbol: "LINK" },
  ],
  savedPrompts: [
    { _id: "prompt-1", prompt: "Compare Bitcoin and Ethereum risk factors." },
    { _id: "prompt-2", prompt: "Summarise my portfolio allocation." },
  ],
};

// Sample market data, written in US dollars and converted to Australian dollars below.
const usdSample = [
  { id: "bitcoin", market_cap_rank: 1, name: "Bitcoin", symbol: "btc", current_price: 67240, price_change_percentage_24h: 2.8, price_change_percentage_1h_in_currency: 0.4, price_change_percentage_24h_in_currency: 2.8, price_change_percentage_7d_in_currency: 6.1, market_cap: 1320000000000, total_volume: 36500000000, high_24h: 68110, low_24h: 64920, circulating_supply: 19700000, total_supply: 19700000, max_supply: 21000000, image: "https://assets.coingecko.com/coins/images/1/large/bitcoin.png" },
  { id: "ethereum", market_cap_rank: 2, name: "Ethereum", symbol: "eth", current_price: 3540, price_change_percentage_24h: 1.4, price_change_percentage_1h_in_currency: -0.2, price_change_percentage_24h_in_currency: 1.4, price_change_percentage_7d_in_currency: 4.3, market_cap: 425000000000, total_volume: 18200000000, high_24h: 3615, low_24h: 3450, circulating_supply: 120200000, total_supply: 120200000, image: "https://assets.coingecko.com/coins/images/279/large/ethereum.png" },
  { id: "solana", market_cap_rank: 5, name: "Solana", symbol: "sol", current_price: 148.2, price_change_percentage_24h: -0.7, price_change_percentage_1h_in_currency: 0.6, price_change_percentage_24h_in_currency: -0.7, price_change_percentage_7d_in_currency: -2.4, market_cap: 69000000000, total_volume: 2900000000, high_24h: 152.6, low_24h: 145.1, circulating_supply: 466000000, total_supply: 582000000, image: "https://assets.coingecko.com/coins/images/4128/large/solana.png" },
  { id: "chainlink", market_cap_rank: 12, name: "Chainlink", symbol: "link", current_price: 14.85, price_change_percentage_24h: 3.1, price_change_percentage_1h_in_currency: 0.3, price_change_percentage_24h_in_currency: 3.1, price_change_percentage_7d_in_currency: 8.2, market_cap: 9000000000, total_volume: 510000000, high_24h: 15.1, low_24h: 14.2, circulating_supply: 608000000, total_supply: 1000000000, max_supply: 1000000000, image: "https://assets.coingecko.com/coins/images/877/large/chainlink-new-logo.png" },
];

// About A$1.55 to US$1. Prices keep two decimals below A$1,000 and whole dollars above.
const AUD_PER_USD = 1.55;
const MONEY = ["current_price", "high_24h", "low_24h", "market_cap", "total_volume"];
const toAud = (usd) => {
  const aud = usd * AUD_PER_USD;
  return aud >= 1000 ? Math.round(aud) : Math.round(aud * 100) / 100;
};
// Hourly prices for the last 7 days (168 points), ending at the current price, like CoinGecko's
// sparkline: a steady move matching the 7-day change, plus a gentle wave.
const sparkline = (price, change7d, seed) => {
  const start = price / (1 + change7d / 100);
  return Array.from({ length: 168 }, (_, i) => {
    const trend = start + ((price - start) * i) / 167;
    const wave = Math.sin(i / 9 + seed) * 0.012 * (1 - i / 167);
    return Math.round(trend * (1 + wave) * 100) / 100;
  });
};

export const demoCryptos = usdSample.map((coin, index) => {
  const aud = Object.fromEntries(MONEY.map((key) => [key, toAud(coin[key])]));
  return {
    ...coin,
    ...aud,
    sparkline_in_7d: sparkline(aud.current_price, coin.price_change_percentage_7d_in_currency, index),
  };
});

export const demoChats = [
  { _id: "demo-market", title: "Portfolio check-in", lastMessage: `Bitcoin is trading at $${demoCryptos[0].current_price.toLocaleString("en-AU")} in the sample data.`, updatedAt: new Date().toISOString() },
];


export const demoNews = [
  { _id: "news-1", sentiment_score: 0.32, title: "Bitcoin holds above a key market level", summary: "Digital-asset markets remained active as traders assessed liquidity, risk appetite and upcoming macroeconomic data.", source: "CryptoChat Demo", tickers: ["BTC"], url: "https://www.coindesk.com/", published_at: new Date(Date.now() - 3600000).toISOString() },
  { _id: "news-2", sentiment_score: 0.41, title: "Ethereum ecosystem activity continues to grow", summary: "Developers and market participants are watching scaling adoption and network usage across the Ethereum ecosystem.", source: "CryptoChat Demo", tickers: ["ETH"], url: "https://ethereum.org/", published_at: new Date(Date.now() - 7200000).toISOString() },
  { _id: "news-3", sentiment_score: 0.05, title: "Risk management remains central for crypto portfolios", summary: "Diversification, position sizing and volatility awareness remain important considerations for digital-asset investors.", source: "CryptoChat Demo", tickers: ["BTC", "ETH", "SOL"], url: "https://www.investor.gov/", published_at: new Date(Date.now() - 10800000).toISOString() },
];

// Chats started in the demo live in memory for the visit, so a new chat keeps its messages
// and appears in the chat list.
const demoChatLog = {};
const demoNewChats = [];

export const createDemoChat = (title) => {
  const chat = {
    _id: `demo-${Date.now().toString(36)}`,
    title: title ? title.slice(0, 60) : "New demo chat",
    lastMessage: "",
    updatedAt: new Date().toISOString(),
  };
  demoNewChats.unshift(chat);
  demoChatLog[chat._id] = [];
  return chat;
};

export const recordDemoMessages = (chatId, ...messages) => {
  if (!chatId) return;
  (demoChatLog[chatId] ||= []).push(...messages);
  const chat = demoNewChats.find((c) => c._id === chatId);
  const last = messages.at(-1);
  if (chat && last) {
    chat.lastMessage = String(last.content).replace(/[*_]/g, "").slice(0, 120);
    chat.updatedAt = new Date().toISOString();
  }
};

export const demoChatList = () => [...demoNewChats, ...demoChats];

export const demoMessagesFor = (chatId) => demoChatLog[chatId] || [];

