// Sample answers for the recruiter demo. They are built from the demo's own wallet, prices and
// news, so visitors can see how the chat answers, with charts, without a server or AI key.
// Every answer is labelled as a sample.
import { demoCryptos, demoMessagesFor, demoNews, demoUser } from "./demoStore";

const NOTE =
  "\n\n_Sample answer from the demo, built from its sample data. The full app streams a live " +
  "Gemini answer. Educational information, not financial advice._";

const usd = (n) =>
  n >= 1000
    ? `$${n.toLocaleString("en-US", { maximumFractionDigits: 0 })}`
    : `$${n.toLocaleString("en-US", { maximumFractionDigits: 2 })}`;
const pct = (n) => `${n > 0 ? "+" : ""}${n.toFixed(1)}%`;
const coin = (id) => demoCryptos.find((c) => c.id === id);

const COINS = [
  { id: "bitcoin", words: ["bitcoin", "btc"] },
  { id: "ethereum", words: ["ethereum", "eth", "ether"] },
  { id: "solana", words: ["solana", "sol"] },
  { id: "chainlink", words: ["chainlink", "link"] },
];

const mentions = (text, words) => words.some((w) => new RegExp(`\\b${w}\\b`, "i").test(text));

// A smooth, repeatable 30-day price path ending at today's sample price.
const priceHistory = (c) => {
  const days = 30;
  const start = c.current_price / (1 + c.price_change_percentage_7d_in_currency / 100 + 0.03);
  return Array.from({ length: days }, (_, i) => {
    const t = i / (days - 1);
    const wave = Math.sin(i * 0.7 + c.current_price) * 0.012;
    return {
      time: new Date(Date.now() - (days - 1 - i) * 86400000).toISOString(),
      price: Number(((start + (c.current_price - start) * t) * (1 + (i < days - 1 ? wave : 0))).toFixed(2)),
    };
  });
};

const holdings = () =>
  demoUser.wallet.map((h) => {
    const c = coin(h.cryptoId);
    const value = h.amount * c.current_price;
    const cost = h.amount * h.purchasePrice;
    return { ...h, value, gain: value - cost, gainPct: ((value - cost) / cost) * 100 };
  });

const portfolio = () => {
  const rows = holdings();
  const total = rows.reduce((sum, r) => sum + r.value, 0);
  const top = [...rows].sort((a, b) => b.value - a.value)[0];
  const lines = rows
    .map((r) => `- **${r.cryptoName}**: ${usd(r.value)} (${((r.value / total) * 100).toFixed(0)}% of the portfolio, ${pct(r.gainPct)} since purchase)`)
    .join("\n");
  return {
    content:
      `Your sample portfolio is worth about **${usd(total)}** across ${rows.length} assets.\n\n${lines}\n\n` +
      `**${top.cryptoName}** is the largest position at ${((top.value / total) * 100).toFixed(0)}%, so the ` +
      `portfolio moves mostly with it. Ethereum adds exposure to smart-contract platforms, and Solana is ` +
      `the smallest but most volatile holding. If you wanted less concentration risk, you could set a ` +
      `maximum size for any one position.`,
    visualization: {
      type: "pie",
      title: "Sample portfolio allocation (USD)",
      dataPoints: { labels: rows.map((r) => r.cryptoSymbol), datasets: [{ data: rows.map((r) => Math.round(r.value)) }] },
    },
  };
};

const coinAnswer = (id) => {
  const c = coin(id);
  const held = demoUser.wallet.find((h) => h.cryptoId === id);
  const trend = c.price_change_percentage_7d_in_currency >= 0 ? "up" : "down";
  return {
    content:
      `**${c.name} (${c.symbol.toUpperCase()})** is trading at **${usd(c.current_price)}** in the sample data.\n\n` +
      `- 24 hours: ${pct(c.price_change_percentage_24h_in_currency)} (range ${usd(c.low_24h)} to ${usd(c.high_24h)})\n` +
      `- 7 days: ${pct(c.price_change_percentage_7d_in_currency)}\n` +
      `- Market cap: ${usd(c.market_cap / 1e9)}B\n\n` +
      `The week's trend is ${trend}. ` +
      (held
        ? `You hold ${held.amount} ${c.symbol.toUpperCase()}, now worth about ${usd(held.amount * c.current_price)}.`
        : `It's on your watchlist but not in your wallet.`),
    visualization: { type: "line", title: `${c.name} price, last 30 days (sample)`, dataPoints: priceHistory(c) },
  };
};

const compare = (ids) => {
  const list = ids.map(coin);
  return {
    content:
      `Here's how they compare in the sample data:\n\n` +
      list
        .map((c) => `- **${c.name}**: ${usd(c.current_price)}, ${pct(c.price_change_percentage_7d_in_currency)} this week, market cap ${usd(c.market_cap / 1e9)}B`)
        .join("\n") +
      `\n\nBitcoin is mainly held as a store of value with a fixed supply. Ethereum is a platform for ` +
      `smart contracts and apps, so its value depends more on how much the network is used.`,
    visualization: {
      type: "bar",
      title: "7-day change (%)",
      dataPoints: { labels: list.map((c) => c.symbol.toUpperCase()), datasets: [{ data: list.map((c) => c.price_change_percentage_7d_in_currency) }] },
    },
  };
};

const market = () => {
  const sorted = [...demoCryptos].sort((a, b) => b.market_cap - a.market_cap);
  const best = [...demoCryptos].sort((a, b) => b.price_change_percentage_24h_in_currency - a.price_change_percentage_24h_in_currency)[0];
  return {
    content:
      `In the sample market, most large coins are up today. **${best.name}** leads with ` +
      `${pct(best.price_change_percentage_24h_in_currency)} in 24 hours.\n\n` +
      sorted.map((c, i) => `${i + 1}. **${c.name}**: ${usd(c.current_price)} (${pct(c.price_change_percentage_24h_in_currency)})`).join("\n") +
      `\n\nBitcoin is still about ${((sorted[0].market_cap / sorted.reduce((s, c) => s + c.market_cap, 0)) * 100).toFixed(0)}% of the value of these four coins combined.`,
    visualization: {
      type: "bar",
      title: "24-hour change (%)",
      dataPoints: { labels: sorted.map((c) => c.symbol.toUpperCase()), datasets: [{ data: sorted.map((c) => c.price_change_percentage_24h_in_currency) }] },
    },
  };
};

const news = () => ({
  content:
    `The latest sample headlines:\n\n` +
    demoNews.map((n) => `- **${n.title}**: ${n.summary}`).join("\n") +
    `\n\nIn the full app, news comes from Alpha Vantage and can be filtered by coin.`,
  visualization: null,
});

const risk = () => ({
  content:
    `I can't tell you what to buy, but here are the main risks to weigh:\n\n` +
    `- **Volatility**: prices can move 10% or more in a day.\n` +
    `- **Concentration**: one large position, like Bitcoin in your sample portfolio, drives most of the result.\n` +
    `- **Custody**: lost keys or a failed exchange can mean lost funds.\n` +
    `- **Regulation**: rules differ by country and are still changing.\n\n` +
    `Common approaches are to size positions so a large fall is survivable, and to invest only money you won't need soon.`,
  visualization: null,
});

const help = () => ({
  content:
    `In the full app, Gemini answers any crypto question, using live prices and your wallet. ` +
    `This demo has sample answers for questions like:\n\n` +
    `- "Summarise my portfolio"\n- "How is Bitcoin performing?" (or Ethereum, Solana, Chainlink)\n` +
    `- "Compare Bitcoin and Ethereum"\n- "Market overview?"\n- "Latest crypto news"\n- "What are the risks of investing in crypto?"`,
  visualization: null,
});

export const demoReply = (question) => {
  const text = String(question || "");
  const coins = COINS.filter((c) => mentions(text, c.words)).map((c) => c.id);
  let answer;
  if (/portfolio|wallet|holding|allocation|my (crypto|coins)/i.test(text)) answer = portfolio();
  else if (coins.length >= 2) answer = compare(coins);
  else if (coins.length === 1) answer = coinAnswer(coins[0]);
  else if (/news|headline|regulation/i.test(text)) answer = news();
  else if (/risk|should i|buy|invest|scam/i.test(text)) answer = risk();
  else if (/market|trend|top|overview|today/i.test(text)) answer = market();
  else answer = help();
  return { ...answer, content: answer.content + NOTE };
};

// The demo's ready-made chat: two questions with their sample answers and charts.
const presetConversation = () => {
  const start = Date.now() - 5 * 60000;
  return ["Summarise my portfolio", "How is Bitcoin performing?"].flatMap((question, i) => {
    const reply = demoReply(question);
    const at = (offset) => new Date(start + (i * 2 + offset) * 60000).toISOString();
    return [
      { _id: `preset-q${i}`, role: "user", content: question, createdAt: at(0) },
      {
        _id: `preset-a${i}`,
        role: "chatBot",
        content: reply.content,
        visualization: reply.visualization,
        isVisualization: Boolean(reply.visualization),
        createdAt: at(1),
      },
    ];
  });
};

export const demoConversation = (chatId) => {
  const logged = demoMessagesFor(chatId);
  return chatId === "demo-market" && logged.length === 0 ? presetConversation() : logged;
};

