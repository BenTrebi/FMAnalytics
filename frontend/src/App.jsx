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
import Upload from "./pages/Upload";
import Login from "./pages/Login";
import Register from "./pages/Register";
import ProtectedRoute from "./components/ProtectedRoute";
import ManageReports from "./pages/ManageReports";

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
    <div>
      <nav>
        <NavLink to="/">Dashboard</NavLink>
        {" | "}
        <NavLink to="/players">Players</NavLink>
        {" | "}
        <NavLink to="/charts">Chart Builder</NavLink>
        {" | "}
        <NavLink to="/upload">Upload Reports</NavLink>
        {" | "}
        
        <NavLink to="/reports">Manage Reports</NavLink>
        {" | "}

        <button type="button" onClick={handleLogout}>
          Logout
        </button>
      </nav>

      <main>
        <Outlet />
      </main>
    </div>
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
            <Route path="/upload" element={<Upload />} />
            <Route path="/reports" element={<ManageReports />} />
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;