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
  const [chartType, setChartType] = useState("bar");
  const [statistic, setStatistic] = useState("goals");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("http://127.0.0.1:8000/api/players/")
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
        setError(err.message);
        setLoading(false);
      });
  }, []);

  const chartData = players
    .filter((player) => player[statistic] != null)
    .map((player) => ({
      name: player.name,
      value: Number(player[statistic])
    }))
    .filter((player) => Number.isFinite(player.value))
    .sort((a, b) => b.value - a.value)
    .slice(0, 10);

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
      </div>

      <h2>
        Top 10 Players by{" "}
        {statistic === "rating" ? "Average Rating" : statistic}
      </h2>

      {chartData.length === 0 ? (
        <p>No data available for this statistic.</p>
      ) : (
        <div style={{ width: "100%", height: 400 }}>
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
            ) : (
              <PieChart>
                <Pie
                  data={chartData.filter((player) => player.value > 0)}
                  dataKey="value"
                  nameKey="name"
                  outerRadius={130}
                  label
                >
                  {chartData.map((player, index) => (
                    <Cell
                      key={player.name + index}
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