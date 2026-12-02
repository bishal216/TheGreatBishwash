import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import Home from "@/pages/Home";
import GamePage from "@/pages/GamePage";
import { Navbar } from "@/components/Navbar";

function App() {
  return (
    <Router basename="/TheGreatBishwash">
      <Navbar />
      <Routes>
        <Route path="/" element={<Home />} />
        {/* The three puzzles became modes of one game; keep old links working. */}
        <Route
          path="/fifteen-puzzle"
          element={<Navigate to="/picture-puzzle?mode=slide" replace />}
        />
        <Route
          path="/fifteen-puzzle-variation"
          element={<Navigate to="/picture-puzzle?mode=shift" replace />}
        />
        <Route
          path="/fifteen-puzzle-variation-b"
          element={<Navigate to="/picture-puzzle?mode=rotate" replace />}
        />
        <Route path="/:gameId" element={<GamePage />} />
      </Routes>
    </Router>
  );
}

export default App;
