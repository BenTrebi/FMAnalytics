import { useEffect, useState } from "react";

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

function ChartBuilder() {
  const [players, setPlayers] = useState([]);
  const [uploads, setUploads] = useState([]);
  const [selectedUpload, setSelectedUpload] = useState("");
  const [chartType, setChartType] = useState("bar");
  const [statistic, setStatistic] = useState("goals");
  const [playerLimit, setPlayerLimit] = useState(10);
  const [chartTitle, setChartTitle] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  

// Fetch available reports
useEffect(() => {
  fetch("http://127.0.0.1:8000/api/uploads/list/", {
    credentials: "include",
  })
    .then((response) => {
      if (!response.ok) {
        throw new Error("Failed to retrieve reports");
      }
      return response.json();
    })
    .then((data) => {
      setUploads(data);

      if (data.length > 0) {
        setSelectedUpload(String(data[0].id));
      } else {
        setLoading(false);
      }
    })
    .catch((err) => {
      setError(err.message);
      setLoading(false);
    });
}, []);

// Fetch players from the selected report
useEffect(() => {
  if (!selectedUpload) {
    setPlayers([]);
    setLoading(false);
    return;
  }

  const controller = new AbortController();

  setLoading(true);
  setPlayers([]);
  setError("");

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

  const chartData = players
    .filter((player) => player[statistic] != null)
    .map((player) => ({
      name: player.name,
      value: Number(player[statistic])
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
        <label htmlFor="report-select">Select Report: </label>

        <select
          id="report-select"
          value={selectedUpload}
          onChange={(e) => setSelectedUpload(e.target.value)}
          disabled={uploads.length === 0}
        >
          {uploads.length === 0 && (
            <option value="">No reports available</option>
          )}

          {uploads.map((upload) => (
            <option key={upload.id} value={upload.id}>
              {upload.report_name || upload.file_name}
              {" "}({upload.player_count} players)
            </option>
          ))}
        </select>
      </div>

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
          `${playerLimit === 0 ? "All" : `Top ${playerLimit}`} Players by ${
            statistic === "rating" ? "Average Rating" : statistic
          }`}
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