import React, { useState, useEffect } from 'react';
import { getDriverStandings } from '../api/api';
import { getTeamColor } from '../utils/colors';
import { 
  Trophy, 
  Users, 
  TrendingUp, 
  Activity,
  Award,
  ChevronRight
} from 'lucide-react';

const Standings = () => {
  const [standings, setStandings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStandings = async () => {
      try {
        const res = await getDriverStandings();
        setStandings(res.data?.data || res.data || []);
      } catch (err) {
        console.error("Standings data load failed:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchStandings();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[80vh]">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-f1-red"></div>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <header className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 border-b border-white/5 pb-6">
        <div>
          <h2 className="text-3xl font-black italic uppercase tracking-tight">Drivers Championship</h2>
          <p className="text-white/40 text-sm font-medium uppercase italic tracking-wider">Official 2026 Season Standings</p>
        </div>
        <div className="flex gap-4">
          <button className="px-4 py-2 bg-f1-red text-white text-[10px] font-black uppercase italic tracking-widest rounded transition-all hover:scale-105 active:scale-95 shadow-lg shadow-f1-red/20">
            Export Data
          </button>
        </div>
      </header>

      {/* Podium Highlights */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-end pt-4">
        {/* P2 */}
        <div className="f1-card p-6 order-2 md:order-1 h-fit bg-gradient-to-t from-gray-500/10 to-transparent border-gray-500/20">
          <div className="flex flex-col items-center text-center gap-4">
             <div className="w-16 h-16 bg-gray-500/20 rounded-full flex items-center justify-center border-2 border-gray-500/30">
               <Award className="w-8 h-8 text-gray-400" />
             </div>
             <div>
               <p className="text-[10px] font-black uppercase text-gray-400 tracking-widest mb-1">P2</p>
               <h3 className="text-xl font-black italic uppercase">{standings[1]?.name || "N/A"}</h3>
               <p className="text-[10px] uppercase font-bold" style={{ color: getTeamColor(standings[1]?.team) }}>{standings[1]?.team || "N/A"}</p>
             </div>
             <div className="text-2xl font-black italic text-gray-400">{standings[1]?.points || 0} PTS</div>
          </div>
        </div>

        {/* P1 */}
        <div className="f1-card p-8 order-1 md:order-2 bg-gradient-to-t from-f1-red/20 to-transparent border-f1-red/30 -translate-y-4 shadow-2xl shadow-f1-red/5">
          <div className="flex flex-col items-center text-center gap-6">
             <div className="w-20 h-20 bg-f1-red rounded-full flex items-center justify-center border-4 border-f1-red/20 animate-pulse">
               <Trophy className="w-10 h-10 text-white fill-current" />
             </div>
             <div>
               <p className="text-[10px] font-black uppercase text-f1-red tracking-widest mb-1 italic">World Leader</p>
               <h3 className="text-3xl font-black italic uppercase tracking-tighter">{standings[0]?.name || "N/A"}</h3>
               <p className="text-[10px] uppercase font-bold tracking-widest" style={{ color: getTeamColor(standings[0]?.team) }}>{standings[0]?.team || "N/A"}</p>
             </div>
             <div className="flex items-end gap-2">
               <span className="text-4xl font-black italic text-f1-red">{standings[0]?.points || 0}</span>
               <span className="text-xs text-white/40 font-bold uppercase italic mb-1">POINTS</span>
             </div>
          </div>
        </div>

        {/* P3 */}
        <div className="f1-card p-6 order-3 md:order-3 h-fit bg-gradient-to-t from-orange-600/10 to-transparent border-orange-600/20">
          <div className="flex flex-col items-center text-center gap-4">
             <div className="w-16 h-16 bg-orange-600/20 rounded-full flex items-center justify-center border-2 border-orange-600/30">
               <Award className="w-8 h-8 text-orange-600" />
             </div>
             <div>
               <p className="text-[10px] font-black uppercase text-orange-600 tracking-widest mb-1">P3</p>
               <h3 className="text-xl font-black italic uppercase">{standings[2]?.name || "N/A"}</h3>
               <p className="text-[10px] uppercase font-bold" style={{ color: getTeamColor(standings[2]?.team) }}>{standings[2]?.team || "N/A"}</p>
             </div>
             <div className="text-2xl font-black italic text-orange-600">{standings[2]?.points || 0} PTS</div>
          </div>
        </div>
      </div>

      {/* Main Table */}
      <div className="f1-card overflow-hidden">
        <table className="w-full text-left">
          <thead className="f1-table-header">
            <tr>
              <th className="px-6 py-4">Rank</th>
              <th className="px-6 py-4">Driver</th>
              <th className="px-6 py-4">Constructor</th>
              <th className="px-6 py-4 text-right">Points</th>
              <th className="px-6 py-4 text-center">Trend</th>
            </tr>
          </thead>
          <tbody>
            {standings.map((driver, i) => (
              <tr key={i} className="f1-table-row group">
                <td className="px-6 py-5 text-lg font-black italic text-white/20 group-hover:text-white transition-colors">{i + 1}</td>
                <td className="px-6 py-5">
                   <div className="flex items-center gap-3">
                     <div className="w-1 h-4 rounded-full opacity-60 group-hover:opacity-100 transition-opacity" style={{ backgroundColor: getTeamColor(driver.team) }}></div>
                     <span className="text-sm font-black italic uppercase tracking-wider">{driver.name}</span>
                   </div>
                </td>
                <td className="px-6 py-5 text-[10px] font-bold uppercase tracking-widest" style={{ color: getTeamColor(driver.team) }}>{driver.team}</td>
                <td className="px-6 py-5 text-right font-black italic text-white group-hover:text-f1-red transition-colors text-lg">{driver.points}</td>
                <td className="px-6 py-5">
                   <div className="flex justify-center">
                     <TrendingUp className="w-4 h-4 text-green-500 opacity-40" />
                   </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default Standings;
