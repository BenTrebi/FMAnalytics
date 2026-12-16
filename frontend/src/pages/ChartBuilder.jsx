import { useEffect, useState } from "react";
import { useReports } from "../context/ReportContext";

import {
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from "recharts";

const COLORS = [
  "#0088FE",
  "#00C49F",
  "#FFBB28",
  "#FF8042",
  "#8884D8"
];

// Prefix that marks a statistic as coming from additional_stats,
// so it can never clash with a built-in field name
const EXTRA_PREFIX = "extra:";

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

function ChartBuilder() {
  const [players, setPlayers] = useState([]);
  const [chartType, setChartType] = useState("bar");
  const [statistic, setStatistic] = useState("goals");
  const [playerLimit, setPlayerLimit] = useState(10);
  const [chartTitle, setChartTitle] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const { selectedUpload } = useReports();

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

  // If the selected stat doesn't exist in the newly selected report, reset it
  useEffect(() => {
    if (
      statistic.startsWith(EXTRA_PREFIX) &&
      !numericAdditionalColumns.includes(statistic.slice(EXTRA_PREFIX.length))
    ) {
      setStatistic("goals");
    }
  }, [players]); // eslint-disable-line react-hooks/exhaustive-deps

  const statisticLabel = statistic.startsWith(EXTRA_PREFIX)
    ? statistic.slice(EXTRA_PREFIX.length)
    : statistic === "rating"
    ? "Average Rating"
    : statistic;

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

  // Check whether there is usable chart data
  const noChartData =
    chartData.length === 0 ||
    (chartType === "pie" && pieData.length === 0);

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
        </select>

        <label htmlFor="statistic"> Statistic: </label>

        <select
          id="statistic"
          value={statistic}
          onChange={(e) => setStatistic(e.target.value)}
        >
          <option value="goals">Goals</option>
          <option value="assists">Assists</option>
          <option value="rating">Average Rating</option>

          {numericAdditionalColumns.map((column) => (
            <option key={column} value={`${EXTRA_PREFIX}${column}`}>
              {column}
            </option>
          ))}
        </select>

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

      <h2>
        {chartTitle.trim() ||
          `${playerLimit === 0 ? "All" : `Top ${playerLimit}`} Players by ${statisticLabel}`}
      </h2>

      {noChartData ? (
        <p>No data available for this statistic.</p>
      ) : (
        <div
          style={{
            width: "100%",
            height:
              chartType === "horizontal"
                ? Math.max(400, chartData.length * 45)
                : 400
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
                  height={110}
                  tick={{ fontSize: 11 }}
                />
                <YAxis />
                <Tooltip />
                <Bar dataKey="value" fill="#0088FE" />
              </BarChart>
            ) : chartType === "horizontal" ? (
              <BarChart
                data={chartData}
                layout="vertical"
                margin={{ left: 110, right: 20 }}
              >
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis type="number" />
                <YAxis
                  dataKey="name"
                  type="category"
                  width={130}
                  interval={0}
                  tick={{ fontSize: 11 }}
                />
                <Tooltip />
                <Bar dataKey="value" fill="#00C49F" />
              </BarChart>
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
      )}
    </div>
  );
}

export default ChartBuilder;