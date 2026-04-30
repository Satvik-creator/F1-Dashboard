import React, { useState, useEffect } from 'react';
import { getLiveSimulation } from '../api/api';
import { getTeamColor } from '../utils/colors';
import { 
  Flag, 
  Map, 
  Clock, 
  MessageSquare, 
  TrendingUp, 
  Activity,
  AlertTriangle,
  Radio
} from 'lucide-react';

const LiveRace = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await getLiveSimulation();
        if (res.data && res.data.error) {
          setError(res.data.error);
          setData(null);
        } else {
          setData(res.data?.data || res.data);
          setError(null);
        }
      } catch (err) {
        console.error("Live simulation failed:", err);
        setError("Failed to load live data. Make sure backend is running.");
      } finally {
        setLoading(false);
      }
    };

    fetchData();
    // Refresh every 30 seconds for simulation
    const interval = setInterval(fetchData, 30000);
    return () => clearInterval(interval);
  }, []);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-[80vh] gap-4">
        <div className="relative">
          <div className="animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-f1-red"></div>
          <Activity className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-6 h-6 text-f1-red animate-pulse" />
        </div>
        <p className="font-black italic uppercase tracking-tighter text-white/40">Initializing Telemetry Stream...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-8 bg-f1-red/10 border border-f1-red/20 rounded-xl flex flex-col items-center gap-4">
        <AlertTriangle className="w-12 h-12 text-f1-red" />
        <h3 className="text-xl font-black italic uppercase">Telemetry Error</h3>
        <p className="text-white/60 text-center">{error}</p>
        <button onClick={() => window.location.reload()} className="bg-f1-red text-white font-bold italic px-6 py-2 rounded uppercase text-sm hover:scale-105 transition-transform">
          Retry Connection
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <header className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 border-b border-white/5 pb-6">
        <div>
          <div className="flex items-center gap-2 text-f1-red mb-1">
            <Radio className="w-4 h-4 animate-pulse" />
            <span className="text-[10px] font-black uppercase tracking-[0.3em] italic">Live Tracking</span>
          </div>
          <h2 className="text-3xl font-black italic uppercase tracking-tight">{data.event}</h2>
          <p className="text-white/40 text-sm font-medium uppercase italic tracking-wider">{data.session}</p>
        </div>
        
        <div className="flex gap-4">
          <div className="f1-card px-4 py-2 flex flex-col items-center justify-center">
            <span className="text-[10px] text-white/40 font-bold uppercase mb-1">Track Status</span>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-green-500 shadow-[0_0_10px_rgba(34,197,94,0.5)]"></div>
              <span className="text-xs font-black italic uppercase">Green Flag</span>
            </div>
          </div>
          <div className="f1-card px-4 py-2 flex flex-col items-center justify-center min-w-[120px]">
            <span className="text-[10px] text-white/40 font-bold uppercase mb-1">Leader</span>
            <span className="text-xs font-black italic uppercase text-f1-red">{data.results.length > 0 ? data.results[0].driver.split(' ').pop() : 'N/A'}</span>
          </div>
        </div>
      </header>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
        {/* Main Timing Table */}
        <div className="xl:col-span-2 space-y-4">
          <div className="flex items-center gap-2 border-l-4 border-f1-red pl-4">
            <Clock className="w-5 h-5 text-f1-red" />
            <h4 className="text-lg font-black italic uppercase">Lap Timing & Intervals</h4>
          </div>
          <div className="f1-card overflow-x-auto">
            <table className="w-full text-left whitespace-nowrap">
              <thead className="f1-table-header">
                <tr>
                  <th className="px-4 py-3 w-12">Pos</th>
                  <th className="px-4 py-3">Driver</th>
                  <th className="px-4 py-3">Team</th>
                  <th className="px-4 py-3">Grid</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Points</th>
                </tr>
              </thead>
              <tbody>
                {data.results?.map((row, i) => (
                  <tr key={i} className="f1-table-row">
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-black italic">{row.position}</span>
                        {i < 3 && <div className={`w-1 h-1 rounded-full ${i === 0 ? 'bg-yellow-400' : i === 1 ? 'bg-gray-300' : 'bg-orange-600'}`}></div>}
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex flex-col">
                        <span className="text-sm font-bold uppercase italic tracking-wide">{row.driver}</span>
                        <div className="w-full h-0.5 bg-f1-gray rounded-full mt-1 overflow-hidden">
                          <div className="h-full" style={{ width: `${Math.random() * 60 + 40}%`, backgroundColor: getTeamColor(row.team) }}></div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4 text-[10px] font-bold uppercase tracking-tight" style={{ color: getTeamColor(row.team) }}>{row.team}</td>
                    <td className="px-4 py-4 text-xs font-mono text-white/40">{row.grid_position}</td>
                    <td className="px-4 py-4">
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${row.status === 'Finished' ? 'bg-green-500/10 text-green-500' : 'bg-f1-red/10 text-f1-red'}`}>
                        {row.status}
                      </span>
                    </td>
                    <td className="px-4 py-4 text-sm font-black text-right italic">{row.points}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Side Panel: Race Control & Track Map */}
        <div className="space-y-6">
          <section className="space-y-4">
            <div className="flex items-center gap-2 border-l-4 border-f1-red pl-4">
              <MessageSquare className="w-5 h-5 text-f1-red" />
              <h4 className="text-lg font-black italic uppercase">Race Control</h4>
            </div>
            <div className="f1-card max-h-[300px] overflow-y-auto p-4 space-y-4 scrollbar-thin">
              {data.messages && data.messages.length > 0 ? data.messages.map((msg, i) => (
                <div key={i} className="flex gap-3 text-sm animate-in fade-in slide-in-from-right-2 duration-300" style={{ animationDelay: `${i * 100}ms` }}>
                  <span className="text-f1-red font-bold font-mono">[{new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}]</span>
                  <p className="text-white/80 leading-snug">{msg}</p>
                </div>
              )) : (
                <div className="text-white/20 text-center py-8">
                  <Activity className="w-8 h-8 mx-auto mb-2 opacity-10" />
                  <p className="text-xs uppercase font-bold italic tracking-widest">No active messages</p>
                </div>
              )}
            </div>
          </section>

          <section className="space-y-4">
            <div className="flex items-center gap-2 border-l-4 border-f1-red pl-4">
              <Map className="w-5 h-5 text-f1-red" />
              <h4 className="text-lg font-black italic uppercase">Detailed Analytics</h4>
            </div>
            <div className="f1-card p-6 bg-gradient-to-br from-f1-dark to-[#1a1a24]">
              <div className="flex flex-col gap-4">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-white/40 font-bold uppercase">Fastest Lap</span>
                  <span className="font-black italic text-f1-red font-mono">1:34.567</span>
                </div>
                <div className="w-full h-1 bg-white/5 rounded-full">
                  <div className="w-[75%] h-full bg-f1-red rounded-full"></div>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="text-white/40 font-bold uppercase">Sector 1 (Purple)</span>
                  <span className="font-black italic font-mono text-purple-500">28.4 sec</span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="text-white/40 font-bold uppercase">Sector 2</span>
                  <span className="font-black italic font-mono">41.2 sec</span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="text-white/40 font-bold uppercase">Sector 3</span>
                  <span className="font-black italic font-mono">24.9 sec</span>
                </div>
              </div>
              <button className="w-full mt-6 py-3 bg-white/5 hover:bg-white/10 border border-white/5 rounded font-black italic uppercase text-[10px] tracking-[0.2em] transition-all">
                Telemetry Overlay →
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};

export default LiveRace;
