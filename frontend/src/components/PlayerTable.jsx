import { useEffect, useState } from "react";

function PlayerTable() {
  const [players, setPlayers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("goals");
  const [sortOrder, setSortOrder] = useState("desc");
  const [positionFilter, setPositionFilter] = useState("all");

  const [uploads, setUploads] = useState([]);
  const [selectedUpload, setSelectedUpload] = useState("");

  useEffect(() => {
    fetch("http://127.0.0.1:8000/api/uploads/list/", {
      credentials: "include",
    })
      .then((response) => {
        if (!response.ok) {
          throw new Error("Failed to retrieve uploads");
        }
        return response.json();
      })
      .then((data) => {
        setUploads(data);

        if (data.length > 0) {
          setSelectedUpload(String(data[0].id));
        }
      })
      .catch((error) => setError(error.message));
  }, []);

  useEffect(() => {
    if (!selectedUpload) {
      setPlayers([]);
      setLoading(false);
      return;
    }

    const controller = new AbortController();

    setLoading(true);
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
          throw new Error("Failed to retrieve players");
        }
        return response.json();
      })
      .then((data) => {
        setPlayers(data);
        setLoading(false);
      })
      .catch((error) => {
        if (error.name !== "AbortError") {
          setError(error.message);
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [selectedUpload]);


  function getPositionGroup(position) {
  if (!position) return "Other";

  const pos = position.toUpperCase().trim();

  if (pos.includes("GK")) {
    return "Goalkeeper";
  }

  if (
    pos.startsWith("D ") ||
    pos.startsWith("D/") ||
    pos.startsWith("WB")
  ) {
    return "Defender";
  }

  if (
    pos.startsWith("DM") ||
    pos.startsWith("M ") ||
    pos.startsWith("M/")
  ) {
    return "Midfielder";
  }

  if (
    pos.startsWith("AM") ||
    pos.startsWith("ST")
  ) {
    return "Attacker";
  }

  return "Other";
}

  const filteredPlayers = players
  .filter((player) => {
    const matchesSearch = player.name
      .toLowerCase()
      .includes(search.toLowerCase());

    const matchesPosition =
      positionFilter === "all" ||
      getPositionGroup(player.position) === positionFilter;

    return matchesSearch && matchesPosition;
  })
    .sort((a, b) => {
      const aValue = Number(a[sortBy]);
      const bValue = Number(b[sortBy]);

      // Players without ratings appear last
      if (sortBy === "rating") {
        const aMissing = a.rating == null;
        const bMissing = b.rating == null;

        if (aMissing !== bMissing) {
          return aMissing ? 1 : -1;
        }
      }

      return sortOrder === "asc"
        ? aValue - bValue
        : bValue - aValue;
    });

  if (loading) {
    return <p>Loading players...</p>;
  }

  if (error) {
    return <p>Error: {error}</p>;
  }

  return (
    <div>
      <h2>Squad Players</h2>

      <div>
        <label htmlFor="upload-select">
          Select Report:
        </label>

        <select
          id="upload-select"
          value={selectedUpload}
          onChange={(e) => setSelectedUpload(e.target.value)}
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
      </div>
      <div>
        <input
          type="text"
          placeholder="Search players..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
        >
          <option value="goals">Goals</option>
          <option value="assists">Assists</option>
          <option value="rating">Average Rating</option>
        </select>

        <select
          value={sortOrder}
          onChange={(e) => setSortOrder(e.target.value)}
        >
          <option value="desc">Highest First</option>
          <option value="asc">Lowest First</option>
        </select>
        <select
          value={positionFilter}
          onChange={(e) => setPositionFilter(e.target.value)}
          aria-label="Filter players by position"
        >
          <option value="all">All Positions</option>
          <option value="Goalkeeper">Goalkeepers</option>
          <option value="Defender">Defenders</option>
          <option value="Midfielder">Midfielders</option>
          <option value="Attacker">Attackers</option>
          <option value="Other">Other</option>
        </select>
      </div>

      <p>
        Showing {filteredPlayers.length} of {players.length} players
      </p>

      <div style={{ overflowX: "auto" }}>
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Position</th>
              <th>Goals</th>
              <th>Assists</th>
              <th>Average Rating</th>
            </tr>
          </thead>

          <tbody>
            {filteredPlayers.map((player, index) => (
              <tr key={index}>
                <td>{player.name}</td>
                <td>{player.position}</td>
                <td>{player.goals}</td>
                <td>{player.assists}</td>
                <td>{player.rating ?? "N/A"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {filteredPlayers.length === 0 && (
        <p>No players match your search.</p>
      )}
    </div>
  );
}

export default PlayerTable;