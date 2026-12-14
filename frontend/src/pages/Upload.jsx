import { useState } from "react";

function Upload() {
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function handleUpload(event) {
    event.preventDefault();

    if (!file) {
      setError("Please select a Football Manager report.");
      return;
    }

    setLoading(true);
    setError("");
    setMessage("");

    const formData = new FormData();
    formData.append("file", file);

    try {
      // Request Django's CSRF cookie first
      const csrfResponse = await fetch(
        "http://127.0.0.1:8000/api/csrf/",
        {
          credentials: "include",
        }
      );

      if (!csrfResponse.ok) {
        throw new Error("Unable to initialize CSRF protection.");
      }

      const csrfToken = getCookie("csrftoken");

      if (!csrfToken) {
        throw new Error("CSRF token was not found.");
      }

      // Upload the Football Manager report
      const response = await fetch(
        "http://127.0.0.1:8000/api/uploads/",
        {
          method: "POST",
          credentials: "include",
          headers: {
            "X-CSRFToken": csrfToken,
          },
          body: formData,
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Upload failed.");
      }

      setMessage(
        `Report uploaded successfully! ${data.players_imported} players imported.`
      );

      setFile(null);
      event.target.reset();

    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function getCookie(name) {
    const cookies = document.cookie.split(";");

    for (const cookie of cookies) {
      const [key, ...value] = cookie.trim().split("=");

      if (key === name) {
        return decodeURIComponent(value.join("="));
      }
    }

    return null;
  }

  return (
    <div>
      <h1>Upload Football Manager Report</h1>

      <p>
        Upload an HTML report exported from Football Manager
        to analyze your squad.
      </p>

      <form onSubmit={handleUpload}>
        <input
          type="file"
          accept=".html"
          onChange={(event) => {
            setFile(event.target.files[0] || null);
          }}
        />

        <button type="submit" disabled={loading}>
          {loading ? "Uploading..." : "Upload Report"}
        </button>
      </form>

      {message && <p style={{ color: "green" }}>{message}</p>}

      {error && <p style={{ color: "red" }}>{error}</p>}
    </div>
  );
}

export default Upload;