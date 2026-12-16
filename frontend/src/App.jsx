import {
  BrowserRouter,
  Routes,
  Route,
  NavLink,
  Navigate,
  Outlet,
  useNavigate,
} from "react-router-dom";

import Dashboard from "./pages/Dashboard";
import Players from "./pages/Players";
import ChartBuilder from "./pages/ChartBuilder";
import Login from "./pages/Login";
import Register from "./pages/Register";
import ProtectedRoute from "./components/ProtectedRoute";
import Reports from "./pages/Reports";
import { ReportProvider, useReports } from "./context/ReportContext";
import "./theme.css";

function GlobalReportSelector() {
  const {
    uploads,
    selectedUpload,
    setSelectedUpload,
    loading
  } = useReports();

  return (
    <div>
      <label htmlFor="global-report">Current Report: </label>

      <select
        id="global-report"
        value={selectedUpload}
        onChange={(event) => setSelectedUpload(event.target.value)}
        disabled={loading || uploads.length === 0}
      >
        {uploads.length === 0 && (
          <option value="">No reports available</option>
        )}

        {uploads.map((upload) => (
          <option key={upload.id} value={upload.id}>
            {upload.report_name || upload.file_name}
          </option>
        ))}
      </select>
    </div>
  );
}



// Shared layout for authenticated pages
function MainLayout() {
  const navigate = useNavigate();

  async function handleLogout() {
    try {
      // Get Django's CSRF cookie
      const csrfResponse = await fetch(
        "http://127.0.0.1:8000/api/csrf/",
        {
          credentials: "include",
        }
      );

      if (!csrfResponse.ok) {
        throw new Error("Failed to initialize CSRF protection.");
      }

      const csrfToken = document.cookie
        .split("; ")
        .find((cookie) => cookie.startsWith("csrftoken="))
        ?.split("=")[1];

      if (!csrfToken) {
        throw new Error("CSRF token not found.");
      }

      // Log out of Django
      const response = await fetch(
        "http://127.0.0.1:8000/api/auth/logout/",
        {
          method: "POST",
          credentials: "include",
          headers: {
            "X-CSRFToken": decodeURIComponent(csrfToken),
          },
        }
      );

      if (!response.ok) {
        throw new Error("Logout failed.");
      }

      // Return to Login page
      navigate("/login", { replace: true });

    } catch (error) {
      console.error("Logout error:", error);
      alert(error.message);
    }
  }

  return (
    <ReportProvider>
      <div>
        <nav>
          <NavLink to="/">Dashboard</NavLink>
          {" | "}
          <NavLink to="/players">Players</NavLink>
          {" | "}
          <NavLink to="/charts">Chart Builder</NavLink>
          {" | "}
          <NavLink to="/reports">My Reports</NavLink>
          {" | "}

          <button type="button" onClick={handleLogout}>
            Logout
          </button>
        </nav>

        <GlobalReportSelector />

        <main>
          <Outlet />
        </main>
      </div>
    </ReportProvider>
  );
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public pages */}
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        {/* Protected pages */}
        <Route element={<ProtectedRoute />}>
          <Route element={<MainLayout />}>
            <Route path="/" element={<Dashboard />} />
            <Route path="/players" element={<Players />} />
            <Route path="/charts" element={<ChartBuilder />} />
            <Route path="/reports" element={<Reports />} />
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;