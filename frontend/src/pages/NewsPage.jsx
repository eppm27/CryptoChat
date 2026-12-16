import React, { useState, useEffect, useCallback } from "react";
import usePageTitle from "../utils/usePageTitle";
import { Skeleton, Button, BitMessage } from "../components/ui";
import PageHeader from "../components/PageHeader";
import { cn } from "../utils/cn";
import { demoNews, isDemoMode } from "../demo/demoStore";

const PAGE_SIZE = 10;
const TOPIC_LABELS = { all: "All", defi: "DeFi", nft: "NFTs" };

const NewsPage = () => {
  usePageTitle("News");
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

  const mood = (article) => {
    const score = Number(article?.sentiment_score);
    if (!Number.isFinite(score)) return null;
    if (score >= 0.15) return { label: "Positive", tone: "text-up" };
    if (score <= -0.15) return { label: "Negative", tone: "text-down" };
    return { label: "Neutral", tone: "text-muted" };
  };

  const NewsCard = ({ article }) => {
    const tag = mood(article);
    const when = article.published_at || article.publishedAt || article.createdAt;
    // Sample stories in the demo have no article to open, so they aren't links.
    const Wrapper = article.url ? "a" : "div";
    const linkProps = article.url
      ? { href: article.url, target: "_blank", rel: "noopener noreferrer" }
      : {};
    return (
      <li className="border-b border-rule">
        <Wrapper {...linkProps} className="group block py-5">
          <h2 className="text-[17px] font-medium leading-snug text-cream ">
            {article.title}
          </h2>
          {article.summary && (
            <p className="mt-1.5 line-clamp-2 text-muted">{article.summary}</p>
          )}
          <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
            {tag && <span className={tag.tone}>{tag.label}</span>}
            {article.source && <span>{article.source}</span>}
            {when && <span>{formatTimeAgo(when)}</span>}
            {article.tickers?.length > 0 && (
              <span>{article.tickers.slice(0, 4).join(" · ")}</span>
            )}
          </p>
        </Wrapper>
      </li>
    );
  };

  const LoadingSkeleton = () => (
    <div className="space-y-2 border-b border-rule py-5" aria-hidden="true">
      <Skeleton className="h-6 w-4/5" />
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-1/3" />
    </div>
  );

  return (
    <div className="px-4 pb-16 pt-10 sm:px-6">
      <div className="mx-auto max-w-[720px]">
        <PageHeader
          title="News"
          purpose="The latest crypto stories. Each one says whether it reads as good or bad news."
          section="coins"
        />

        <div className="mb-2 flex flex-wrap gap-x-5" role="group" aria-label="Filter by topic">
          {categories.map((category) => (
            <button
              key={category}
              onClick={() => setSelectedCategory(category)}
              aria-pressed={selectedCategory === category}
              className={cn(
                "min-h-[40px] whitespace-nowrap text-sm",
                selectedCategory === category
                  ? "text-cream shadow-[inset_0_-2px_0_#FFB000]"
                  : "text-muted hover:text-cream"
              )}
            >
              {TOPIC_LABELS[category] || category.charAt(0).toUpperCase() + category.slice(1)}
            </button>
          ))}
        </div>

        {loading ? (
          <div>
            {Array.from({ length: 5 }).map((_, idx) => (
              <LoadingSkeleton key={idx} />
            ))}
          </div>
        ) : error ? (
          <BitMessage
            mood="error"
            title="Failed to load news"
            className="border-y border-rule"
            action={<Button onClick={() => window.location.reload()}>Try again</Button>}
          >
            {error}
          </BitMessage>
        ) : filteredNews.length === 0 ? (
          <BitMessage
            mood="empty"
            title="No news found"
            className="border-y border-rule"
            action={
              selectedCategory !== "all" && (
                <Button variant="outline" onClick={() => setSelectedCategory("all")}>
                  Show all news
                </Button>
              )
            }
          >
            Nothing here right now. Try another topic, or check back later.
          </BitMessage>
        ) : (
          <ul className="border-t border-rule">
            {filteredNews.map((article, index) => (
              <NewsCard key={article._id || article.url || index} article={article} />
            ))}
          </ul>
        )}

        {!loading && !error && filteredNews.length > 0 && hasMore && (
          <div className="mt-8 text-center">
            <Button variant="outline" onClick={handleLoadMore} loading={isLoadingMore}>
              Load more
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};

export default NewsPage;
