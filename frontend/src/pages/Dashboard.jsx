import { useNavigate } from "react-router-dom";
import { useReports } from "../context/ReportContext";

function Dashboard() {
  const navigate = useNavigate();

  const {
    uploads,
    selectedUpload,
    setSelectedUpload,
    loading,
    error
  } = useReports();

  const recentReports = [...uploads]
    .sort(
      (a, b) =>
        new Date(b.upload_date) - new Date(a.upload_date)
    )
    .slice(0, 3);

  function viewReport(uploadId) {
    setSelectedUpload(String(uploadId));
    navigate("/players");
  }

  return (
    <div className="dashboard">
      <h1>FM Analytics Dashboard</h1>

      <p>
        Welcome to your Football Manager Analytics Command Center.
      </p>

      <h2>Account Overview</h2>

      <div>
        <p>Total Reports Uploaded: {uploads.length}</p>

        <p>
          Most Recent Report:{" "}
          {recentReports[0]?.report_name || "No reports yet"}
        </p>

        <p>
          Last Upload:{" "}
          {recentReports[0]
            ? new Date(
                recentReports[0].upload_date
              ).toLocaleDateString()
            : "N/A"}
        </p>

        <p>
          Players in Selected Report:{" "}
          {uploads.find(
            (upload) => String(upload.id) === selectedUpload
          )?.player_count ?? 0}
        </p>
      </div>

      <h2>Quick Actions</h2>

      <div>
        <button onClick={() => navigate("/reports")}>
          Upload New Report
        </button>

        <button onClick={() => navigate("/players")}>
          Explore Players
        </button>

        <button onClick={() => navigate("/charts")}>
          Create Custom Chart
        </button>
      </div>

      <h2>Recent Reports</h2>

      {loading && <p>Loading reports...</p>}

      {error && <p role="alert">{error}</p>}

      {!loading && recentReports.length === 0 && (
        <p>
          You haven't uploaded any Football Manager reports yet.
          Visit My Reports to get started.
        </p>
      )}

      {!loading && recentReports.length > 0 && (
        <div style={{ overflowX: "auto" }}>
          <table>
            <thead>
              <tr>
                <th>Report Name</th>
                <th>Upload Date</th>
                <th>Players</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {recentReports.map((report) => (
                <tr key={report.id}>
                  <td>
                    {report.report_name || report.file_name}
                  </td>

                  <td>
                    {new Date(
                      report.upload_date
                    ).toLocaleDateString()}
                  </td>

                  <td>{report.player_count}</td>

                  <td>
                    <button
                      onClick={() => viewReport(report.id)}
                    >
                      View Players
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default Dashboard;