import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Sidebar from './components/Sidebar';
import Dashboard from './pages/Dashboard';
import LiveRace from './pages/LiveRace';
import Standings from './pages/Standings';
import CalendarPage from './pages/Calendar';

function App() {
  return (
    <Router>
      <div className="flex bg-[#0B0B14] min-h-screen text-white font-f1">
        <Sidebar />
        <main className="flex-1 ml-64 p-8">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/live" element={<LiveRace />} />
            <Route path="/standings" element={<Standings />} />
            <Route path="/calendar" element={<CalendarPage />} />
            {/* Fallback for now */}
            <Route path="/comparison" element={<div className="p-20 text-center text-white/40">Comparison View Coming Soon</div>} />
          </Routes>
        </main>
      </div>
    </Router>
  );
}

export default App;
