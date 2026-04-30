import React, { useState, useEffect } from 'react';
import { getCalendar, getDriverStandings } from '../api/api';
import { getTeamColor } from '../utils/colors';
import { 
  Trophy, 
  Timer, 
  MapPin, 
  ChevronRight,
  TrendingUp,
  Activity
} from 'lucide-react';

const Dashboard = () => {
  const [calendar, setCalendar] = useState([]);
  const [nextRace, setNextRace] = useState(null);
  const [standings, setStandings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [calRes, standRes] = await Promise.all([
          getCalendar(),
          getDriverStandings()
        ]);
        
        const calendarData = calRes.data?.data || calRes.data || [];
        const standingsData = standRes.data?.data || standRes.data || [];
        
        const upcomingIdx = calendarData.findIndex(r => r.status === 'upcoming');
        const upcoming = calendarData[upcomingIdx];
        setNextRace(upcoming || calendarData[0]);
        
        // Let's show upcoming races in the calendar list, plus maybe some recent ones or just start from upcoming
        const startIdx = upcomingIdx >= 0 ? Math.max(0, upcomingIdx - 1) : 0;
        setCalendar(calendarData.slice(startIdx, startIdx + 5));
        
        setStandings(standingsData.slice(0, 5));
      } catch (err) {
        console.error("Dashboard data load failed:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const calculateDaysUntil = (dateString) => {
    if (!dateString) return "TBD";
    const raceDate = new Date(dateString);
    const today = new Date();
    const diffTime = raceDate - today;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays > 0 ? `In ${diffDays} Days` : "This Weekend";
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[80vh]">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-f1-red"></div>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <header className="flex justify-between items-end">
        <div>
          <h2 className="text-3xl font-black italic uppercase tracking-tight">Dashboard</h2>
          <p className="text-white/40 text-sm font-medium">F1 2026 Season Statistics & Analytics</p>
        </div>
        <div className="bg-f1-red/10 border border-f1-red/20 px-4 py-2 rounded-lg flex items-center gap-3">
          <Activity className="w-4 h-4 text-f1-red" />
          <span className="text-xs font-bold uppercase tracking-widest text-f1-red italic">System Online</span>
        </div>
      </header>

      {/* Hero Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="f1-card p-6 relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:scale-110 transition-transform">
            <Trophy className="w-16 h-16" />
          </div>
          <p className="text-white/40 text-[10px] font-bold uppercase tracking-[0.2em] mb-1">Championship Leader</p>
          <h3 className="text-2xl font-black italic uppercase truncate">{standings[0]?.name || "N/A"}</h3>
          <div className="mt-4 flex items-end gap-2">
            <span className="text-3xl font-black text-f1-red italic">{standings[0]?.points || 0}</span>
            <span className="text-xs text-white/40 mb-1 font-bold uppercase italic">Points</span>
          </div>
        </div>

        <div className="f1-card p-6 relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:scale-110 transition-transform">
            <Timer className="w-16 h-16" />
          </div>
          <p className="text-white/40 text-[10px] font-bold uppercase tracking-[0.2em] mb-1">Upcoming Grand Prix</p>
          <h3 className="text-2xl font-black italic uppercase truncate">{nextRace?.name || "N/A"}</h3>
          <div className="mt-4 flex items-center gap-2 text-f1-red">
            <TrendingUp className="w-4 h-4" />
            <span className="text-xs font-bold uppercase italic tracking-widest">{calculateDaysUntil(nextRace?.date)}</span>
          </div>
        </div>

        <div className="f1-card p-6 relative overflow-hidden group bg-gradient-to-br from-f1-dark to-[#1a1a24]">
          <div className="absolute top-0 right-0 p-4 opacity-20 group-hover:scale-110 transition-transform text-f1-red">
            <MapPin className="w-16 h-16" />
          </div>
          <p className="text-white/40 text-[10px] font-bold uppercase tracking-[0.2em] mb-1">Track Venue</p>
          <h3 className="text-2xl font-black italic uppercase truncate">{nextRace?.location?.split(',')[0] || "N/A"}</h3>
          <div className="mt-4 flex items-center gap-2">
            <span className="text-xs text-white/40 font-bold uppercase">{nextRace?.location?.split(',')[1]?.trim() || ""}</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
        {/* Race Schedule */}
        <section className="space-y-4">
          <div className="flex items-center justify-between border-l-4 border-f1-red pl-4">
            <h4 className="text-lg font-black italic uppercase italic">Upcoming Calendar</h4>
          </div>
          <div className="space-y-3">
            {calendar.map((race, i) => (
              <div key={i} className="f1-card p-4 flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 bg-white/5 rounded flex flex-col items-center justify-center border border-white/5">
                    <span className="text-[10px] font-bold text-white/40 uppercase font-mono">{race.date.split('-')[1]}</span>
                    <span className="text-sm font-black italic">{race.date.split('-')[2]}</span>
                  </div>
                  <div>
                    <p className="text-sm font-bold uppercase italic">{race.name}</p>
                    <p className="text-[10px] text-white/40 uppercase tracking-widest">{race.location}</p>
                  </div>
                </div>
                <div className={`f1-badge ${race.status === 'completed' ? 'bg-white/10 text-white/40' : 'bg-f1-red text-white animate-pulse'}`}>
                  {race.status}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Top 5 Standings */}
        <section className="space-y-4">
          <div className="flex items-center justify-between border-l-4 border-f1-red pl-4">
            <h4 className="text-lg font-black italic uppercase italic">Standings Leaders</h4>
            <button className="text-[10px] font-bold uppercase tracking-[0.2em] text-f1-red hover:underline flex items-center gap-1">
              Full Results <ChevronRight className="w-3 h-3" />
            </button>
          </div>
          <div className="f1-card overflow-hidden">
            <table className="w-full text-left">
              <thead className="f1-table-header">
                <tr>
                  <th className="px-4 py-3">Pos</th>
                  <th className="px-4 py-3">Driver</th>
                  <th className="px-4 py-3">Team</th>
                  <th className="px-4 py-3 text-right">PTS</th>
                </tr>
              </thead>
              <tbody>
                {standings.map((driver, i) => (
                  <tr key={i} className="f1-table-row group">
                    <td className="px-4 py-4 text-sm font-black italic">{driver.position}</td>
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-2">
                        <div className="w-1 h-3 rounded-full opacity-60 group-hover:opacity-100 transition-opacity" style={{ backgroundColor: getTeamColor(driver.team) }}></div>
                        <span className="text-sm font-bold uppercase italic group-hover:text-white transition-colors">{driver.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-4 text-[10px] font-bold uppercase tracking-tight" style={{ color: getTeamColor(driver.team) }}>{driver.team}</td>
                    <td className="px-4 py-4 text-sm font-black text-right italic">{driver.points}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
};

export default Dashboard;
