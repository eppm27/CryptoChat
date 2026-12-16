import React, { useEffect, useState } from "react";
import { demoNews, isDemoMode } from "../demo/demoStore";

const NewsPreview = () => {
  const [newsList, setNewsList] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchNews = async () => {
      try {
        if (isDemoMode()) {
          setNewsList(demoNews.slice(0, 3));
          return;
        }
        const response = await fetch("/api/news");
        if (!response.ok) throw new Error("Failed to fetch news");
        const data = await response.json();
        setNewsList(data.slice(0, 3));
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchNews();
  }, []);

  if (loading) {
    return <p className="p-3 text-muted">loading news…</p>;
  }

  if (newsList.length === 0) {
    return <p className="p-3 text-muted">No news on the wire right now.</p>;
  }

  return (
    <ul className="divide-y divide-rule">
      {newsList.map((article) => {
        const score = Number(article.sentiment_score);
        const hasScore = Number.isFinite(score);
        const tone = !hasScore ? null : score >= 0.15 ? "POS" : score <= -0.15 ? "NEG" : "NEU";
        return (
          <li key={article._id || article.url}>
            <a
              href={article.url}
              target="_blank"
              rel="noopener noreferrer"
              className="block px-3 py-2.5 hover:bg-selected"
            >
              <div className="flex flex-wrap items-center gap-x-2 text-xs">
                {tone && (
                  <span
                    className={
                      tone === "POS" ? "text-up" : tone === "NEG" ? "text-down" : "text-muted"
                    }
                  >
                    [{score >= 0 ? "+" : ""}
                    {score.toFixed(2)} {tone}]
                  </span>
                )}
                {article.source && <span className="text-amber">{article.source}</span>}
              </div>
              <h3 className="mt-1 font-bold leading-snug text-cream">{article.title}</h3>
              <p className="mt-1 line-clamp-2 text-sm text-muted">{article.summary}</p>
            </a>
          </li>
        );
      })}
    </ul>
  );
};

export default NewsPreview;
