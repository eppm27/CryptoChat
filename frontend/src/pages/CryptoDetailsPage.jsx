import React, { lazy, Suspense, useEffect, useMemo, useState } from "react";
import usePageTitle from "../utils/usePageTitle";
import { Link, useNavigate, useParams } from "react-router-dom";
import { message } from "antd";
import { Button, Skeleton, PriceChange, BitFace, BitMessage } from "../components/ui";
import {
  fetchUserData,
  addCryptoToWatchlist,
  deleteCryptoFromWatchlist,
} from "../services/userAPI.jsx";
import { fetchCryptoDetailsDatabase } from "../services/cryptoAPI.jsx";
import { ExternalLink, Clock3 } from "lucide-react";
import PropTypes from "prop-types";
import { formatAUD } from "../utils/currency";
import { demoNews, isDemoMode } from "../demo/demoStore";
import { newsSentiment } from "../utils/sentiment";
import { cn } from "../utils/cn";

const CryptoGraph = lazy(() => import("../components/CryptoGraph.jsx"));
const RSIGraph = lazy(() => import("../components/CryptoIndicatorGraph.jsx"));
const ChartLoading = () => <Skeleton className="h-80 w-full" />;

const formatCurrency = (value, { compact = false } = {}) => formatAUD(value, { compact });

const formatNumber = (value, { compact = false, suffix = "" } = {}) => {
  if (!Number.isFinite(value)) return "—";

  if (compact && Math.abs(value) >= 1000) {
    return `${new Intl.NumberFormat("en-US", {
      notation: "compact",
      maximumFractionDigits: 2,
    }).format(value)}${suffix}`;
  }

  return `${value.toLocaleString(undefined, {
    maximumFractionDigits: Math.abs(value) < 1 ? 4 : 2,
  })}${suffix}`;
};

const formatDateWithRelative = (date) => {
  if (!date) return "—";

  const givenDate = new Date(date);
  if (Number.isNaN(givenDate.getTime())) return "—";

  const formatter = new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });

  const now = new Date();
  const diffMs = now.getTime() - givenDate.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  const diffMonths = Math.floor(diffDays / 30.44);
  const diffYears = Math.floor(diffMonths / 12);

  let relative;
  if (diffYears >= 1) {
    relative = `${diffYears} year${diffYears === 1 ? "" : "s"} ago`;
  } else if (diffMonths >= 1) {
    relative = `${diffMonths} month${diffMonths === 1 ? "" : "s"} ago`;
  } else if (diffDays > 0) {
    relative = `${diffDays} day${diffDays === 1 ? "" : "s"} ago`;
  } else {
    relative = "today";
  }

  return `${formatter.format(givenDate)} (${relative})`;
};

const CoinDescription = ({ description }) => {
  const [isExpanded, setIsExpanded] = useState(false);

  if (typeof description !== "string" || description.trim().length === 0) {
    return <p className="text-muted">No description available.</p>;
  }

  const paragraphs = description
    .replaceAll("\r\n", "\n")
    .split("\n")
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);

  const visibleParagraphs = isExpanded ? paragraphs : paragraphs.slice(0, 2);

  return (
    <div className="space-y-3">
      {visibleParagraphs.map((paragraph, index) => (
        <p key={index} className="leading-relaxed">
          {paragraph}
        </p>
      ))}

      {paragraphs.length > 2 && (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setIsExpanded((prev) => !prev)}
          className="self-start"
        >
          {isExpanded ? "Show less" : "Show more"}
        </Button>
      )}
    </div>
  );
};

CoinDescription.propTypes = {
  description: PropTypes.string,
};

const mapCommunityLinks = (linksObject) => {
  if (!linksObject || typeof linksObject !== "object") return [];
  return Object.entries(linksObject)
    .filter(([, value]) => Boolean(value))
    .map(([key, value]) => ({
      label: key.charAt(0).toUpperCase() + key.slice(1),
      href: value,
    }));
};

const mapWebsiteLinks = (links) => {
  if (!links) return [];
  const array = Array.isArray(links) ? links : [links];
  return array
    .filter(Boolean)
    .map((link) => {
      try {
        const url = new URL(link);
        return {
          label: url.hostname.replace(/^www\./, ""),
          href: link,
        };
      // eslint-disable-next-line no-unused-vars
      } catch (error) {
        return {
          label: link,
          href: link,
        };
      }
    });
};

const CryptoDetailsPage = () => {
  const { cryptoId } = useParams();
  const [cryptoData, setCryptoData] = useState(null);
  const [news, setNews] = useState([]);
  const [isCryptoLoading, setIsCryptoLoading] = useState(true);
  const [isNewsLoading, setIsNewsLoading] = useState(true);
  const sentiment = useMemo(() => newsSentiment(news), [news]);
  const [error, setError] = useState(null);
  const [watchlistEntry, setWatchlistEntry] = useState(null);
  const [isTogglingWatchlist, setIsTogglingWatchlist] = useState(false);
  const [holding, setHolding] = useState(null);
  const navigate = useNavigate();
  usePageTitle(cryptoData?.name || "Coin");

  useEffect(() => {
    let isMounted = true;

    const loadData = async () => {
      setIsCryptoLoading(true);
      setIsNewsLoading(true);
      setError(null);

      try {
        const [cryptoResponse, user] = await Promise.all([
          fetchCryptoDetailsDatabase(cryptoId, "cryptoDetails"),
          fetchUserData().catch(() => null),
        ]);

        if (!isMounted) return;

        if (!cryptoResponse || !cryptoResponse.id) {
          throw new Error("Unable to locate cryptocurrency details.");
        }

        setCryptoData(cryptoResponse);

        if (user?.watchlist) {
          const entry = user.watchlist.find(
            (item) => item.cryptoId === cryptoId
          );
          setWatchlistEntry(entry || null);
        } else {
          setWatchlistEntry(null);
        }
        const owned = (user?.wallet || []).find((item) => item.cryptoId === cryptoId);
        setHolding(owned ? parseFloat(owned.amount ?? owned.quantity ?? 0) || null : null);

        try {
          if (isDemoMode()) {
            setNews(demoNews.filter((article) =>
              article.tickers?.includes((cryptoResponse.symbol || "").toUpperCase())
            ));
            setIsNewsLoading(false);
            return;
          }
          const symbol = (cryptoResponse.symbol || "").toUpperCase();
          if (symbol) {
            const response = await fetch(`/api/news/${symbol}?limit=5`);
            if (!response.ok) {
              throw new Error("Failed to fetch news");
            }
            const newsData = await response.json();
            if (isMounted) {
              setNews(Array.isArray(newsData) ? newsData : []);
            }
          } else {
            setNews([]);
          }
        } catch (newsError) {
          console.error("Error loading news:", newsError);
          if (isMounted) {
            setNews([]);
          }
        } finally {
          if (isMounted) {
            setIsNewsLoading(false);
          }
        }
      } catch (err) {
        console.error("Crypto details error:", err);
        if (isMounted) {
          setError(err.message || "Failed to load crypto details");
          setCryptoData(null);
          setIsNewsLoading(false);
        }
      } finally {
        if (isMounted) {
          setIsCryptoLoading(false);
        }
      }
    };

    loadData();

    return () => {
      isMounted = false;
    };
  }, [cryptoId]);

  const inWatchlist = Boolean(watchlistEntry);

  const handleWatchlistToggle = async () => {
    if (!cryptoData || isTogglingWatchlist) return;

    try {
      setIsTogglingWatchlist(true);
      if (inWatchlist) {
        await deleteCryptoFromWatchlist(watchlistEntry);
        setWatchlistEntry(null);
        message.success(`${cryptoData.name} removed from your watchlist`);
      } else {
        await addCryptoToWatchlist({
          id: cryptoData.id,
          name: cryptoData.name,
          symbol: cryptoData.symbol,
          image: cryptoData.image,
        });
        const user = await fetchUserData().catch(() => null);
        const entry = user?.watchlist?.find((item) => item.cryptoId === cryptoId);
        setWatchlistEntry(entry || null);
        message.success(`${cryptoData.name} added to your watchlist`);
      }
    } catch (err) {
      console.error("Watchlist toggle failed:", err);
      message.error(
        err.message || "We couldn't update your watchlist. Please try again."
      );
    } finally {
      setIsTogglingWatchlist(false);
    }
  };

  const marketStats = useMemo(() => {
    if (!cryptoData) return [];

    return [
      {
        label: "Rank",
        value: cryptoData.market_cap_rank ? `#${cryptoData.market_cap_rank}` : "—",
        meaning: "Its place among all coins, by market value",
      },
      {
        label: "Market value",
        value: formatCurrency(cryptoData.market_cap, { compact: true }),
        meaning: "The price × every coin in circulation (also called market cap)",
      },
      {
        label: "Traded in 24 hours",
        value: formatCurrency(cryptoData.total_volume, { compact: true }),
        meaning: "How much was bought and sold across exchanges",
      },
      {
        label: "Coins in circulation",
        value: formatNumber(cryptoData.circulating_supply, {
          compact: true,
          suffix: ` ${cryptoData.symbol?.toUpperCase() || ""}`,
        }),
        meaning: "Coins that exist and can be traded today",
      },
      {
        label: "Maximum supply",
        value: Number.isFinite(cryptoData.max_supply)
          ? formatNumber(cryptoData.max_supply, {
              compact: true,
              suffix: ` ${cryptoData.symbol?.toUpperCase() || ""}`,
            })
          : "No fixed limit",
        meaning: "The most that will ever exist",
      },
    ];
  }, [cryptoData]);

  const priceRanges = useMemo(() => {
    if (!cryptoData) return [];

    const ranges = [
      {
        label: "Today's range",
        value: `${formatCurrency(cryptoData.low_24h)} – ${formatCurrency(
          cryptoData.high_24h
        )}`,
      },
    ];

    if (Number.isFinite(cryptoData.low_7d) && Number.isFinite(cryptoData.high_7d)) {
      ranges.push({
        label: "This week's range",
        value: `${formatCurrency(cryptoData.low_7d)} – ${formatCurrency(
          cryptoData.high_7d
        )}`,
      });
    }

    ranges.push(
      {
        label: "Highest ever",
        value: (
          <div className="flex flex-col items-end">
            <span>{formatCurrency(cryptoData.ath)}</span>
            <span className="text-sm text-muted">
              {formatDateWithRelative(cryptoData.ath_date)}
            </span>
          </div>
        ),
        change: cryptoData.ath_change_percentage,
      },
      {
        label: "Lowest ever",
        value: (
          <div className="flex flex-col items-end">
            <span>{formatCurrency(cryptoData.atl)}</span>
            <span className="text-sm text-muted">
              {formatDateWithRelative(cryptoData.atl_date)}
            </span>
          </div>
        ),
        change: cryptoData.atl_change_percentage,
      }
    );

    // Leave out any range the feed didn't send, rather than showing a row of dashes.
    const known = {
      "Highest ever": Number.isFinite(cryptoData.ath),
      "Lowest ever": Number.isFinite(cryptoData.atl),
      "Today's range": Number.isFinite(cryptoData.low_24h) && Number.isFinite(cryptoData.high_24h),
    };
    return ranges.filter((range) => known[range.label] !== false);
  }, [cryptoData]);

  const websiteLinks = useMemo(
    () => mapWebsiteLinks(cryptoData?.homepageLink),
    [cryptoData]
  );

  const communityLinks = useMemo(
    () => mapCommunityLinks(cryptoData?.communityLinks),
    [cryptoData]
  );

  if (isCryptoLoading) {
    return (
      <div className="mx-auto max-w-[720px] space-y-4 px-6 py-10">
        <Skeleton className="h-14 w-72" />
        <Skeleton className="h-20 w-full" />
        <Skeleton className="h-80 w-full" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-lg px-6 py-12">
        <BitMessage
          mood="error"
          title="We couldn't load this coin"
          action={<Button onClick={() => window.location.reload()}>Try again</Button>}
        >
          {error}
        </BitMessage>
      </div>
    );
  }

  if (!cryptoData) {
    return null;
  }

  const percentageChange24h = Number.parseFloat(
    cryptoData.price_change_percentage_24h_in_currency
  );
  const symbol = cryptoData.symbol?.toUpperCase() || "";
  const sentimentTone =
    sentiment?.label === "Positive"
      ? "text-up"
      : sentiment?.label === "Negative"
        ? "text-down"
        : "text-cream";

  // Bit's plain-words summary: what the coin is, how it's moving, and what you own.
  const firstSentence = (() => {
    const text = typeof cryptoData.description === "string" ? cryptoData.description.trim() : "";
    const sentence = text.split(/(?<=[.!?])\s+/)[0] || "";
    return sentence.length > 0 && sentence.length <= 200 ? sentence : "";
  })();
  const weekChange = Number.parseFloat(cryptoData.price_change_percentage_7d_in_currency);
  const move = (value, when) =>
    `${value >= 0 ? "up" : "down"} ${Math.abs(value).toFixed(1)}% ${when}`;
  const movement = Number.isFinite(percentageChange24h)
    ? `It's ${move(percentageChange24h, "today")}${
        Number.isFinite(weekChange) ? ` and ${move(weekChange, "this week")}` : ""
      }.`
    : "";
  const owned = holding
    ? ` You own ${formatNumber(holding)} ${symbol}, worth ${formatCurrency(holding * cryptoData.current_price)}.`
    : "";
  const summary = [firstSentence, movement].filter(Boolean).join(" ") + owned;

  const linkClass =
    "inline-flex min-h-[44px] items-center gap-1.5 border border-neutral-300 px-3 text-sm text-cream hover:border-amber hover:text-amber";
  const subHeading = "mb-3 text-sm font-medium text-muted";

  return (
    <div className="mx-auto max-w-[720px] px-4 pb-16 pt-6 sm:px-6">
      <p className="mb-3 text-sm">
        <Link to="/cryptos" className="inline-flex min-h-[44px] items-center text-muted underline decoration-rule underline-offset-4 hover:text-cream">
          All coins
        </Link>
      </p>

      <div className="flex flex-wrap items-center gap-3">
        <img
          src={cryptoData.image || "/default-crypto-icon.png"}
          alt=""
          className="h-9 w-9 object-contain"
          onError={(event) => {
            event.currentTarget.src = "/default-crypto-icon.png";
          }}
        />
        <h1>{cryptoData.name}</h1>
        <span className="text-muted">{symbol}</span>
      </div>
      <p className="mt-2 flex flex-wrap items-baseline gap-x-5 gap-y-1">
        <span className="font-display text-[4rem] leading-none tabular">
          {formatCurrency(cryptoData.current_price)}
        </span>
        <span className="flex items-baseline gap-2">
          <PriceChange value={percentageChange24h} className="font-normal" />
          <span className="text-muted">today</span>
        </span>
      </p>

      {summary && (
        <p className="mt-5 text-[17px] leading-relaxed">
          <BitFace
            mood={percentageChange24h >= 0 ? "happy" : "thinking"}
            className="mr-2 text-xl"
          />
          {summary}
        </p>
      )}

      {/* On phones the buttons come before the chart, so they're on the first screen. */}
      <div className="flex flex-col">
      <section aria-label={`${cryptoData.name} price chart`} className="order-2 mt-8 sm:order-1">
        <Suspense fallback={<ChartLoading />}>
          <CryptoGraph cryptoId={cryptoId} />
        </Suspense>
      </section>

      <div className="order-1 mt-6 flex flex-wrap gap-3 sm:order-2 sm:mt-7">
        <Button
          size="lg"
          onClick={() =>
            navigate("/chat/new", {
              state: { isNewChat: true, initialPrompt: `How is ${cryptoData.name} doing?` },
            })
          }
        >
          Ask Bit about {cryptoData.name}
        </Button>
        <Button
          size="lg"
          variant="outline"
          onClick={handleWatchlistToggle}
          loading={isTogglingWatchlist}
        >
          {inWatchlist ? "Remove from watchlist" : "Add to watchlist"}
        </Button>
      </div>
      </div>

      <details className="group mt-12 border-y border-rule">
        <summary className="flex min-h-[56px] cursor-pointer list-none items-center gap-3 py-3 [&::-webkit-details-marker]:hidden">
          <span aria-hidden="true" className="text-amber transition-transform group-open:rotate-90">
            ›
          </span>
          <span>More details</span>
          <span className="text-sm text-muted">market size, trading, momentum, news</span>
        </summary>

        <div className="space-y-10 pb-8 pt-4">
          <section aria-labelledby="key-numbers">
            <h2 id="key-numbers" className={subHeading}>Key numbers</h2>
            <dl className="divide-y divide-rule border-y border-rule">
              {marketStats.map((stat) => (
                <div key={stat.label} className="flex items-baseline justify-between gap-4 py-3">
                  <dt>
                    {stat.label}
                    <span className="block text-sm text-muted">{stat.meaning}</span>
                  </dt>
                  <dd className="text-right tabular">{stat.value}</dd>
                </div>
              ))}
              <div className="flex items-baseline justify-between gap-4 py-3">
                <dt>
                  News mood
                  <span className="block text-sm text-muted">
                    Whether recent stories read as good or bad news
                  </span>
                </dt>
                <dd className={cn("text-right", sentimentTone)}>
                  {isNewsLoading ? "…" : sentiment ? sentiment.label : "No recent news"}
                </dd>
              </div>
            </dl>
          </section>

          <section aria-labelledby="price-history">
            <h2 id="price-history" className={subHeading}>How the price has moved</h2>
            <dl className="divide-y divide-rule border-y border-rule">
              {priceRanges.map((range) => (
                <div key={range.label} className="flex items-start justify-between gap-4 py-3">
                  <dt>{range.label}</dt>
                  <dd className="flex items-start gap-3 text-right tabular">
                    <div>{range.value}</div>
                    {Number.isFinite(range.change) && (
                      <PriceChange value={range.change} className="font-normal" />
                    )}
                  </dd>
                </div>
              ))}
            </dl>
          </section>

          <section aria-labelledby="momentum">
            <h2 id="momentum" className={subHeading}>Momentum (RSI, 14 days)</h2>
            <p className="mb-3 text-sm text-muted">
              RSI runs from 0 to 100. Above 70 usually means the price rose fast and may cool off;
              below 30 means it fell fast and may bounce.
            </p>
            <Suspense fallback={<ChartLoading />}>
              <RSIGraph cryptoId={cryptoData.id} />
            </Suspense>
          </section>

          <section aria-labelledby="about">
            <h2 id="about" className={subHeading}>About {cryptoData.name}</h2>
            <CoinDescription description={cryptoData.description} />
            {(websiteLinks.length > 0 || communityLinks.length > 0) && (
              <div className="mt-4 flex flex-wrap gap-2">
                {[...websiteLinks, ...communityLinks].map((link) => (
                  <a key={link.href} href={link.href} target="_blank" rel="noopener noreferrer" className={linkClass}>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    {link.label}
                  </a>
                ))}
              </div>
            )}
          </section>

          <section aria-labelledby="coin-news">
            <h2 id="coin-news" className={subHeading}>News about {cryptoData.name}</h2>
            {isNewsLoading ? (
              <div className="space-y-2">
                {Array.from({ length: 3 }).map((_, index) => (
                  <Skeleton key={index} className="h-16 w-full" />
                ))}
              </div>
            ) : news.length > 0 ? (
              <ul className="divide-y divide-rule border-y border-rule">
                {news.map((article) => (
                  <li key={article._id || article.url}>
                    {/* Sample stories in the demo have no article to open, so they aren't links. */}
                    {React.createElement(
                      article.url ? "a" : "div",
                      {
                        ...(article.url ? { href: article.url, target: "_blank", rel: "noopener noreferrer" } : {}),
                        className: "group/news block py-3",
                      },
                      <>
                      <h3 className={article.url ? "text-cream group-hover/news:text-amber" : "text-cream"}>{article.title}</h3>
                      <p className="mt-1 flex flex-wrap items-center gap-x-3 text-sm text-muted">
                        <span>{article.source || "Unknown source"}</span>
                        {article.published_at && (
                          <span className="flex items-center gap-1">
                            <Clock3 className="h-3 w-3" aria-hidden="true" />
                            {new Date(article.published_at).toLocaleDateString("en-AU")}
                          </span>
                        )}
                      </p>
                      </>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-muted">No recent news about {cryptoData.name}.</p>
            )}
          </section>
        </div>
      </details>
    </div>
  );
};

export default CryptoDetailsPage;
