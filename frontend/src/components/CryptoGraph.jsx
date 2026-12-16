import React, { useEffect, useMemo, useState } from "react";
import PropTypes from "prop-types";
import { message } from "antd";
import {
  Area,
  AreaChart,
  Bar,
  CartesianGrid,
  ComposedChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { fetchCryptoGraphData } from "../services/cryptoAPI";
import { formatAUD } from "../utils/currency";
import { cn } from "../utils/cn";
import { CHART, tick, tooltipProps } from "../utils/chartTheme";
import { BitMessage, Button, Skeleton } from "./ui";

const periods = [
  { label: "Day", value: "1" },
  { label: "Week", value: "7" },
  { label: "Month", value: "30" },
  { label: "3 months", value: "90" },
  { label: "Year", value: "365" },
];

const UP = CHART.up;
const DOWN = CHART.down;
const LINE = CHART.amber;

// A row of quiet text buttons where exactly one is selected (underlined in amber).
const ToggleGroup = ({ label, value, options, onChange }) => (
  <div role="group" aria-label={label} className="inline-flex flex-wrap gap-x-4">
    {options.map((option) => (
      <button
        key={option.value}
        type="button"
        aria-label={option.ariaLabel || option.label}
        aria-pressed={value === option.value}
        onClick={() => onChange(option.value)}
        className={cn(
          "flex min-h-[36px] items-center text-sm",
          value === option.value
            ? "text-cream shadow-[inset_0_-2px_0_#FFB000]"
            : "text-muted hover:text-cream"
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
    <div className="border border-neutral-300 bg-panel p-2 text-sm">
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

  const title = graphData === "price" ? "Price (AUD)" : "Market Cap (AUD)";

  return (
    <div className="flex flex-col gap-2" data-testid="crypto-graph">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1">
        <ToggleGroup
          label="Time period"
          value={selectedPeriod}
          onChange={setSelectedPeriod}
          options={periods}
        />
        <div className="flex flex-wrap gap-x-6">
          <ToggleGroup
            label="Chart data"
            value={graphData}
            onChange={setGraphData}
            options={[
              { value: "price", label: "Price", ariaLabel: "Price graph" },
              { value: "marketCap", label: "Market value", ariaLabel: "Market Cap graph" },
            ]}
          />
          {graphData === "price" && (
            <ToggleGroup
              label="Chart type"
              value={graphType}
              onChange={setGraphType}
              options={[
                { value: "line", label: "Line", ariaLabel: "line option" },
                { value: "candlestick", label: "Candles", ariaLabel: "candlestick option" },
              ]}
            />
          )}
        </div>
      </div>

      {isLoading ? (
        <div className="h-[350px]">
          <Skeleton className="h-full w-full" />
          <span className="sr-only">Loading {cryptoId} chart data...</span>
        </div>
      ) : error ? (
        <BitMessage
          mood="error"
          title="Chart data unavailable"
          action={<Button variant="outline" onClick={() => window.location.reload()}>Retry</Button>}
        >
          {error}
        </BitMessage>
      ) : series.length > 0 ? (
        <div>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              {isCandles ? (
                <ComposedChart key={`${selectedPeriod}-candles`} data={series} margin={{ top: 5, right: 8, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="2 4" stroke={CHART.rule} />
                  {xAxis}
                  {yAxis}
                  <Tooltip content={<CandleTooltip />} cursor={{ fill: "rgba(255,176,0,0.08)" }} />
                  <Bar dataKey="range" shape={<Candle />} isAnimationActive={false} />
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
                </AreaChart>
              )}
            </ResponsiveContainer>
          </div>
          {isCandles && (
            <p className="mt-2 text-sm text-muted">
              Each candle is one stretch of time. <span className="text-up">Hollow</span> means the
              price ended higher than it started; <span className="text-down">filled</span> means it
              ended lower. The thin line shows the high and low.
            </p>
          )}
        </div>
      ) : (
        <BitMessage mood="empty" title="No chart data">
          No chart data available for {cryptoId}
        </BitMessage>
      )}

    </div>
  );
};

export default CryptoGraph;

CryptoGraph.propTypes = {
  cryptoId: PropTypes.string.isRequired,
};
