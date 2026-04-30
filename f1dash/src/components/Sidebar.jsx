import React, { useState, useEffect } from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Activity,
  Users,
  TrendingUp,
  Flag,
  Calendar as CalendarIcon
} from 'lucide-react';
import { getCalendar } from '../api/api';

const SidebarItem = ({ to, icon: Icon, label }) => (
  <NavLink
    to={to}
    className={({ isActive }) => `
      flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200 group
      ${isActive
        ? 'bg-f1-red text-white shadow-lg shadow-f1-red/20'
        : 'hover:bg-white/5 text-white/60 hover:text-white'}
    `}
  >
    <Icon className="w-5 h-5" />
    <span className="font-medium">{label}</span>
  </NavLink>
);

const Sidebar = () => {
  const [nextRace, setNextRace] = useState(null);

  useEffect(() => {
    const fetchNextRace = async () => {
      try {
        const res = await getCalendar();
        const calendarData = res.data?.data || res.data || [];
        const upcomingIdx = calendarData.findIndex(r => r.status === 'upcoming');
        setNextRace(upcomingIdx >= 0 ? calendarData[upcomingIdx] : calendarData[0]);
      } catch (err) {
        console.error("Failed to load next race for sidebar:", err);
      }
    };
    fetchNextRace();
  }, []);

  const formatRaceWeekend = (dateString) => {
    if (!dateString) return '';
    const raceDate = new Date(dateString);
    const startDate = new Date(raceDate);
    startDate.setDate(startDate.getDate() - 2);

    const startDay = startDate.getDate();
    const endDay = raceDate.getDate();
    const month = raceDate.toLocaleDateString('en-GB', { month: 'short' });
    const year = raceDate.getFullYear();

    return `${startDay} - ${endDay} ${month} ${year}`;
  };

  return (
    <aside className="fixed left-0 top-0 h-screen w-64 bg-f1-dark border-r border-white/5 flex flex-col z-50">
      <div className="p-6 flex items-center gap-3">
        <div className="w-8 h-8 bg-f1-red rounded flex items-center justify-center font-black italic text-lg shadow-inner">
          F1
        </div>
        <h1 className="text-xl font-black italic tracking-tighter uppercase">
          Analytics
        </h1>
      </div>

      <nav className="flex-1 px-4 py-4 space-y-2">
        <SidebarItem to="/" icon={LayoutDashboard} label="Dashboard" />
        <SidebarItem to="/live" icon={Activity} label="Live Race" />
        <SidebarItem to="/standings" icon={Users} label="Standings" />
        <SidebarItem to="/comparison" icon={TrendingUp} label="Comparison" />
        <SidebarItem to="/calendar" icon={CalendarIcon} label="Calendar" />
      </nav>

      <div className="p-4 mt-auto">
        <div className="bg-white/5 rounded-xl p-4 border border-white/5">
          <div className="flex items-center gap-2 mb-2 text-f1-red">
            <Flag className="w-4 h-4 fill-current" />
            <span className="text-[10px] font-bold uppercase tracking-widest">Next GP</span>
          </div>
          {nextRace ? (
            <>
              <p className="text-sm font-bold mb-1 truncate" title={nextRace.name}>{nextRace.name}</p>
              <p className="text-[10px] text-white/40 uppercase font-mono">{formatRaceWeekend(nextRace.date)}</p>
            </>
          ) : (
            <p className="text-sm font-bold mb-1 text-white/40">Loading...</p>
          )}
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
