import React, { useState, useEffect, useCallback } from "react";
import { Card, Skeleton, Badge, Button } from "../components/ui";
import { cn } from "../utils/cn";
import { demoNews, isDemoMode } from "../demo/demoStore";

const PAGE_SIZE = 10;

const NewsPage = () => {
  const [newsList, setNewsList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [error, setError] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(true);

  const mergeArticles = useCallback((existing, incoming) => {
    const existingMap = new Map();
    existing.forEach((article) => {
      const key = article._id || article.url;
      if (key) {
        existingMap.set(key, article);
      }
    });

    incoming.forEach((article) => {
      const key = article._id || article.url;
      if (key && !existingMap.has(key)) {
        existingMap.set(key, article);
      }
    });

    return Array.from(existingMap.values()).sort((a, b) => {
      const dateA = new Date(
        a.published_at || a.publishedAt || a.createdAt || 0
      ).getTime();
      const dateB = new Date(
        b.published_at || b.publishedAt || b.createdAt || 0
      ).getTime();
      return dateB - dateA;
    });
  }, []);

  const fetchNews = useCallback(
    async ({ page: pageToFetch = 0, isInitial = false } = {}) => {
      if (isInitial) {
        setLoading(true);
        setError(null);
      } else {
        setIsLoadingMore(true);
      }

      try {
        if (isDemoMode()) {
          const data = pageToFetch === 0 ? demoNews : [];
          setNewsList((prev) => mergeArticles(pageToFetch === 0 ? [] : prev, data));
          setHasMore(false);
          setPage(pageToFetch);
          return data.length;
        }
        const params = new URLSearchParams({
          limit: PAGE_SIZE.toString(),
          offset: (pageToFetch * PAGE_SIZE).toString(),
        });

        const response = await fetch(`/api/news?${params.toString()}`);
        if (!response.ok) {
          throw new Error("Failed to fetch news");
        }
        const data = await response.json();

        setNewsList((prev) =>
          mergeArticles(pageToFetch === 0 ? [] : prev, data)
        );
        setHasMore(data.length === PAGE_SIZE);

        if (pageToFetch === 0) {
          setPage(0);
        } else {
          setPage(pageToFetch);
        }

        return data.length;
      } catch (err) {
        if (isInitial) {
          setError(err.message);
        } else {
          console.error("Load more news failed:", err);
        }
        return null;
      } finally {
        if (isInitial) {
          setLoading(false);
        } else {
          setIsLoadingMore(false);
        }
      }
    },
    [mergeArticles]
  );

  useEffect(() => {
    fetchNews({ page: 0, isInitial: true });
  }, [fetchNews]);

  const handleLoadMore = async () => {
    if (isLoadingMore || !hasMore) {
      return;
    }
    const nextPage = page + 1;
    const result = await fetchNews({ page: nextPage });
    if (result === null) {
      return;
    }
    if (result < PAGE_SIZE) {
      setHasMore(false);
    }
  };

  const categories = [
    "all",
    "bitcoin",
    "ethereum",
    "defi",
    "nft",
    "regulation",
  ];

  const filteredNews =
    selectedCategory === "all"
      ? newsList
      : newsList.filter(
          (article) =>
            article.tickers?.some((ticker) =>
              ticker.toLowerCase().includes(selectedCategory.toLowerCase())
            ) ||
            article.title
              .toLowerCase()
              .includes(selectedCategory.toLowerCase()) ||
            article.summary
              .toLowerCase()
              .includes(selectedCategory.toLowerCase())
        );

  const formatTimeAgo = (dateString) => {
    if (!dateString) return "";
    const date = new Date(dateString);
    const now = new Date();
    const diffInHours = Math.floor((now - date) / (1000 * 60 * 60));

    if (diffInHours < 1) return "Just now";
    if (diffInHours < 24) return `${diffInHours}h ago`;

    const diffInDays = Math.floor(diffInHours / 24);
    if (diffInDays < 7) return `${diffInDays}d ago`;

    return date.toLocaleDateString();
  };

  const NewsCard = ({ article }) => (
    <Card
      className="group cursor-pointer hover:border-amber"
      role="link"
      tabIndex={0}
      onClick={() => window.open(article.url, "_blank", "noopener,noreferrer")}
      onKeyDown={(event) => {
        if (event.key === "Enter") window.open(article.url, "_blank", "noopener,noreferrer");
      }}
    >
      <div className="p-4">
        {/* Header */}
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center gap-2 mb-2">
            {article.source && (
              <Badge variant="secondary" className="text-xs">
                {article.source}
              </Badge>
            )}
            {(article.published_at || article.publishedAt || article.createdAt) && (
              <span className="text-xs text-neutral-500">
                {formatTimeAgo(
                  article.published_at || article.publishedAt || article.createdAt
                )}
              </span>
            )}
          </div>
        </div>

        {/* Content */}
        <div className="space-y-3">
          <h2 className="text-lg font-semibold text-neutral-900 leading-tight group-hover:text-amber">
            {article.title}
          </h2>

          <p className="text-neutral-600 text-sm leading-relaxed line-clamp-3">
            {article.summary}
          </p>
        </div>

        {/* Tags */}
        {article.tickers && article.tickers.length > 0 && (
          <div className="mt-4 pt-3 border-t border-neutral-100">
            <div className="flex flex-wrap gap-1">
              {article.tickers.slice(0, 4).map((ticker) => (
                <span
                  key={ticker}
                  className="inline-flex items-center border border-rule px-1.5 text-xs text-bit"
                >
                  {ticker}
                </span>
              ))}
              {article.tickers.length > 4 && (
                <span className="inline-flex items-center px-1.5 text-xs text-muted">
                  +{article.tickers.length - 4}
                </span>
              )}
            </div>
          </div>
        )}

        {/* Read more indicator */}
        <div className="mt-4 flex items-center text-primary-600 text-sm font-medium">
          <span>Read more</span>
          <svg
            className="ml-1 h-4 w-4 group-hover:translate-x-1 transition-transform"
            viewBox="0 0 20 20"
            fill="currentColor"
          >
            <path
              fillRule="evenodd"
              d="M10.293 3.293a1 1 0 011.414 0l6 6a1 1 0 010 1.414l-6 6a1 1 0 01-1.414-1.414L14.586 11H3a1 1 0 110-2h11.586l-4.293-4.293a1 1 0 010-1.414z"
              clipRule="evenodd"
            />
          </svg>
        </div>
      </div>
    </Card>
  );

  const LoadingSkeleton = () => (
    <Card className="p-4">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Skeleton className="h-5 w-16" />
          <Skeleton className="h-4 w-12" />
        </div>
      </div>
      <div className="space-y-3">
        <Skeleton className="h-6 w-full" />
        <Skeleton className="h-6 w-4/5" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-3/4" />
      </div>
      <div className="mt-4 pt-3 border-t border-neutral-100">
        <div className="flex gap-2">
          <Skeleton className="h-6 w-12" />
          <Skeleton className="h-6 w-16" />
          <Skeleton className="h-6 w-14" />
        </div>
      </div>
    </Card>
  );

  return (
    <div className="min-h-screen p-4">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-2xl lg:text-3xl font-bold text-neutral-900 mb-2">
            Crypto News
          </h1>
          <p className="text-neutral-600 mb-6">
            Stay updated with the latest cryptocurrency news and market insights
          </p>

          {/* Category Filter */}
          <div className="no-scrollbar flex gap-1 overflow-x-auto pb-2" role="group" aria-label="Filter by topic">
            {categories.map((category) => (
              <button
                key={category}
                onClick={() => setSelectedCategory(category)}
                aria-pressed={selectedCategory === category}
                className={cn(
                  "min-h-[36px] whitespace-nowrap border px-3 text-sm uppercase",
                  selectedCategory === category
                    ? "border-amber bg-amber font-bold text-screen"
                    : "border-rule text-cream hover:border-amber hover:text-amber"
                )}
              >
                {category.charAt(0).toUpperCase() + category.slice(1)}
              </button>
            ))}
          </div>
        </div>

        {/* Content */}
        {loading ? (
          <div className="space-y-4">
            {Array.from({ length: 6 }).map((_, idx) => (
              <LoadingSkeleton key={idx} />
            ))}
          </div>
        ) : error ? (
          <Card className="p-6 text-center">
            <div className="mx-auto h-16 w-16 text-danger-400 mb-4">
              <svg fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
            </div>
            <h3 className="text-lg font-semibold text-neutral-900 mb-2">
              Failed to load news
            </h3>
            <p className="text-neutral-600 mb-4">{error}</p>
            <button
              onClick={() => window.location.reload()}
              className="min-h-[40px] bg-amber px-4 font-bold uppercase text-screen hover:bg-[#FFD36B]"
            >
              Try Again
            </button>
          </Card>
        ) : filteredNews.length === 0 ? (
          <Card className="p-8 text-center">
            <div className="mx-auto h-16 w-16 text-neutral-400 mb-4">
              <svg fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9a2 2 0 00-2-2h-2m-4-3H9M7 16h6M7 8h6v4H7V8z"
                />
              </svg>
            </div>
            <h3 className="text-lg font-semibold text-neutral-900 mb-2">
              No news found
            </h3>
            <p className="text-neutral-600 mb-4">
              No articles found for the selected category. Try selecting a
              different category.
            </p>
            <button
              onClick={() => setSelectedCategory("all")}
              className="min-h-[40px] bg-amber px-4 font-bold uppercase text-screen hover:bg-[#FFD36B]"
            >
              Show All News
            </button>
          </Card>
        ) : (
          <div className="space-y-4">
            {/* Featured Article */}
            {filteredNews.length > 0 && (
              <section className="term-panel-focus mb-4" aria-labelledby="featured-news">
                <h2 id="featured-news" className="term-title-focus">
                  Featured
                </h2>
                <a
                  href={filteredNews[0].url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group block p-5 hover:bg-selected"
                >
                  <p className="text-xs uppercase">
                    {filteredNews[0].source && (
                      <span className="text-amber">{filteredNews[0].source}</span>
                    )}
                    <span className="text-muted"> · Featured Article</span>
                  </p>
                  <h3 className="mt-2 font-display text-4xl leading-none text-cream group-hover:text-amber">
                    {filteredNews[0].title}
                  </h3>
                  <p className="mt-3 text-muted">{filteredNews[0].summary}</p>
                  <p className="mt-4 text-sm font-bold uppercase text-amber">
                    [Enter] Read Full Article
                  </p>
                </a>
              </section>
            )}

            {/* News Grid */}
            <div className="space-y-4">
              {filteredNews.slice(1).map((article, index) => (
                <NewsCard
                  key={article._id || article.url || index}
                  article={article}
                />
              ))}
            </div>
          </div>
        )}

        {/* Load More */}
        {!loading && !error && filteredNews.length > 0 && hasMore && (
          <div className="mt-8 text-center">
            <Button
              variant="outline"
              onClick={handleLoadMore}
              loading={isLoadingMore}
            >
              Load More Articles
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};

export default NewsPage;
