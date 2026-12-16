import { CHART } from "../utils/chartTheme";

// Sparkline colour: green when the line ends higher than it started, red when lower.
const GraphColour = (sparkline) => {
  if (!sparkline || sparkline.length < 2) return CHART.muted;

  const startPrice = sparkline[0].price;
  const endPrice = sparkline[sparkline.length - 1].price;

  if (endPrice > startPrice) return CHART.up;
  if (endPrice < startPrice) return CHART.down;
  return CHART.muted;
};

export default GraphColour;
