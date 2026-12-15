// News sentiment for a coin: the average sentiment score of its recent articles.
// Scores run from -1 (negative) to 1 (positive); the news service stores them per article.
export const newsSentiment = (articles) => {
  const scores = (Array.isArray(articles) ? articles : [])
    .map((a) => Number(a?.sentiment_score))
    .filter((n) => Number.isFinite(n));
  if (scores.length === 0) return null;
  const average = scores.reduce((sum, n) => sum + n, 0) / scores.length;
  const label = average >= 0.15 ? "Positive" : average <= -0.15 ? "Negative" : "Neutral";
  return { label, average, count: scores.length };
};
