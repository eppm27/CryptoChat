import React, { useEffect, useMemo, useState } from "react";
import PropTypes from "prop-types";
import { message } from "antd";
import {
  Area,
  AreaChart,
  Bar,
  Brush,
  CartesianGrid,
  ComposedChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ChartCandlestick, ChartLine } from "lucide-react";
import { fetchCryptoGraphData } from "../services/cryptoAPI";
import { formatAUD } from "../utils/currency";
import { cn } from "../utils/cn";
import { CHART, tick, tooltipProps } from "../utils/chartTheme";
import { BitMessage, Button, Skeleton } from "./ui";

const periods = [
  { label: "24h", value: "1" },
  { label: "7d", value: "7" },
  { label: "30d", value: "30" },
  { label: "90d", value: "90" },
  { label: "Max", value: "365" },
];

const UP = CHART.up;
const DOWN = CHART.down;
const LINE = CHART.amber;

// A row of buttons where exactly one is selected.
const ToggleGroup = ({ label, value, options, onChange }) => (
  <div
    role="group"
    aria-label={label}
    className="inline-flex flex-wrap border border-rule"
  >
    {options.map((option) => (
      <button
        key={option.value}
        type="button"
        aria-label={option.ariaLabel || option.label}
        aria-pressed={value === option.value}
        onClick={() => onChange(option.value)}
        className={cn(
          "flex min-h-[32px] items-center px-3 text-xs uppercase",
          value === option.value
            ? "bg-amber font-bold text-screen"
            : "text-muted hover:text-amber"
        )}
      >
        {option.icon || option.label}
      </button>
    ))}
  </div>
);

ToggleGroup.propTypes = {
  label: PropTypes.string.isRequired,
  value: PropTypes.string.isRequired,
  options: PropTypes.arrayOf(
    PropTypes.shape({
      value: PropTypes.string.isRequired,
      label: PropTypes.string,
      ariaLabel: PropTypes.string,
      icon: PropTypes.node,
    })
  ).isRequired,
  onChange: PropTypes.func.isRequired,
};

// One candle: the bar spans low→high; draw the wick there and the body from open to close.
const Candle = ({ x, y, width, height, payload }) => {
  if (!payload || !Number.isFinite(y) || !Number.isFinite(height)) return null;
  const { open, close, high, low } = payload;
  const color = close >= open ? UP : DOWN;
  const range = high - low || 1;
  const toY = (price) => y + ((high - price) / range) * height;
  const bodyTop = toY(Math.max(open, close));
  const bodyHeight = Math.max(1, Math.abs(toY(open) - toY(close)));
  const centre = x + width / 2;
  const bodyWidth = Math.max(2, width * 0.7);
  return (
    <g>
      <line x1={centre} x2={centre} y1={y} y2={y + height} stroke={color} strokeWidth={1} />
      <rect
        x={centre - bodyWidth / 2}
        y={bodyTop}
        width={bodyWidth}
        height={bodyHeight}
        fill={close >= open ? CHART.screen : color}
        stroke={color}
        strokeWidth={1}
      />
    </g>
  );
};

Candle.propTypes = {
  x: PropTypes.number,
  y: PropTypes.number,
  width: PropTypes.number,
  height: PropTypes.number,
  payload: PropTypes.object,
};

const CandleTooltip = ({ active, payload }) => {
  if (!active || !payload?.length) return null;
  const candle = payload[0].payload;
  const row = (name, value) => (
    <div className="flex justify-between gap-4">
      <span className="text-muted">{name}</span>
      <span className="font-medium">{formatAUD(value, { cents: true })}</span>
    </div>
  );
  return (
    <div className="border border-amber bg-panel p-2 text-xs">
      <div className="mb-1 font-bold text-amber">{new Date(candle.time).toLocaleString("en-AU")}</div>
      {row("Open", candle.open)}
      {row("High", candle.high)}
      {row("Low", candle.low)}
      {row("Close", candle.close)}
    </div>
  );
};

CandleTooltip.propTypes = { active: PropTypes.bool, payload: PropTypes.array };

const CryptoGraph = ({ cryptoId }) => {
  const [selectedPeriod, setSelectedPeriod] = useState("7");
  const [graphDataCache, setGraphDataCache] = useState({});
  const [currentData, setCurrentData] = useState(null);
  const [graphData, setGraphData] = useState("price");
  const [graphType, setGraphType] = useState("line");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchGraphData = async () => {
      // Use cached data if available
      if (graphDataCache[selectedPeriod]) {
        setCurrentData(graphDataCache[selectedPeriod]);
        setIsLoading(false);
        setError(null);
        return;
      }

      setIsLoading(true);
      setError(null);

      try {
        const graphData = await fetchCryptoGraphData(cryptoId, selectedPeriod);

        if (!graphData || (!graphData.priceData && !graphData.ohlcData)) {
          throw new Error(`No graph data available for ${cryptoId}`);
        }

        setGraphDataCache((prev) => ({ ...prev, [selectedPeriod]: graphData }));
        setCurrentData(graphData);
      } catch (error) {
        console.error(`Error fetching graph data for ${cryptoId}:`, error);
        setError(error.message || "Failed to fetch crypto graph data");
        message.error(`Failed to load ${cryptoId} graph data: ${error.message}`);
      } finally {
        setIsLoading(false);
      }
    };

    fetchGraphData();
  }, [cryptoId, graphDataCache, selectedPeriod]);

  useEffect(() => {
    if (graphData === "marketCap") setGraphType("line");
  }, [graphData]);

  const isCandles = graphData === "price" && graphType === "candlestick";

  const series = useMemo(() => {
    if (!currentData) return [];
    if (isCandles) {
      return (currentData.ohlcData || []).map(([time, open, high, low, close]) => ({
        time,
        open,
        high,
        low,
        close,
        range: [low, high],
      }));
    }
    const points = graphData === "marketCap" ? currentData.marketCapData : currentData.priceData;
    return (points || []).map(([time, value]) => ({ time, value }));
  }, [currentData, graphData, isCandles]);

  const formatTime = (time) =>
    new Date(time).toLocaleString(
      "en-AU",
      selectedPeriod === "1" ? { hour: "numeric", minute: "2-digit" } : { day: "numeric", month: "short" }
    );

  const yAxis = (
    <YAxis
      domain={["auto", "auto"]}
      tickFormatter={(value) => formatAUD(value, { compact: true })}
      tick={tick}
      width={72}
      axisLine={false}
      tickLine={false}
    />
  );
  const xAxis = (
    <XAxis
      dataKey="time"
      type="number"
      scale="time"
      domain={["dataMin", "dataMax"]}
      tickFormatter={formatTime}
      tick={tick}
      stroke={CHART.rule}
      minTickGap={32}
    />
  );
  const brush = series.length > 20 && (
    <Brush dataKey="time" height={24} stroke={CHART.amber} fill={CHART.panel} tickFormatter={formatTime} travellerWidth={8} />
  );

  const title = graphData === "price" ? "Price (AUD)" : "Market Cap (AUD)";

  return (
    <div className="flex flex-col gap-2" data-testid="crypto-graph">
      <div className="flex flex-wrap justify-between gap-2">
        <ToggleGroup
          label="Chart data"
          value={graphData}
          onChange={setGraphData}
          options={[
            { value: "price", label: "Price", ariaLabel: "Price graph" },
            { value: "marketCap", label: "Market Cap", ariaLabel: "Market Cap graph" },
          ]}
        />
        <ToggleGroup
          label="Chart type"
          value={graphType}
          onChange={setGraphType}
          options={[
            { value: "line", ariaLabel: "line option", icon: <ChartLine className="h-5 w-5" /> },
            ...(graphData === "price"
              ? [{ value: "candlestick", ariaLabel: "candlestick option", icon: <ChartCandlestick className="h-5 w-5" /> }]
              : []),
          ]}
        />
      </div>

      {isLoading ? (
        <div className="h-[350px]">
          <Skeleton className="h-full w-full" />
          <span className="sr-only">Loading {cryptoId} chart data...</span>
        </div>
      ) : error ? (
        <BitMessage
          mood="error"
          title="Chart Data Unavailable"
          action={<Button variant="outline" onClick={() => window.location.reload()}>Retry</Button>}
        >
          {error}
        </BitMessage>
      ) : series.length > 0 ? (
        <div>
          <p className="term-label mb-2">{title}</p>
          <div className="h-[350px]">
            <ResponsiveContainer width="100%" height="100%">
              {isCandles ? (
                <ComposedChart key={`${selectedPeriod}-candles`} data={series} margin={{ top: 5, right: 8, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="2 4" stroke={CHART.rule} />
                  {xAxis}
                  {yAxis}
                  <Tooltip content={<CandleTooltip />} cursor={{ fill: "rgba(255,176,0,0.08)" }} />
                  <Bar dataKey="range" shape={<Candle />} isAnimationActive={false} />
                  {brush}
                </ComposedChart>
              ) : (
                <AreaChart key={`${selectedPeriod}-${graphData}`} data={series} margin={{ top: 5, right: 8, left: 0, bottom: 5 }}>
                  <defs>
                    <linearGradient id="cryptoGraphFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={LINE} stopOpacity={0.18} />
                      <stop offset="95%" stopColor={LINE} stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="2 4" stroke={CHART.rule} />
                  {xAxis}
                  {yAxis}
                  <Tooltip
                    {...tooltipProps}
                    labelFormatter={(time) => new Date(time).toLocaleString("en-AU")}
                    formatter={(value) => [formatAUD(value, { cents: true }), title]}
                  />
                  <Area
                    type="monotone"
                    dataKey="value"
                    stroke={LINE}
                    strokeWidth={1.5}
                    fill="url(#cryptoGraphFill)"
                    dot={false}
                  />
                  {brush}
                </AreaChart>
              )}
            </ResponsiveContainer>
          </div>
        </div>
      ) : (
        <BitMessage mood="empty" title="No chart data">
          No chart data available for {cryptoId}
        </BitMessage>
      )}

      <div className="text-right">
        <ToggleGroup
          label="Time period"
          value={selectedPeriod}
          onChange={setSelectedPeriod}
          options={periods}
        />
      </div>
    </div>
  );
};

export default CryptoGraph;

CryptoGraph.propTypes = {
  cryptoId: PropTypes.string.isRequired,
};
