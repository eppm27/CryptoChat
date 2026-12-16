// How much a holding's value moved today, given its value now and today's % change.
// The % is measured from yesterday's price, so yesterday's value is value / (1 + pct).
export const changeToday = (value, percent) => {
  const pct = parseFloat(percent);
  if (!Number.isFinite(pct) || pct <= -100) return 0;
  return value - value / (1 + pct / 100);
};
