import { useEffect, useState } from "react";

const API = "http://127.0.0.1:8000/api";

function getCookie(name) {
  const cookie = document.cookie
    .split("; ")
    .find((item) => item.startsWith(`${name}=`));

  return cookie
    ? decodeURIComponent(cookie.split("=")[1])
    : null;
}

function ManageReports({ onReportsChanged }) {
  const [reports, setReports] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [newName, setNewName] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  async function loadReports() {
    try {
      const response = await fetch(`${API}/uploads/list/`, {
        credentials: "include",
      });

      if (!response.ok) {
        throw new Error("Failed to load reports.");
      }

      setReports(await response.json());
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadReports();
  }, []);

  async function getCsrfToken() {
    const response = await fetch(`${API}/csrf/`, {
      credentials: "include",
    });

    if (!response.ok) {
      throw new Error("Failed to initialize CSRF protection.");
    }

    const token = getCookie("csrftoken");

    if (!token) {
      throw new Error("CSRF token not found.");
    }

    return token;
  }

  async function renameReport(id) {
    if (!newName.trim()) {
      setError("Report name cannot be empty.");
      return;
    }

    setSaving(true);
    setError("");
    setMessage("");

    try {
      const token = await getCsrfToken();

      const response = await fetch(`${API}/uploads/${id}/`, {
        method: "PATCH",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          "X-CSRFToken": token,
        },
        body: JSON.stringify({
          report_name: newName.trim(),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Rename failed.");
      }

      setMessage("Report renamed successfully.");
      setEditingId(null);

      await loadReports();
      await onReportsChanged?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function deleteReport(report) {
    const confirmed = window.confirm(
      `Delete "${report.report_name}"?\n\n` +
      `This will permanently delete the report and its ` +
      `${report.player_count} player records.`
    );

    if (!confirmed) return;

    setSaving(true);
    setError("");
    setMessage("");

    try {
      const token = await getCsrfToken();

      const response = await fetch(
        `${API}/uploads/${report.id}/`,
        {
          method: "DELETE",
          credentials: "include",
          headers: {
            "X-CSRFToken": token,
          },
        }
      );

      if (!response.ok) {
        throw new Error("Failed to delete report.");
      }

      setMessage("Report deleted successfully.");
      
      await loadReports();
      await onReportsChanged?.();

    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <p>Loading reports...</p>;

  return (
    <div>

      <p>Rename or delete your uploaded Football Manager reports.</p>

      {error && <p role="alert" style={{ color: "red" }}>{error}</p>}
      {message && <p role="status" style={{ color: "green" }}>{message}</p>}

      {reports.length === 0 ? (
        <p>No reports uploaded yet.</p>
      ) : (
        <div style={{ overflowX: "auto" }}>
          <table>
            <thead>
              <tr>
                <th>Report Name</th>
                <th>Original File</th>
                <th>Upload Date</th>
                <th>Players</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {reports.map((report) => (
                <tr key={report.id}>
                  <td>
                    {editingId === report.id ? (
                      <input
                        value={newName}
                        maxLength={150}
                        aria-label="New report name"
                        onChange={(e) => setNewName(e.target.value)}
                      />
                    ) : (
                      report.report_name
                    )}
                  </td>

                  <td>{report.file_name}</td>

                  <td>
                    {new Date(report.upload_date).toLocaleDateString()}
                  </td>

                  <td>{report.player_count}</td>

                  <td>
                    {editingId === report.id ? (
                      <>
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => renameReport(report.id)}
                        >
                          Save
                        </button>

                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => setEditingId(null)}
                        >
                          Cancel
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => {
                            setEditingId(report.id);
                            setNewName(report.report_name);
                          }}
                        >
                          Rename
                        </button>

                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => deleteReport(report)}
                        >
                          Delete
                        </button>
                      </>
                    )}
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

export default ManageReports;