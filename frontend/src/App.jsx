import { useEffect, useState } from "react";
import PlayerTable from "./components/PlayerTable";

function App() {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("http://127.0.0.1:8000/api/summary/")
      .then((response) => {
        if (!response.ok) {
          throw new Error("Failed to retrieve analytics");
        }
        return response.json();
      })
      .then((data) => setStats(data))
      .catch((error) => setError(error.message));
  }, []);

  if (error) {
    return <h2>Error: {error}</h2>;
  }

  if (!stats) {
    return <h2>Loading Football Manager statistics...</h2>;
  }

  return (
    <div>
      <h1>FM Analytics Dashboard</h1>

      <h2>Squad Overview</h2>

      <p>Total Players: {stats.player_count}</p>
      <p>Total Goals: {stats.total_goals}</p>
      <p>Total Assists: {stats.total_assists}</p>
      <p>Average Rating: {stats.average_rating ?? "N/A"}</p>

      <h2>Player Leaders</h2>

      <p>
        Top Scorer: {stats.top_scorer} ({stats.top_scorer_goals} goals)
      </p>

      <p>
        Most Assists: {stats.most_assists} ({stats.most_assists_total} assists)
      </p>

      <p>
        Highest Rated: {stats.highest_rated} ({stats.highest_rating})
      </p>

      <PlayerTable />
    </div>

    
  );
}

export default App;