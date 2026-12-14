import {
  BrowserRouter,
  Routes,
  Route,
  NavLink
} from "react-router-dom";

import Dashboard from "./pages/Dashboard";
import Players from "./pages/Players";
import ChartBuilder from "./pages/ChartBuilder";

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
        </nav>

        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/players" element={<Players />} />
          <Route path="/charts" element={<ChartBuilder />} />
        </Routes>
      </div>
    </BrowserRouter>
  );
}

export default App;