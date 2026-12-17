import { useEffect, useRef, useState } from "react";
import { useReports } from "../context/ReportContext";
import { toPng } from "html-to-image";

import {
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from "recharts";

const COLORS = ["#f3b73f", "#3fb6a8", "#7aa2f7", "#ff8a7a", "#b69cf0"];

// Prefix that marks a statistic as coming from additional_stats,
// so it can never clash with a built-in field name
const EXTRA_PREFIX = "extra:";

const BASE_STATS = [
  { value: "goals", label: "Goals" },
  { value: "assists", label: "Assists" },
  { value: "rating", label: "Average Rating" },
];

// Reads a stat from either the main player fields or additional_stats
function getStatValue(player, statistic) {
  if (statistic.startsWith(EXTRA_PREFIX)) {
    return player.additional_stats?.[statistic.slice(EXTRA_PREFIX.length)];
  }
  return player[statistic];
}

// Additional stats may arrive as strings like "1,234" or "78%"
function parseNumber(value) {
  if (value == null) return NaN;
  if (typeof value === "number") return value;
  const cleaned = String(value).replace(/[,%\s]/g, "");
  if (cleaned === "" || cleaned === "-") return NaN;
  return Number(cleaned);
}

// Human-readable name for a statistic key
function getStatLabel(statistic) {
  if (statistic.startsWith(EXTRA_PREFIX)) {
    return statistic.slice(EXTRA_PREFIX.length);
  }
  return BASE_STATS.find((stat) => stat.value === statistic)?.label ?? statistic;
}

// Tooltip for the scatter plot: shows the player's name and both values
function ScatterTooltip({ active, payload, xLabel, yLabel }) {
  if (!active || !payload?.length) return null;

  const point = payload[0].payload;

  return (
    <div
      style={{
        background: "#fff",
        border: "1px solid #ccc",
        padding: "8px 12px",
        fontSize: 13,
      }}
    >
      <strong>{point.name}</strong>
      <div>{xLabel}: {point.x}</div>
      <div>{yLabel}: {point.y}</div>
    </div>
  );
}

function ChartBuilder() {
  const [players, setPlayers] = useState([]);
  const [chartType, setChartType] = useState("bar");
  const [statistic, setStatistic] = useState("goals");
  const [yStatistic, setYStatistic] = useState("assists");
  const [playerLimit, setPlayerLimit] = useState(10);
  const [chartTitle, setChartTitle] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const { selectedUpload } = useReports();
  const chartRef = useRef(null);
  const [exporting, setExporting] = useState(false);

  async function exportChart() {
    if (!chartRef.current || exporting) return;

    try {
      setExporting(true);

      // Wait for React to apply the export colors
      await new Promise((resolve) => {
        requestAnimationFrame(() => {
          requestAnimationFrame(resolve);
        });
      });

      const dataUrl = await toPng(chartRef.current, {
        backgroundColor: "#ffffff",
        pixelRatio: 2,
      });

      const link = document.createElement("a");
      link.download = "fm-analytics-chart.png";
      link.href = dataUrl;
      link.click();

    } catch (error) {
      console.error("Chart export failed:", error);
      alert("Unable to export chart. Please try again.");

    } finally {
      setExporting(false);
    }
  }

  // Fetch players from the selected report
  useEffect(() => {
    if (!selectedUpload) {
      setPlayers([]);
      setLoading(false);
      return;
    }

    const controller = new AbortController();

    setLoading(true);
    setError("");
    setPlayers([]);

    fetch(
      `http://127.0.0.1:8000/api/players/?upload_id=${selectedUpload}`,
      {
        signal: controller.signal,
        credentials: "include",
      }
    )
      .then((response) => {
        if (!response.ok) {
          throw new Error("Failed to retrieve player data");
        }
        return response.json();
      })
      .then((data) => {
        setPlayers(data);
        setLoading(false);
      })
      .catch((err) => {
        if (err.name !== "AbortError") {
          setError(err.message);
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [selectedUpload]);

  // Only offer additional stats that contain at least one numeric value
  const numericAdditionalColumns = [
    ...new Set(
      players.flatMap((player) => Object.keys(player.additional_stats || {}))
    ),
  ].filter((column) =>
    players.some((player) =>
      Number.isFinite(parseNumber(player.additional_stats?.[column]))
    )
  );

  // Every statistic that can be charted, used by both dropdowns
  const statOptions = [
    ...BASE_STATS,
    ...numericAdditionalColumns.map((column) => ({
      value: `${EXTRA_PREFIX}${column}`,
      label: column,
    })),
  ];

  // If a selected stat doesn't exist in the newly selected report, reset it
  useEffect(() => {
    const isAvailable = (stat) =>
      !stat.startsWith(EXTRA_PREFIX) ||
      numericAdditionalColumns.includes(stat.slice(EXTRA_PREFIX.length));

    if (!isAvailable(statistic)) setStatistic("goals");
    if (!isAvailable(yStatistic)) setYStatistic("assists");
  }, [players]); // eslint-disable-line react-hooks/exhaustive-deps

  const statisticLabel = getStatLabel(statistic);
  const yStatisticLabel = getStatLabel(yStatistic);
  const isScatter = chartType === "scatter";

  // Scatter needs two different stats; if they match, move Y to another stat
  useEffect(() => {
    if (isScatter && statistic === yStatistic) {
      const alternative = statOptions.find((stat) => stat.value !== statistic);
      if (alternative) setYStatistic(alternative.value);
    }
  }, [isScatter, statistic, yStatistic]); // eslint-disable-line react-hooks/exhaustive-deps

  const chartData = players
    .map((player) => ({
      name: player.name,
      value: parseNumber(getStatValue(player, statistic))
    }))
    .filter((player) => Number.isFinite(player.value))
    .sort((a, b) => b.value - a.value)
    .slice(0, playerLimit === 0 ? undefined : playerLimit);

  // Filter out players with zero values for pie charts
  const pieData = chartData.filter((player) => player.value > 0);

  // Scatter plot: one point per player, needs both stats to be numeric
  const scatterData = players
    .map((player) => ({
      name: player.name,
      x: parseNumber(getStatValue(player, statistic)),
      y: parseNumber(getStatValue(player, yStatistic)),
    }))
    .filter((point) => Number.isFinite(point.x) && Number.isFinite(point.y));

  // Check whether there is usable chart data
  const noChartData = isScatter
    ? scatterData.length === 0
    : chartData.length === 0 ||
      (chartType === "pie" && pieData.length === 0);

  const defaultTitle = isScatter
    ? `${yStatisticLabel} vs ${statisticLabel}`
    : `${playerLimit === 0 ? "All" : `Top ${playerLimit}`} Players by ${statisticLabel}`;

  // Players left off the scatter plot because a stat is missing
  const skippedPlayers = isScatter
    ? players.filter(
        (player) =>
          !Number.isFinite(parseNumber(getStatValue(player, statistic))) ||
          !Number.isFinite(parseNumber(getStatValue(player, yStatistic)))
      )
    : [];

  if (loading) return <p>Loading chart data...</p>;
  if (error) return <p>Error: {error}</p>;

  return (
    <div>
      <h1>Custom Chart Builder</h1>

      <p>
        Create your own visualizations using Football Manager statistics.
      </p>

      <div>
        <label htmlFor="chart-type">Chart Type: </label>

        <select
          id="chart-type"
          value={chartType}
          onChange={(e) => setChartType(e.target.value)}
        >
          <option value="bar">Bar Chart</option>
          <option value="pie">Pie Chart</option>
          <option value="horizontal">Horizontal Bar Chart</option>
          <option value="scatter">Scatter Plot</option>
        </select>

        <label htmlFor="statistic">
          {isScatter ? " X Axis: " : " Statistic: "}
        </label>

        <select
          id="statistic"
          value={statistic}
          onChange={(e) => setStatistic(e.target.value)}
        >
          {statOptions.map((stat) => (
            <option
              key={stat.value}
              value={stat.value}
              disabled={isScatter && stat.value === yStatistic}
            >
              {stat.label}
            </option>
          ))}
        </select>

        {isScatter && (
          <>
            <label htmlFor="y-statistic"> Y Axis: </label>

            <select
              id="y-statistic"
              value={yStatistic}
              onChange={(e) => setYStatistic(e.target.value)}
            >
              {statOptions.map((stat) => (
                <option
                  key={stat.value}
                  value={stat.value}
                  disabled={stat.value === statistic}
                >
                  {stat.label}
                </option>
              ))}
            </select>
          </>
        )}

        {!isScatter && (
          <>
            <label htmlFor="player-limit"> Number of Players: </label>

            <select
              id="player-limit"
              value={playerLimit}
              onChange={(e) => setPlayerLimit(Number(e.target.value))}
            >
              <option value={5}>Top 5</option>
              <option value={10}>Top 10</option>
              <option value={20}>Top 20</option>
              <option value={0}>All Players</option>
            </select>
          </>
        )}

        <label htmlFor="chart-title"> Chart Title: </label>

        <input
          id="chart-title"
          type="text"
          placeholder="Enter a chart title..."
          value={chartTitle}
          onChange={(e) => setChartTitle(e.target.value)}
          maxLength={80}
        />
      </div>

      
      {noChartData ? (
        <p>No data available for this statistic.</p>
      ) : (
        <>
          <div
            ref={chartRef}
            style={{
              width: "100%",
              backgroundColor: exporting ? "#ffffff" : "#111827",
              padding: "16px",
              boxSizing: "border-box",
            }}
          >
            {/* Chart title included in PNG export */}
            <h2
              style={{
                textAlign: "center",
                color: exporting ? "#111827" : "#f1f5f9",
                margin: "10px 0 20px",
              }}
            >
              {chartTitle.trim() || defaultTitle}
            </h2>

            {/* Chart visualization */}
            <div
              style={{
                width: "100%",
                height:
                  chartType === "horizontal"
                    ? Math.max(400, chartData.length * 45)
                    : isScatter
                    ? 450
                    : 400,
              }}
            >
              <ResponsiveContainer width="100%" height="100%">

            {chartType === "bar" ? (
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis
                  dataKey="name"
                  interval={0}
                  angle={-45}
                  textAnchor="end"
                  height={140}
                  tick={{
                    fontSize: 14,
                    fill: exporting ? "#111827" : "#f1f5f9",
                    fontWeight: 500,
                  }}
                />
                <YAxis />
                <Tooltip />
                <Bar dataKey="value" fill="#0088FE" />
              </BarChart>
            ) : chartType === "horizontal" ? (
              <BarChart
                data={chartData}
                layout="vertical"
                margin={{
                  top: 10,
                  right: 30,
                  bottom: 20,
                  left: 10,
                }}
                barCategoryGap="20%"
              >
                <CartesianGrid strokeDasharray="3 3" />

                <XAxis
                  type="number"
                  tick={{
                    fontSize: 13,
                    fill: exporting ? "#111827" : "#cbd5e1",
                  }}
                />

                <YAxis
                  type="category"
                  dataKey="name"
                  width={170}
                  interval={0}
                  tick={{
                    fontSize: 13,
                    fill: exporting ? "#111827" : "#f1f5f9",
                    fontWeight: 500,
                  }}
                />

                <Tooltip />

                <Bar
                  dataKey="value"
                  fill="#00C49F"
                />
  </BarChart>
            ) : isScatter ? (
              <ScatterChart margin={{ top: 20, right: 30, bottom: 30, left: 10 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis
                  type="number"
                  dataKey="x"
                  name={statisticLabel}
                  label={{
                    value: statisticLabel,
                    position: "bottom",
                    offset: 10,
                  }}
                />
                <YAxis
                  type="number"
                  dataKey="y"
                  name={yStatisticLabel}
                  label={{
                    value: yStatisticLabel,
                    angle: -90,
                    position: "insideLeft",
                  }}
                />
                <Tooltip
                  cursor={{ strokeDasharray: "3 3" }}
                  content={
                    <ScatterTooltip
                      xLabel={statisticLabel}
                      yLabel={yStatisticLabel}
                    />
                  }
                />
                <Scatter data={scatterData} fill="#8884D8"/>
              </ScatterChart>
            ) : (
              <PieChart>
                <Pie
                  data={pieData}
                  dataKey="value"
                  nameKey="name"
                  outerRadius={130}
                  label
                >
                  {pieData.map((player, index) => (
                    <Cell
                      key={`${player.name}-${index}`}
                      fill={COLORS[index % COLORS.length]}
                    />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            )}
          </ResponsiveContainer>
          </div>
        </div>

        <button
            type="button"
            onClick={exportChart}
            disabled={loading || noChartData}
          >
            Download Chart as PNG
          </button>
        </>
      )}
      {isScatter && (
        <p>
          Showing {scatterData.length} of {players.length} players.
          {skippedPlayers.length > 0 && (
            <> Not shown (missing a value): {skippedPlayers.map((p) => p.name).join(", ")}.</>
          )}
        </p>
      )}
    </div>
  );
}

export default ChartBuilder;