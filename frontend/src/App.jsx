import {
  BrowserRouter,
  Routes,
  Route,
  NavLink
} from "react-router-dom";

import Dashboard from "./pages/Dashboard";
import Players from "./pages/Players";
import ChartBuilder from "./pages/ChartBuilder";
import Upload from "./pages/Upload";

function App() {
  return (
    <BrowserRouter>
      <div>
        <nav>
          <NavLink to="/">Dashboard</NavLink>
          {" | "}
          <NavLink to="/players">Players</NavLink>
          {" | "}
          <NavLink to="/charts">Chart Builder</NavLink>
          {" | "}
          <NavLink to="/upload">Upload Reports</NavLink>
        </nav>

        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/players" element={<Players />} />
          <Route path="/charts" element={<ChartBuilder />} />
          <Route path="/upload" element={<Upload />} />
        </Routes>
      </div>
    </BrowserRouter>
  );
}

export default App;