import React, { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { message } from "antd";
import { Button, Card, Skeleton, PriceChange, Badge, BitMessage } from "../components/ui";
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
    return <p className="text-sm text-neutral-500">No description available.</p>;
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
        <p key={index} className="text-sm leading-relaxed text-neutral-700">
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
          {isExpanded ? "Show Less" : "Show More"}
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
        label: "Market Cap",
        value: formatCurrency(cryptoData.market_cap, { compact: true }),
      },
      {
        label: "24h Volume",
        value: formatCurrency(cryptoData.total_volume, { compact: true }),
      },
      {
        label: "Fully Diluted Valuation",
        value: formatCurrency(cryptoData.fully_diluted_valuation, {
          compact: true,
        }),
      },
      {
        label: "Circulating Supply",
        value: formatNumber(cryptoData.circulating_supply, {
          compact: true,
          suffix: ` ${cryptoData.symbol?.toUpperCase() || ""}`,
        }),
      },
      {
        label: "Total Supply",
        value: formatNumber(cryptoData.total_supply, {
          compact: true,
          suffix: ` ${cryptoData.symbol?.toUpperCase() || ""}`,
        }),
      },
      {
        label: "Max Supply",
        value: formatNumber(cryptoData.max_supply, {
          compact: true,
          suffix: ` ${cryptoData.symbol?.toUpperCase() || ""}`,
        }),
      },
    ];
  }, [cryptoData]);

  const priceRanges = useMemo(() => {
    if (!cryptoData) return [];

    const ranges = [
      {
        label: "24h Range",
        value: `${formatCurrency(cryptoData.low_24h)} – ${formatCurrency(
          cryptoData.high_24h
        )}`,
      },
    ];

    if (Number.isFinite(cryptoData.low_7d) && Number.isFinite(cryptoData.high_7d)) {
      ranges.push({
        label: "7d Range",
        value: `${formatCurrency(cryptoData.low_7d)} – ${formatCurrency(
          cryptoData.high_7d
        )}`,
      });
    }

    ranges.push(
      {
        label: "All-Time High",
        value: (
          <div className="flex flex-col items-end">
            <span>{formatCurrency(cryptoData.ath)}</span>
            <span className="text-xs text-neutral-500">
              {formatDateWithRelative(cryptoData.ath_date)}
            </span>
          </div>
        ),
        change: cryptoData.ath_change_percentage,
      },
      {
        label: "All-Time Low",
        value: (
          <div className="flex flex-col items-end">
            <span>{formatCurrency(cryptoData.atl)}</span>
            <span className="text-xs text-neutral-500">
              {formatDateWithRelative(cryptoData.atl_date)}
            </span>
          </div>
        ),
        change: cryptoData.atl_change_percentage,
      }
    );

    return ranges;
  }, [cryptoData]);

  const categoryBadges = useMemo(() => {
    if (!Array.isArray(cryptoData?.categories)) return [];
    return cryptoData.categories.filter(Boolean).slice(0, 8);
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
      <div className="mx-auto max-w-6xl space-y-4 px-4 py-5">
        <Skeleton className="h-14 w-72" />
        <Skeleton className="h-20 w-full" />
        <Skeleton className="h-80 w-full" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-lg px-4 py-10">
        <Card title="Error">
          <BitMessage
            mood="error"
            title="We couldn't load this crypto"
            action={<Button onClick={() => window.location.reload()}>Try Again</Button>}
          >
            {error}
          </BitMessage>
        </Card>
      </div>
    );
  }

  if (!cryptoData) {
    return null;
  }

  const percentageChange24h = Number.parseFloat(
    cryptoData.price_change_percentage_24h_in_currency
  );
  const reportedChange = Number.parseFloat(cryptoData.price_change_24h);
  // Work the dollar move out from the percentage when the feed leaves it out.
  const priceChange24h = Number.isFinite(reportedChange)
    ? reportedChange
    : Number.isFinite(percentageChange24h) && Number.isFinite(cryptoData.current_price)
      ? cryptoData.current_price - cryptoData.current_price / (1 + percentageChange24h / 100)
      : NaN;
  const primaryWebsite = websiteLinks[0]?.href;
  const symbol = cryptoData.symbol?.toUpperCase() || "";
  const sentimentTone =
    sentiment?.label === "Positive"
      ? "text-up"
      : sentiment?.label === "Negative"
        ? "text-down"
        : "text-cream";

  const linkClass =
    "inline-flex items-center gap-1.5 border border-rule px-2 py-1 text-xs uppercase text-cream hover:border-amber hover:text-amber";

  const stripCell = "border-rule px-3 py-2";

  return (
    <div className="mx-auto max-w-6xl space-y-4 px-4 py-5">
      <section className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-3">
            <img
              src={cryptoData.image || "/default-crypto-icon.png"}
              alt=""
              className="h-10 w-10 object-contain"
              onError={(event) => {
                event.currentTarget.src = "/default-crypto-icon.png";
              }}
            />
            <h1 className="font-display text-5xl leading-none text-amber">{cryptoData.name}</h1>
            <Badge>{symbol}</Badge>
          </div>
          {categoryBadges.length > 0 && (
            <p className="mt-2 text-xs uppercase text-muted">
              {categoryBadges.join(" · ")}
            </p>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {primaryWebsite && (
            <a href={primaryWebsite} target="_blank" rel="noopener noreferrer" className={cn(linkClass, "min-h-[40px] px-3")}>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" /> Official Site
            </a>
          )}
          <Button
            onClick={handleWatchlistToggle}
            loading={isTogglingWatchlist}
            variant={inWatchlist ? "outline" : "primary"}
          >
            {inWatchlist ? "Remove from Watchlist" : "Add to Watchlist"}
          </Button>
        </div>
      </section>

      <section className="term-panel">
        <div className="flex flex-wrap items-end gap-x-6 gap-y-2 px-3 pb-3 pt-2">
          <p className="font-display text-7xl leading-none text-cream tabular">
            {formatCurrency(cryptoData.current_price)}
          </p>
          <div className="flex items-center gap-3 pb-2">
            <PriceChange value={percentageChange24h || 0} className="text-lg" />
            <span className="text-sm text-muted">
              {Number.isFinite(priceChange24h)
                ? `${priceChange24h >= 0 ? "+" : "−"}${formatCurrency(Math.abs(priceChange24h))}`
                : "—"}{" "}
              24h
            </span>
          </div>
        </div>
        <dl className="grid grid-cols-2 border-t border-rule text-sm md:grid-cols-4">
          <div className={cn(stripCell, "border-r")}>
            <dt className="term-label">Rank</dt>
            <dd className="mt-1 font-bold">#{cryptoData.market_cap_rank || "—"}</dd>
          </div>
          <div className={cn(stripCell, "md:border-r")}>
            <dt className="term-label">News sentiment</dt>
            <dd className={cn("mt-1 font-bold", sentimentTone)}>
              {isNewsLoading ? "…" : sentiment ? sentiment.label : "No recent news"}
              {sentiment && !isNewsLoading && (
                <span className="ml-2 text-xs font-normal text-muted">
                  ({sentiment.count} article{sentiment.count === 1 ? "" : "s"})
                </span>
              )}
            </dd>
          </div>
          {marketStats.slice(0, 2).map((stat, index) => (
            <div
              key={stat.label}
              className={cn(stripCell, "border-t md:border-t-0", index === 0 && "border-r")}
            >
              <dt className="term-label">{stat.label}</dt>
              <dd className="mt-1 font-bold tabular">{stat.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <Card focus title={`${cryptoData.name} Price Chart`} titleRight="AUD">
        <div className="p-3">
          <Suspense fallback={<ChartLoading />}>
            <CryptoGraph cryptoId={cryptoId} />
          </Suspense>
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Key Metrics">
          <dl className="divide-y divide-rule text-sm">
            {marketStats.map((stat) => (
              <div key={stat.label} className="flex items-baseline justify-between gap-4 px-3 py-2">
                <dt className="text-muted">{stat.label}</dt>
                <dd className="text-right font-bold tabular">{stat.value}</dd>
              </div>
            ))}
          </dl>
        </Card>

        <Card title="Price Performance">
          <dl className="divide-y divide-rule text-sm">
            {priceRanges.map((range) => (
              <div key={range.label} className="flex items-start justify-between gap-4 px-3 py-2">
                <dt className="text-muted">{range.label}</dt>
                <dd className="flex items-start gap-3 text-right tabular">
                  <div>{range.value}</div>
                  {Number.isFinite(range.change) && <PriceChange value={range.change} />}
                </dd>
              </div>
            ))}
          </dl>
        </Card>
      </div>

      <Card title={`About ${cryptoData.name}`}>
        <div className="space-y-4 p-3">
          <CoinDescription description={cryptoData.description} />
          <div className="grid gap-4 border-t border-rule pt-3 sm:grid-cols-2">
            <div>
              <h2 className="term-label mb-2">Official Links</h2>
              <div className="flex flex-wrap gap-2">
                {websiteLinks.map((link) => (
                  <a key={link.href} href={link.href} target="_blank" rel="noopener noreferrer" className={linkClass}>
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    {link.label}
                  </a>
                ))}
                {websiteLinks.length === 0 && <span className="text-sm text-muted">N/A</span>}
              </div>
            </div>
            <div>
              <h2 className="term-label mb-2">Communities</h2>
              <div className="flex flex-wrap gap-2">
                {communityLinks.map((link) => (
                  <a key={link.href} href={link.href} target="_blank" rel="noopener noreferrer" className={linkClass}>
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    {link.label}
                  </a>
                ))}
                {communityLinks.length === 0 && <span className="text-sm text-muted">N/A</span>}
              </div>
            </div>
          </div>
        </div>
      </Card>

      <Card title={`${symbol} RSI Indicator`} titleRight="14-day">
        <div className="p-3">
          <Suspense fallback={<ChartLoading />}>
            <RSIGraph cryptoId={cryptoData.id} />
          </Suspense>
        </div>
      </Card>

      <Card title="Latest News" titleRight="CryptoChat news engine">
        {isNewsLoading ? (
          <div className="space-y-2 p-3">
            {Array.from({ length: 3 }).map((_, index) => (
              <Skeleton key={index} className="h-16 w-full" />
            ))}
          </div>
        ) : news.length > 0 ? (
          <ul className="divide-y divide-rule">
            {news.map((article) => (
              <li key={article._id || article.url}>
                <a
                  href={article.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block px-3 py-2.5 hover:bg-selected"
                >
                  <div className="flex flex-wrap items-center gap-x-3 text-xs">
                    <span className="text-amber">{article.source || "Unknown Source"}</span>
                    {article.published_at && (
                      <span className="flex items-center gap-1 text-muted">
                        <Clock3 className="h-3 w-3" aria-hidden="true" />
                        {new Date(article.published_at).toLocaleDateString("en-AU")}
                      </span>
                    )}
                    {article.tickers?.length > 0 && (
                      <span className="text-bit">{article.tickers.join(" ")}</span>
                    )}
                  </div>
                  <h3 className="mt-1 font-bold text-cream">{article.title}</h3>
                  <p className="mt-1 line-clamp-2 text-sm text-muted">{article.summary}</p>
                </a>
              </li>
            ))}
          </ul>
        ) : (
          <BitMessage mood="empty" title="Quiet wire">
            No related news articles right now. Check back soon!
          </BitMessage>
        )}
      </Card>
    </div>
  );
};

export default CryptoDetailsPage;
