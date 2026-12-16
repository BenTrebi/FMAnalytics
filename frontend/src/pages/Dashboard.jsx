import { useEffect, useState } from "react";

function Dashboard() {
  const [stats, setStats] = useState(null);
  const [uploads, setUploads] = useState([]);
  const [selectedUpload, setSelectedUpload] = useState("");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Retrieve available Football Manager reports
useEffect(() => {
  fetch("http://127.0.0.1:8000/api/uploads/list/", {
    credentials: "include",
  })
    .then((response) => {
      if (!response.ok) {
        throw new Error("Failed to retrieve uploaded reports");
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


  // Retrieve statistics for the selected report
  useEffect(() => {
    if (!selectedUpload) {
      setStats(null);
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

      <h2>Select Football Manager Report</h2>

      <select
        value={selectedUpload}
        onChange={(e) => setSelectedUpload(e.target.value)}
        disabled={uploads.length === 0}
        aria-label="Select Football Manager report"
      >
        {uploads.length === 0 && (
          <option value="">No reports available</option>
        )}

        {uploads.map((upload) => (
          <option key={upload.id} value={upload.id}>
            {upload.report_name} ({upload.player_count} players)
          </option>
        ))}
      </select>

      {loading && <p>Loading Football Manager statistics...</p>}

      {!loading && uploads.length === 0 && (
        <p>
          No reports have been uploaded yet. Visit Upload Reports
          to import your first Football Manager report.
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