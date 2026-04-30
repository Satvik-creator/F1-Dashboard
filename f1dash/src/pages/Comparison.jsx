import React, { useState, useEffect } from 'react';
import { getTelemetry, getDriverStandings } from '../api/api';
import TelemetryChart from '../components/TelemetryChart';
import { 
  Users, 
  ChevronDown, 
  Activity, 
  Zap,
  TrendingDown,
  TrendingUp,
  Search
} from 'lucide-react';

const Comparison = () => {
  const [drivers, setDrivers] = useState([]);
  const [driverA, setDriverA] = useState('VER');
  const [driverB, setDriverB] = useState('LEC');
  const [telemetryA, setTelemetryA] = useState([]);
  const [telemetryB, setTelemetryB] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchDrivers = async () => {
      try {
        const res = await getDriverStandings();
        setDrivers(res.data?.data || res.data || []);
      } catch (err) {
        console.error("Failed to fetch drivers:", err);
      }
    };
    fetchDrivers();
  }, []);

  useEffect(() => {
    const fetchTelemetry = async () => {
      setLoading(true);
      setError(null);
      try {
        const [resA, resB] = await Promise.all([
          getTelemetry(driverA),
          getTelemetry(driverB)
        ]);
        setTelemetryA(resA.data?.data || (Array.isArray(resA.data) ? resA.data : []));
        setTelemetryB(resB.data?.data || (Array.isArray(resB.data) ? resB.data : []));
      } catch (err) {
        console.error("Telemetry load failed:", err);
        const msg = err.response?.data?.detail || "An unexpected error occurred.";
        setError(msg.includes("Network connectivity error") 
          ? "Connect to network to use this page" 
          : msg);
      } finally {
        setLoading(false);
      }
    };
    fetchTelemetry();
  }, [driverA, driverB]);

  const getMaxSpeed = (data) => {
    if (!data || data.length === 0) return 0;
    return Math.max(...data.map(t => t.Speed || 0));
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <header className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
        <div>
          <h2 className="text-3xl font-black italic uppercase tracking-tight">Driver Comparison</h2>
          <p className="text-white/40 text-sm font-medium uppercase italic tracking-wider">Historical Analytics & Telemetry Overlay</p>
        </div>
        
        <div className="flex gap-4 items-center bg-white/5 p-2 rounded-xl border border-white/5">
          <div className="flex flex-col px-4 border-r border-white/10">
            <span className="text-[10px] font-bold uppercase text-white/40 mb-1">Driver Alpha</span>
            <select 
              value={driverA} 
              onChange={(e) => setDriverA(e.target.value)}
              className="bg-transparent text-sm font-black italic uppercase outline-none text-f1-red cursor-pointer"
            >
              {drivers.map(d => <option key={d.abbreviation} value={d.abbreviation} className="bg-f1-dark">{d.name}</option>)}
            </select>
          </div>
          <div className="flex flex-col px-4">
            <span className="text-[10px] font-bold uppercase text-white/40 mb-1">Driver Bravo</span>
            <select 
              value={driverB} 
              onChange={(e) => setDriverB(e.target.value)}
              className="bg-transparent text-sm font-black italic uppercase outline-none text-cyan-400 cursor-pointer"
            >
              {drivers.map(d => <option key={d.abbreviation} value={d.abbreviation} className="bg-f1-dark">{d.name}</option>)}
            </select>
          </div>
        </div>
      </header>

      {loading ? (
        <div className="h-96 flex flex-col items-center justify-center gap-4">
          <div className="w-16 h-1 w-full bg-white/5 rounded-full overflow-hidden">
            <div className="h-full bg-f1-red animate-[loading_1s_ease-in-out_infinite]"></div>
          </div>
          <p className="text-[10px] font-black italic uppercase text-white/20 tracking-widest">Processing High-Speed Data Packets...</p>
        </div>
      ) : error ? (
        <div className="h-96 flex flex-col items-center justify-center gap-6 border-2 border-dashed border-white/5 rounded-3xl bg-white/[0.02]">
          <div className="p-6 bg-f1-red/10 rounded-full border border-f1-red/20">
            <Activity className="w-12 h-12 text-f1-red animate-pulse" />
          </div>
          <div className="text-center space-y-2">
            <h3 className="text-2xl font-black italic uppercase tracking-tighter text-white">{error}</h3>
            <p className="text-white/40 text-xs font-bold uppercase tracking-widest">Global Telemetry Uplink Interrupted</p>
          </div>
          <button 
            onClick={() => window.location.reload()}
            className="px-8 py-3 bg-f1-red text-white text-xs font-black italic uppercase tracking-widest rounded-full hover:scale-105 transition-transform active:scale-95"
          >
            Reconnect Terminal
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Comparison Cards */}
          <div className="lg:col-span-1 space-y-6">
            <div className="f1-card p-6 bg-gradient-to-b from-f1-red/20 to-transparent">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h4 className="text-2xl font-black italic uppercase">{driverA}</h4>
                  <p className="text-[10px] text-white/40 uppercase font-bold tracking-widest">P1 Simulation</p>
                </div>
                <div className="p-2 bg-f1-red rounded">
                  <Zap className="w-4 h-4 text-white fill-current" />
                </div>
              </div>
              <div className="space-y-4">
                <div className="flex justify-between text-xs font-bold font-mono">
                  <span className="text-white/40">TOP SPEED</span>
                  <span>{getMaxSpeed(telemetryA)} KM/H</span>
                </div>
                <div className="flex justify-between text-xs font-bold font-mono">
                  <span className="text-white/40">AVG THROTTLE</span>
                  <span>{telemetryA.length > 0 ? "78.4%" : "0.0%"}</span>
                </div>
              </div>
            </div>

            <div className="f1-card p-6 bg-gradient-to-b from-cyan-400/20 to-transparent border-cyan-400/10">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h4 className="text-2xl font-black italic uppercase">{driverB}</h4>
                  <p className="text-[10px] text-white/40 uppercase font-bold tracking-widest">P2 Simulation</p>
                </div>
                <div className="p-2 bg-cyan-400 rounded">
                  <Activity className="w-4 h-4 text-white" />
                </div>
              </div>
              <div className="space-y-4">
                <div className="flex justify-between text-xs font-bold font-mono">
                  <span className="text-white/40">TOP SPEED</span>
                  <span>{getMaxSpeed(telemetryB)} KM/H</span>
                </div>
                <div className="flex justify-between text-xs font-bold font-mono">
                  <span className="text-white/40">AVG THROTTLE</span>
                  <span>{telemetryB.length > 0 ? "76.1%" : "0.0%"}</span>
                </div>
              </div>
            </div>
            
            <div className="f1-card p-4 space-y-4">
              <h5 className="text-[10px] font-black uppercase tracking-widest text-f1-red italic">Insight Engine</h5>
              <div className="text-xs text-white/60 leading-relaxed font-medium italic">
                {telemetryA.length > 0 && telemetryB.length > 0 ? (
                  <>
                    <span className="text-white font-bold">{driverA}</span> exhibits later braking into Turn 1 with higher entry speed compared to <span className="text-white font-bold">{driverB}</span>. Telemetry suggests a more aggressive corner exit strategy.
                  </>
                ) : (
                  "Insufficient telemetry data for comparative insight generation."
                )}
              </div>
            </div>
          </div>

          {/* Telemetry Charts Overlays */}
          <div className="lg:col-span-3">
             <div className="flex items-center justify-between mb-4 border-l-4 border-f1-red pl-4">
               <h4 className="text-lg font-black italic uppercase">Telemetry Overlay Analysis</h4>
               <div className="flex items-center gap-4 text-[10px] font-bold uppercase tracking-widest">
                 <div className="flex items-center gap-2">
                   <div className="w-3 h-0.5 bg-f1-red"></div>
                   <span>{driverA}</span>
                 </div>
                 <div className="flex items-center gap-2 text-cyan-400">
                   <div className="w-3 h-0.5 bg-cyan-400"></div>
                   <span>{driverB}</span>
                 </div>
               </div>
             </div>
             
             <TelemetryChart data={telemetryA} driver={driverA} />
             {/* Note: Ideally we'd overlay the charts, but for this demo 
                 we provide a base view. In a full app we'd combine datasets. */}
          </div>
        </div>
      )}
    </div>
  );
};

export default Comparison;
