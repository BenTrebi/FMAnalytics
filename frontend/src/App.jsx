import {
  BrowserRouter,
  Routes,
  Route,
  NavLink
} from "react-router-dom";

import Dashboard from "./pages/Dashboard";
import Players from "./pages/Players";

function App() {
  return (
    <BrowserRouter>
      <div>
        <nav>
          <NavLink to="/">Dashboard</NavLink>
          {" | "}
          <NavLink to="/players">Players</NavLink>
        </nav>

        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/players" element={<Players />} />
        </Routes>
      </div>
    </BrowserRouter>
  );
}

export default App;