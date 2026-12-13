import { useEffect, useState } from "react";

function PlayerTable() {
  const [players, setPlayers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("goals");
  const [sortOrder, setSortOrder] = useState("desc");

  useEffect(() => {
    fetch("http://127.0.0.1:8000/api/players/")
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
        setError(error.message);
        setLoading(false);
      });
  }, []);

  const filteredPlayers = players
    .filter((player) =>
      player.name.toLowerCase().includes(search.toLowerCase())
    )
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