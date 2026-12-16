// Colours and styles shared by every recharts chart, matching the terminal theme.
export const CHART = {
  screen: "#0A0B08",
  panel: "#10120D",
  rule: "#3B3A2A",
  amber: "#FFB000",
  cream: "#EDE6CF",
  muted: "#9A9580",
  bit: "#7FD8FF",
  up: "#5FE08A",
  down: "#FF6B6B",
};

// Series colours for pies and multi-line charts, in order of use.
export const SERIES = [
  "#FFB000",
  "#7FD8FF",
  "#5FE08A",
  "#FF6B6B",
  "#EDE6CF",
  "#C792EA",
  "#FF8F40",
  "#9A9580",
];

export const FONT = '"IBM Plex Mono", ui-monospace, monospace';

export const tick = { fill: CHART.muted, fontSize: 11, fontFamily: FONT };

export const tooltipProps = {
  contentStyle: {
    background: CHART.panel,
    border: `1px solid ${CHART.amber}`,
    borderRadius: 0,
    fontFamily: FONT,
    fontSize: 12,
    color: CHART.cream,
  },
  labelStyle: { color: CHART.amber, fontWeight: 700 },
  itemStyle: { color: CHART.cream },
  cursor: { stroke: CHART.amber, strokeDasharray: "3 3" },
};

export const legendStyle = { fontFamily: FONT, fontSize: 12, color: CHART.cream };
