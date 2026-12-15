import axios from "axios";
import { demoCryptos, isDemoMode } from "../demo/demoStore";

export const fetchCryptoDetailsDatabase = async (cryptos, type) => {
  if (isDemoMode()) {
    const requested = Array.isArray(cryptos) ? cryptos : String(cryptos || "").split(",");
    const matches = demoCryptos.filter((crypto) => requested.length === 0 || requested.includes(crypto.id));
    return ["details", "cryptoDetails"].includes(type)
      ? matches[0] || demoCryptos[0]
      : matches;
  }
  try {
    console.log("cryptoAPI: Preparing API call with params:", { cryptos, type });
    const params = {};
    if (cryptos) params.cryptos = cryptos;
    if (type) params.type = type;

    console.log("cryptoAPI: Making request to /api/crypto/cryptos-fetch-details");
    const response = await axios.get("/api/crypto/cryptos-fetch-details", {
      params,
      withCredentials: true,
    });

    console.log("cryptoAPI: Response received:", response.status, response.data?.length || 0, "items");
    return response.data;
  } catch (error) {
    console.error("cryptoAPI: Error fetching data from backend:", error);
    console.error("cryptoAPI: Error details:", error.response?.status, error.response?.data);
    throw error;
  }
};

export const fetchCryptoGraphData = async (cryptoId, selectedPeriod = "7") => {
  if (isDemoMode()) {
    // Sample series in the same shape the API returns (CoinGecko style):
    // [time, value] pairs, plus [time, open, high, low, close] candles.
    const days = Math.min(Number(selectedPeriod) || 7, 365);
    const sample = demoCryptos.find((crypto) => crypto.id === cryptoId) || demoCryptos[0];
    const points = Math.max(days, 7);
    const step = (days * 86400000) / points;
    const now = Date.now();
    const priceAt = (i) =>
      sample.current_price * (0.9 + (0.1 * i) / points + Math.sin(i * 0.9) * 0.015);
    const priceData = Array.from({ length: points + 1 }, (_, i) => [
      now - (points - i) * step,
      i === points ? sample.current_price : priceAt(i),
    ]);
    const supply = sample.circulating_supply || sample.market_cap / sample.current_price;
    return {
      priceData,
      marketCapData: priceData.map(([time, price]) => [time, price * supply]),
      ohlcData: priceData.slice(1).map(([time, close], i) => {
        const open = priceData[i][1];
        return [time, open, Math.max(open, close) * 1.01, Math.min(open, close) * 0.99, close];
      }),
    };
  }
  try {
    const response = await axios.get(`/api/crypto/${cryptoId}/graph-details`, {
      params: {
        period: selectedPeriod,
      },
    });

    return response.data;
  } catch (error) {
    console.error("Frontend error fetching graph data:", error);
    throw error;
  }
};

export const fetchCryptoIndicatorGraph = async (cryptoId) => {
  if (isDemoMode()) return [];
  try {
    const response = await axios.get(
      `/api/crypto/${cryptoId}/indicator-graph/rsi`
    );
    return response.data;
  } catch (error) {
    console.error("Error fetching data:", error);
  }
};
