import { useEffect, useState } from "react";
import { useReports } from "../context/ReportContext";

function Dashboard() {
  const { selectedUpload } = useReports();

  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");



  // Retrieve statistics for the selected report
  useEffect(() => {
    if (!selectedUpload) {
      setStats(null);
      setLoading(false);
      return;
    }

    const controller = new AbortController();

    setLoading(true);
    setError("");
    setStats(null);

    fetch(
      `http://127.0.0.1:8000/api/summary/?upload_id=${selectedUpload}`,
      { 
        signal: controller.signal,
        credentials: "include",
      }
    )
      .then((response) => {
        if (!response.ok) {
          throw new Error("Failed to retrieve analytics");
        }

        return response.json();
      })
      .then((data) => {
        setStats(data);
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

  if (error) {
    return <h2>Error: {error}</h2>;
  }

  return (
    <div>
      <h1>FM Analytics Dashboard</h1>

      {loading && (
        <p>Loading Football Manager statistics...</p>
      )}

      {!loading && !selectedUpload && (
        <p>
          No reports have been uploaded yet.
          Visit My Reports to upload your first report.
        </p>
      )}

      {!loading && stats && (
        <>
          <h2>Squad Overview</h2>

          <p>Total Players: {stats.player_count}</p>
          <p>Total Goals: {stats.total_goals}</p>
          <p>Total Assists: {stats.total_assists}</p>
          <p>Average Rating: {stats.average_rating ?? "N/A"}</p>

          <h2>Player Leaders</h2>

          <p>
            Top Scorer: {stats.top_scorer ?? "N/A"} (
            {stats.top_scorer_goals} goals)
          </p>

          <p>
            Most Assists: {stats.most_assists ?? "N/A"} (
            {stats.most_assists_total} assists)
          </p>

          <p>
            Highest Rated: {stats.highest_rated ?? "N/A"} (
            {stats.highest_rating ?? "N/A"})
          </p>
        </>
      )}
    </div>
  );
}

export default Dashboard;