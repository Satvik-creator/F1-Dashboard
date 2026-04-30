import React, { useState, useEffect } from 'react';
import { getCalendar } from '../api/api';
import { 
  Calendar as CalendarIcon, 
  MapPin, 
  Clock, 
  ChevronRight,
  TrendingDown,
  Activity,
  Flag
} from 'lucide-react';

const CalendarPage = () => {
  const [calendar, setCalendar] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await getCalendar();
        setCalendar(res.data?.data || res.data || []);
      } catch (err) {
        console.error("Calendar data load failed:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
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
      <header>
        <h2 className="text-3xl font-black italic uppercase tracking-tight">Race Calendar</h2>
        <p className="text-white/40 text-sm font-medium uppercase italic tracking-wider">Official F1 2026 Event Schedule</p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {calendar.map((race, i) => (
          <div key={i} className="f1-card group">
            <div className="h-2 bg-f1-red scale-x-0 group-hover:scale-x-100 transition-transform origin-left"></div>
            <div className="p-6">
              <div className="flex justify-between items-start mb-4">
                <div className="flex flex-col">
                  <span className="text-f1-red text-[10px] font-black uppercase tracking-[0.2em] mb-1 italic">ROUND {race.round}</span>
                  <h3 className="text-xl font-black italic uppercase italic leading-none">{race.name}</h3>
                </div>
                <div className={`f1-badge ${race.status === 'completed' ? 'bg-white/10 text-white/40' : 'bg-f1-red text-white'}`}>
                  {race.status}
                </div>
              </div>
              
              <div className="space-y-3 pt-4 border-t border-white/5">
                <div className="flex items-center gap-3 text-white/60">
                  <MapPin className="w-4 h-4 text-f1-red" />
                  <span className="text-xs font-bold uppercase tracking-tight">{race.location}</span>
                </div>
                <div className="flex items-center gap-3 text-white/60">
                  <Clock className="w-4 h-4 text-f1-red" />
                  <span className="text-xs font-bold uppercase tracking-tight font-mono">{race.date}</span>
                </div>
              </div>
              
              <button className="w-full mt-6 py-3 bg-white/5 hover:bg-f1-red transition-all group-hover:bg-f1-red rounded text-[10px] font-black uppercase tracking-[0.2em] flex items-center justify-center gap-2">
                Session Details <ChevronRight className="w-3 h-3" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default CalendarPage;
