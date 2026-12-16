import React, { useEffect, useState } from "react";
import { changeToday } from "../utils/portfolio";
import { Link, useNavigate } from "react-router-dom";
import { message } from "antd";
import { fetchUserData } from "../services/userAPI.jsx";
import { fetchCryptoDetailsDatabase } from "../services/cryptoAPI.jsx";
import { Button, Skeleton, PriceChange, BitFace, BitMessage } from "../components/ui";
import { isDemoMode } from "../demo/demoStore";
import { formatAUD } from "../utils/currency";

// Three starter questions. Each one has a good answer in the demo too.
const STARTER_QUESTIONS = [
  "How is my portfolio doing?",
  "What is Bitcoin?",
  "What moved most today?",
];

// Turn the user's wallet entries and today's prices into rows for the home screen.
const buildHoldings = (wallet, marketData) => {
  const prices = new Map((Array.isArray(marketData) ? marketData : []).map((c) => [c?.id, c]));
  const seen = new Set();
  return (wallet || [])
    .filter((entry) => entry?.cryptoId && !seen.has(entry.cryptoId) && seen.add(entry.cryptoId))
    .map((entry) => {
      const market = prices.get(entry.cryptoId);
      if (!market) return null;
      const quantity = parseFloat(entry.amount ?? entry.quantity ?? 0) || 0;
      const value = quantity * (parseFloat(market.current_price) || 0);
      const change24h = parseFloat(market.price_change_percentage_24h);
      return {
        id: entry.cryptoId,
        name: entry.cryptoName || market.name,
        value,
        change24h: Number.isFinite(change24h) ? change24h : null,
        changeToday: changeToday(value, change24h),
      };
    })
    .filter(Boolean)
    .sort((a, b) => b.value - a.value);
};

const DashboardPage = () => {
  const navigate = useNavigate();
  const [userData, setUserData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [holdings, setHoldings] = useState([]);
  const [holdingsLoading, setHoldingsLoading] = useState(true);
  const [question, setQuestion] = useState("");

  useEffect(() => {
    document.title = "Home - CryptoChat";
    const load = async () => {
      try {
        setIsLoading(true);
        setError(null);
        setUserData(await fetchUserData());
      } catch (err) {
        console.error("Error fetching user data:", err);
        if (
          err.message.includes("Failed to fetch user data") ||
          err.message.includes("Unauthorized")
        ) {
          navigate("/");
          return;
        }
        setError(err.message);
      } finally {
        setIsLoading(false);
      }
    };
    load();
  }, [navigate]);

  useEffect(() => {
    if (!userData) return;
    const ids = [...new Set((userData.wallet || []).map((e) => e.cryptoId).filter(Boolean))];
    if (ids.length === 0) {
      setHoldings([]);
      setHoldingsLoading(false);
      return;
    }
    let mounted = true;
    setHoldingsLoading(true);
    fetchCryptoDetailsDatabase(ids, "watchlist")
      .then((data) => mounted && setHoldings(buildHoldings(userData.wallet, data)))
      .catch((err) => {
        console.error("Error loading portfolio:", err);
        message.error("Couldn't load your coins. Please refresh.");
      })
      .finally(() => mounted && setHoldingsLoading(false));
    return () => {
      mounted = false;
    };
  }, [userData]);

  const ask = (text) => {
    const trimmed = String(text || "").trim();
    navigate("/chat/new", {
      state: trimmed ? { isNewChat: true, initialPrompt: trimmed } : { isNewChat: true },
    });
  };

  if (error) {
    return (
      <div className="mx-auto max-w-[720px] px-6 py-16">
        <BitMessage mood="error" title="Something went wrong" action={
          <Button onClick={() => window.location.reload()}>Try again</Button>
        }>
          <p>{error}</p>
        </BitMessage>
      </div>
    );
  }

  // An empty wallet has nothing to price, so it skips the loading state.
  const ownsCoins = (userData?.wallet || []).some((entry) => entry?.cryptoId);
  const total = holdings.reduce((sum, h) => sum + h.value, 0);
  const today = holdings.reduce((sum, h) => sum + h.changeToday, 0);
  const demo = isDemoMode();

  return (
    <div className="mx-auto flex max-w-[720px] flex-col px-6 pb-16 pt-12 sm:pt-16">
      <p className="mb-3 text-muted">
        <BitFace mood="ready" className="mr-2 text-xl" />
        Hi{userData?.firstName ? ` ${userData.firstName}` : ""}, I&apos;m{" "}
        <span className="text-bit">Bit</span>, an AI assistant for crypto.
      </p>
      <h1 className="mb-6 !text-[2.75rem] sm:!text-[3.5rem]">What would you like to know?</h1>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          ask(question);
        }}
        className="flex border border-neutral-300 bg-panel focus-within:border-amber"
      >
        <label htmlFor="home-question" className="sr-only">
          Your question
        </label>
        <input
          id="home-question"
          data-command-input
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          placeholder="Ask anything about crypto"
          className="min-h-[56px] min-w-0 flex-1 bg-transparent px-4 text-base text-cream focus:outline-none"
        />
        <Button type="submit" size="xl" className="h-auto min-h-[56px] px-6">
          Ask
        </Button>
      </form>
      <div className="mt-3 flex flex-wrap gap-2">
        {STARTER_QUESTIONS.map((text) => (
          <button
            key={text}
            type="button"
            data-testid="starter-question"
            onClick={() => ask(text)}
            className="min-h-[44px] border border-neutral-300 px-3.5 text-sm text-cream hover:border-amber"
          >
            {text}
          </button>
        ))}
      </div>

      <section aria-labelledby="portfolio-heading" className="mt-16">
        <h2 id="portfolio-heading" className="mb-1 text-sm text-muted">
          {demo ? "Your demo portfolio" : "Your portfolio"}
        </h2>

        {isLoading || (holdingsLoading && ownsCoins) ? (
          <div className="space-y-3" aria-label="Loading your portfolio">
            <Skeleton className="h-14 w-56" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        ) : holdings.length === 0 ? (
          <div className="border-y border-rule py-6">
            <p>You don&apos;t own any coins yet.</p>
            <p className="mt-1 text-muted">
              Add one from your <Link to="/wallet" className="text-cream underline underline-offset-4">wallet</Link>{" "}
              and Bit can tell you how it&apos;s doing.
            </p>
          </div>
        ) : (
          <>
            <p className="flex flex-wrap items-baseline gap-x-5 gap-y-1">
              <span className="font-display text-[4rem] leading-none tabular">{formatAUD(total)}</span>
              <span className={today >= 0 ? "text-up" : "text-down"}>
                {today >= 0 ? "+" : "−"}
                {formatAUD(Math.abs(today))} today
              </span>
            </p>
            <ul className="mt-5 border-b border-rule">
              {holdings.map((h) => (
                <li key={h.id} className="border-t border-rule">
                  <Link
                    to={`/cryptoDetails/${h.id}`}
                    className="flex items-baseline justify-between gap-4 py-3.5 hover:text-amber"
                  >
                    <span>{h.name}</span>
                    <span className="flex items-baseline gap-4 tabular">
                      {formatAUD(h.value)}
                      <PriceChange value={h.change24h} className="w-20 justify-end text-sm font-normal" />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
            <p className="mt-4">
              <Link to="/wallet" className="inline-flex min-h-[44px] items-center underline decoration-neutral-300 underline-offset-4 hover:text-amber">
                See your wallet
              </Link>
            </p>
          </>
        )}
      </section>

      {demo && (
        <p className="mt-16 text-sm text-muted">
          This is a demo account with made-up coins, so nothing here is real money. Prices in AUD.
        </p>
      )}
    </div>
  );
};

export default DashboardPage;
