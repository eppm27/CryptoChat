import React, { useEffect, useState, useMemo, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { message } from "antd";
import CreateQuickStartPrompts from "../components/QuickStartPrompts.jsx";
import { fetchUserData } from "../services/userAPI.jsx";
import { fetchCryptoDetailsDatabase } from "../services/cryptoAPI.jsx";
import NewsPreview from "../components/NewsPreview";
import { Button, Card, Skeleton, PriceChange, BitFace, BitMessage } from "../components/ui";
import { cn } from "../utils/cn";
import { formatAUD } from "../utils/currency";

const DashboardPage = () => {
  const navigate = useNavigate();
  const [userData, setUserData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isPortfolioLoading, setIsPortfolioLoading] = useState(true);
  const [watchlistPreview, setWatchlistPreview] = useState([]);
  const [walletPreview, setWalletPreview] = useState([]);
  const [portfolioStats, setPortfolioStats] = useState({
    totalValue: 0,
    totalChangeUsd: 0,
    totalChangePercent: 0,
    holdingsCount: 0,
  });

  useEffect(() => {
    document.title = "Dashboard - CryptoChat";
    const loadUserData = async () => {
      try {
        setIsLoading(true);
        setError(null);
        const user = await fetchUserData();
        setUserData(user);
      } catch (err) {
        console.error("Error fetching user data:", err);
        setError(err.message);
        // If authentication fails, redirect to login
        if (
          err.message.includes("Failed to fetch user data") ||
          err.message.includes("Unauthorized")
        ) {
          navigate("/");
          return;
        }
      } finally {
        setIsLoading(false);
      }
    };
    loadUserData();
  }, [navigate]);

  const quickStartPrompts = useMemo(() => <CreateQuickStartPrompts />, []);

  useEffect(() => {
    const loadPortfolioData = async () => {
      if (!userData) {
        setWatchlistPreview([]);
        setWalletPreview([]);
        setPortfolioStats({
          totalValue: 0,
          totalChangeUsd: 0,
          totalChangePercent: 0,
          holdingsCount: 0,
        });
        setIsPortfolioLoading(false);
        return;
      }

      const watchlistIds = (userData.watchlist || [])
        .map((item) => item.cryptoId)
        .filter(Boolean);
      const walletIds = (userData.wallet || [])
        .map((item) => item.cryptoId)
        .filter(Boolean);

      if (watchlistIds.length === 0 && walletIds.length === 0) {
        setWatchlistPreview([]);
        setWalletPreview([]);
        setPortfolioStats({
          totalValue: 0,
          totalChangeUsd: 0,
          totalChangePercent: 0,
          holdingsCount: 0,
        });
        setIsPortfolioLoading(false);
        return;
      }

      try {
        setIsPortfolioLoading(true);
        const uniqueIds = Array.from(new Set([...watchlistIds, ...walletIds]));
        const marketData = uniqueIds.length
          ? await fetchCryptoDetailsDatabase(uniqueIds, "watchlist")
          : [];

        const marketMap = new Map();
        if (Array.isArray(marketData)) {
          marketData.forEach((crypto) => {
            if (crypto?.id) {
              marketMap.set(crypto.id, crypto);
            }
          });
        }

        const uniqueWatchlistEntries = [];
        const seenWatchlistIds = new Set();
        (userData.watchlist || []).forEach((entry) => {
          if (!entry?.cryptoId || seenWatchlistIds.has(entry.cryptoId)) return;
          seenWatchlistIds.add(entry.cryptoId);
          uniqueWatchlistEntries.push(entry);
        });

        const mappedWatchlist = uniqueWatchlistEntries
          .map((entry) => {
            const marketInfo = marketMap.get(entry.cryptoId);
            if (!marketInfo) return null;

            return {
              id: entry.cryptoId,
              name: entry.cryptoName,
              symbol: entry.cryptoSymbol,
              price: marketInfo.current_price,
              change24h: marketInfo.price_change_percentage_24h,
              marketCap: marketInfo.market_cap,
              image: marketInfo.image,
            };
          })
          .filter(Boolean)
          .sort((a, b) => (b.marketCap || 0) - (a.marketCap || 0));

        const uniqueWalletEntries = [];
        const seenWalletIds = new Set();
        (userData.wallet || []).forEach((entry) => {
          if (!entry?.cryptoId || seenWalletIds.has(entry.cryptoId)) return;
          seenWalletIds.add(entry.cryptoId);
          uniqueWalletEntries.push(entry);
        });

        const mappedWallet = uniqueWalletEntries
          .map((entry) => {
            const marketInfo = marketMap.get(entry.cryptoId);
            if (!marketInfo) return null;

            const quantity = parseFloat(entry.amount ?? entry.quantity ?? 0) || 0;
            const currentPrice = parseFloat(marketInfo.current_price) || 0;
            const currentValue = quantity * currentPrice;
            const change24h = parseFloat(marketInfo.price_change_percentage_24h) || 0;
            const purchasePrice = parseFloat(entry.purchasePrice) || currentPrice;

            return {
              id: entry.cryptoId,
              name: entry.cryptoName,
              symbol: entry.cryptoSymbol,
              quantity,
              currentPrice,
              currentValue,
              change24h,
              purchasePrice,
              image: marketInfo.image,
            };
          })
          .filter(Boolean)
          .sort((a, b) => b.currentValue - a.currentValue);

        const totalValue = mappedWallet.reduce(
          (sum, item) => sum + item.currentValue,
          0
        );
        const totalChangeUsd = mappedWallet.reduce((sum, item) => {
          const change = Number.isFinite(item.change24h) ? item.change24h : 0;
          return sum + (item.currentValue * change) / 100;
        }, 0);
        const totalChangePercent = totalValue
          ? (totalChangeUsd / totalValue) * 100
          : 0;

        setWatchlistPreview(mappedWatchlist.slice(0, 4));
        setWalletPreview(mappedWallet.slice(0, 4));
        setPortfolioStats({
          totalValue,
          totalChangeUsd,
          totalChangePercent,
          holdingsCount: mappedWallet.length,
        });
      } catch (portfolioError) {
        console.error("Error loading dashboard portfolio data:", portfolioError);
        message.error("Couldn't load portfolio data. Please refresh.");
        setWatchlistPreview([]);
        setWalletPreview([]);
        setPortfolioStats({
          totalValue: 0,
          totalChangeUsd: 0,
          totalChangePercent: 0,
          holdingsCount: 0,
        });
      } finally {
        setIsPortfolioLoading(false);
      }
    };

    loadPortfolioData();
  }, [userData]);

  const formatCurrency = useCallback((value, opts) => formatAUD(value, opts), []);

  const formatQuantity = useCallback((value) => {
    if (!Number.isFinite(value)) return "—";
    return value.toLocaleString(undefined, {
      minimumFractionDigits: value < 1 ? 2 : 0,
      maximumFractionDigits: value < 1 ? 6 : 2,
    });
  }, []);

  const savedPromptPreview = useMemo(
    () => (userData?.savedPrompts || []).slice(0, 3),
    [userData]
  );

  const dashboardStats = useMemo(
    () => [
      {
        label: "Portfolio Value",
        value: formatCurrency(portfolioStats.totalValue),
        meta:
          portfolioStats.totalValue > 0
            ? {
                type: "change",
                amount: portfolioStats.totalChangeUsd,
                percent: portfolioStats.totalChangePercent,
              }
            : {
                type: "empty",
                text: "Add holdings to get insights",
              },
      },
      {
        label: "Holdings",
        value: `${portfolioStats.holdingsCount || 0} asset${
          portfolioStats.holdingsCount === 1 ? "" : "s"
        }`,
        meta:
          walletPreview.length > 0
            ? {
                type: "text",
                text: `${walletPreview[0].symbol?.toUpperCase() || ""} is your top holding`,
              }
            : {
                type: "empty",
                text: "Track your investments",
              },
      },
      {
        label: "Watchlist",
        value: `${userData?.watchlist?.length || 0} saved`,
        meta:
          watchlistPreview.length > 0
            ? {
                type: "change",
                amount: null,
                percent: watchlistPreview[0].change24h,
                symbol: watchlistPreview[0].symbol,
              }
            : {
                type: "empty",
                text: "Add favorites to monitor",
              },
      },
      {
        label: "Saved Prompts",
        value: `${userData?.savedPrompts?.length || 0}`,
        meta:
          savedPromptPreview.length > 0
            ? {
                type: "text",
                text: (() => {
                  const prompt = savedPromptPreview[0]?.prompt?.trim();
                  if (!prompt) return "Keep handy prompts here";
                  const shortened = prompt.slice(0, 48);
                  return prompt.length > 48 ? `${shortened}…` : shortened;
                })(),
              }
            : {
              type: "empty",
              text: "Keep handy prompts here",
            },
      },
    ],
    [
      formatCurrency,
      portfolioStats.totalValue,
      portfolioStats.totalChangeUsd,
      portfolioStats.totalChangePercent,
      portfolioStats.holdingsCount,
      walletPreview,
      userData,
      watchlistPreview,
      savedPromptPreview,
    ]
  );

  // Bit's morning note: which holding moved the portfolio most today.
  const bitNote = useMemo(() => {
    if (walletPreview.length === 0) {
      return { mood: "empty", text: "add a holding and i'll keep an eye on it for you." };
    }
    const moves = walletPreview.map((asset) => ({
      symbol: (asset.symbol || "").toUpperCase(),
      amount: (asset.currentValue * (asset.change24h || 0)) / 100,
    }));
    const total = moves.reduce((sum, move) => sum + move.amount, 0);
    const best = [...moves].sort((a, b) => b.amount - a.amount)[0];
    const worst = [...moves].sort((a, b) => a.amount - b.amount)[0];
    const reds = moves.filter((move) => move.amount < 0).map((move) => move.symbol);
    if (total >= 0) {
      const tail = reds.length
        ? ` ${reds.join(" and ").toLowerCase()} ${reds.length === 1 ? "is the only red line" : "are the red lines"}.`
        : " everything you hold is green.";
      return {
        mood: "happy",
        text: `${best.symbol.toLowerCase()} carried the day: ${formatCurrency(best.amount, { cents: true })} of your ${formatCurrency(total, { cents: true })}.${tail}`,
      };
    }
    return {
      mood: "thinking",
      text: `red day: down ${formatCurrency(Math.abs(total), { cents: true })}. biggest drag is ${worst.symbol.toLowerCase()}. want me to dig into why?`,
    };
  }, [walletPreview, formatCurrency]);

  const [command, setCommand] = useState("");

  const handleNewChat = () => {
    navigate("/chat/new", {
      state: { isNewChat: true },
    });
  };

  const runCommand = (event) => {
    event.preventDefault();
    const text = command.trim();
    navigate("/chat/new", {
      state: text ? { isNewChat: true, initialPrompt: text } : { isNewChat: true },
    });
  };

  const askPrompt = (text) =>
    navigate("/chat/new", { state: { isNewChat: true, initialPrompt: text } });

  const statValue = (value) => (
    <p className="font-display text-4xl leading-none text-amber tabular sm:text-5xl">{value}</p>
  );

  if (isLoading) {
    return (
      <div className="mx-auto max-w-7xl space-y-4 px-4 py-6">
        <Skeleton className="h-12 w-80" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-28 w-full" />
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10">
        <Card title="Error" className="text-center">
          <BitMessage mood="error" title="Something went wrong">
            <p>{error}</p>
          </BitMessage>
          <div className="pb-8">
            <Button onClick={() => window.location.reload()}>Try Again</Button>
          </div>
        </Card>
      </div>
    );
  }

  const portfolioTotal = portfolioStats.totalValue;

  return (
    <div className="mx-auto max-w-[1400px] space-y-4 px-4 py-5">
      <section className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          {userData ? (
            <>
              <h1 className="font-display text-5xl leading-none text-amber">
                Welcome back, {userData.firstName}
              </h1>
              <p className="mt-1 text-muted">
                {"// here's what moved since you last looked."}
              </p>
            </>
          ) : (
            <Skeleton className="h-12 w-80" />
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => navigate("/wallet")}>
            Wallet Overview
          </Button>
          <Button onClick={handleNewChat}>Start New Chat</Button>
        </div>
      </section>

      <form
        onSubmit={runCommand}
        className="flex items-center gap-3 border border-amber bg-panel px-3 py-2"
      >
        <label htmlFor="dashboard-command" className="font-bold text-bit">
          BIT&gt;
        </label>
        <input
          id="dashboard-command"
          data-command-input
          value={command}
          onChange={(event) => setCommand(event.target.value)}
          placeholder="ask about any coin, or press / from anywhere"
          className="min-w-0 flex-1 bg-transparent py-1.5 text-cream focus:outline-none"
        />
        <Button type="submit" variant="ghost" size="sm" className="border border-muted">
          [Enter] Run
        </Button>
      </form>

      <section className="grid grid-cols-2 gap-2 sm:gap-4 xl:grid-cols-4">
        {dashboardStats.map((stat) => (
          <Card key={stat.label} title={stat.label}>
            <div className="space-y-2 px-3 py-3">
              {statValue(stat.value)}
              {stat.meta?.type === "change" ? (
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  {stat.meta.amount !== null && (
                    <span
                      className={cn(
                        "font-bold",
                        (stat.meta.amount || 0) >= 0 ? "text-up" : "text-down"
                      )}
                    >
                      {formatCurrency(Math.abs(stat.meta.amount))}
                      {stat.meta.amount >= 0 ? " gain" : " loss"}
                    </span>
                  )}
                  <PriceChange value={stat.meta.percent || 0} />
                  {stat.meta.symbol && (
                    <span className="text-xs uppercase text-muted">{stat.meta.symbol}</span>
                  )}
                </div>
              ) : (
                <p className="line-clamp-2 text-sm text-muted">{stat.meta?.text}</p>
              )}
            </div>
          </Card>
        ))}
      </section>

      <section className="grid gap-4 xl:grid-cols-[2fr,1fr]">
        <div className="min-w-0 space-y-4">
          <Card
            focus
            title="Watchlist Highlights"
            titleRight={
              <button type="button" onClick={() => navigate("/watchlist")} className="hover:underline">
                [3] Manage Watchlist
              </button>
            }
          >
            {isPortfolioLoading ? (
              <div className="space-y-2 p-3">
                {[1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-8 w-full" />
                ))}
              </div>
            ) : watchlistPreview.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-sm tabular">
                  <thead>
                    <tr className="text-xs text-muted">
                      <th className="px-3 py-2 text-left font-medium">SYM</th>
                      <th className="px-3 py-2 text-right font-medium">LAST</th>
                      <th className="px-3 py-2 text-right font-medium">24H</th>
                      <th className="hidden px-3 py-2 text-right font-medium sm:table-cell">MCAP</th>
                    </tr>
                  </thead>
                  <tbody>
                    {watchlistPreview.map((asset) => (
                      <tr
                        key={asset.id}
                        className="cursor-pointer border-t border-rule hover:bg-selected"
                        onClick={() => navigate(`/cryptoDetails/${asset.id}`)}
                      >
                        <td className="px-3 py-2">
                          <button
                            type="button"
                            onClick={(event) => {
                              event.stopPropagation();
                              navigate(`/cryptoDetails/${asset.id}`);
                            }}
                            className="text-left hover:text-amber"
                          >
                            <strong className="uppercase">{asset.symbol}</strong>{" "}
                            <span className="hidden text-muted sm:inline">{asset.name}</span>
                          </button>
                        </td>
                        <td className="px-3 py-2 text-right">
                          {formatCurrency(asset.price, { cents: true })}
                        </td>
                        <td className="px-3 py-2 text-right">
                          <PriceChange value={asset.change24h || 0} />
                        </td>
                        <td className="hidden px-3 py-2 text-right text-muted sm:table-cell">
                          {formatCurrency(asset.marketCap, { compact: true })}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <BitMessage
                mood="empty"
                title="Build your watchlist"
                action={<Button onClick={() => navigate("/watchlist")}>Go to Watchlist</Button>}
              >
                Add coins to stay on top of price movements.
              </BitMessage>
            )}
          </Card>

          <Card
            title="Portfolio"
            titleRight={
              <button type="button" onClick={() => navigate("/wallet")} className="hover:underline">
                [4] Open Wallet
              </button>
            }
          >
            {isPortfolioLoading ? (
              <div className="space-y-2 p-3">
                {[1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-8 w-full" />
                ))}
              </div>
            ) : walletPreview.length > 0 ? (
              <ul className="space-y-3 p-3">
                {walletPreview.map((asset) => {
                  const share = portfolioTotal ? (asset.currentValue / portfolioTotal) * 100 : 0;
                  return (
                    <li key={asset.id}>
                      <div className="flex flex-wrap items-baseline justify-between gap-x-4 text-sm">
                        <span>
                          <strong className="uppercase">{asset.symbol}</strong>{" "}
                          <span className="text-muted">
                            {asset.name} · {formatQuantity(asset.quantity)}
                          </span>
                        </span>
                        <span className="flex items-center gap-3 tabular">
                          {formatCurrency(asset.currentValue)}
                          <PriceChange value={asset.change24h || 0} />
                          <span className="w-14 text-right text-amber">{share.toFixed(1)}%</span>
                        </span>
                      </div>
                      <div
                        className="mt-1 h-2.5 bg-[repeating-linear-gradient(90deg,#3B3A2A_0_6px,transparent_6px_8px)]"
                        role="presentation"
                      >
                        <div
                          className="h-full bg-[repeating-linear-gradient(90deg,#FFB000_0_6px,transparent_6px_8px)]"
                          style={{ width: `${share}%` }}
                        />
                      </div>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <BitMessage
                mood="empty"
                title="Your portfolio is empty"
                action={<Button onClick={() => navigate("/wallet")}>Add Crypto</Button>}
              >
                Add holdings to see real-time performance insights.
              </BitMessage>
            )}
          </Card>

          <Card title="Quick Start Prompts" titleRight="tap to ask bit">
            <div className="p-3">{quickStartPrompts}</div>
          </Card>
        </div>

        <div className="min-w-0 space-y-4">
          <section className="term-panel-bit" aria-labelledby="bit-note">
            <h2 id="bit-note" className="term-title-bit">
              Bit · Today
            </h2>
            <div className="flex items-start gap-3 p-3">
              <BitFace mood={bitNote.mood} className="text-4xl" />
              <p>{bitNote.text}</p>
            </div>
          </section>

          <Card
            title="Saved Prompts"
            titleRight={
              <button type="button" onClick={() => navigate("/saved")} className="hover:underline">
                [7] View All
              </button>
            }
          >
            {savedPromptPreview.length > 0 ? (
              <ul className="p-2">
                {savedPromptPreview.map((prompt) => (
                  <li key={prompt._id || prompt.prompt}>
                    <button
                      type="button"
                      onClick={() => askPrompt(prompt.prompt || prompt)}
                      className="block w-full px-2 py-2 text-left text-bit hover:bg-selected"
                    >
                      &gt; {prompt.prompt || prompt}
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="p-4 text-sm text-muted">
                Save prompts from chats to revisit them quickly.
              </p>
            )}
          </Card>

          <Card
            title="Latest News"
            titleRight={
              <button type="button" onClick={() => navigate("/news")} className="hover:underline">
                [5] See All
              </button>
            }
          >
            <NewsPreview />
          </Card>
        </div>
      </section>
    </div>
  );
};

export default DashboardPage;
