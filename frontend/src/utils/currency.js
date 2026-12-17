// All prices in CryptoChat are Australian dollars: the server fetches them from CoinGecko in AUD.
const LOCALE = "en-AU";

// "$67,240", "$0.52", or "$1.32T" with compact. Big numbers drop the cents.
export const formatAUD = (value, { compact = false, cents } = {}) => {
  const n = Number(value);
  if (!Number.isFinite(n)) return "—";
  if (compact && Math.abs(n) >= 1000) {
    return new Intl.NumberFormat(LOCALE, {
      style: "currency",
      currency: "AUD",
      currencyDisplay: "narrowSymbol",
      notation: "compact",
      maximumFractionDigits: 2,
    }).format(n);
  }
  const showCents = cents ?? Math.abs(n) < 1000;
  return new Intl.NumberFormat(LOCALE, {
    style: "currency",
    currency: "AUD",
    currencyDisplay: "narrowSymbol",
    minimumFractionDigits: showCents ? 2 : 0,
    maximumFractionDigits: showCents ? (Math.abs(n) < 1 ? 4 : 2) : 0,
  }).format(n);
};

// Short labels for chart axes: "$105K", "$231", "$23.5". No trailing zeros.
export const formatAxisAUD = (value) => {
  const n = Number(value);
  if (!Number.isFinite(n)) return "";
  const big = Math.abs(n) >= 1000;
  return new Intl.NumberFormat(LOCALE, {
    style: "currency",
    currency: "AUD",
    currencyDisplay: "narrowSymbol",
    notation: big ? "compact" : "standard",
    minimumFractionDigits: 0,
    maximumFractionDigits: big ? 1 : Math.abs(n) < 1 ? 4 : Math.abs(n) < 100 ? 2 : 0,
  }).format(n);
};

export const CURRENCY_LABEL = "AUD";
