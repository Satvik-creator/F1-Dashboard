import React from 'react';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  Legend,
  AreaChart,
  Area
} from 'recharts';

const TelemetryChart = ({ data, driver }) => {
  if (!data || data.length === 0) {
    return (
      <div className="h-64 flex flex-col items-center justify-center text-white/20 bg-white/5 rounded-xl border border-white/5">
        <p className="text-xs font-black uppercase tracking-widest italic">No Telemetry Stream Available</p>
      </div>
    );
  }
  // Preprocess data: convert boolean Brake to numeric 0/100
  const chartData = data.map(d => ({
    ...d,
    Brake: typeof d.Brake === 'boolean' ? (d.Brake ? 100 : 0) : d.Brake
  }));

  return (
    <div className="space-y-6">
      {/* Speed Chart */}
      <div className="f1-card p-6 h-80">
        <div className="flex justify-between items-center mb-6">
          <h5 className="text-sm font-black italic uppercase italic tracking-wider flex items-center gap-2">
            <div className="w-1 h-3 bg-f1-red rounded-full"></div>
            Velocity Profile (KM/H)
          </h5>
          <span className="text-[10px] font-bold uppercase tracking-widest text-[#5EEAD4]">{driver}</span>
        </div>
        <ResponsiveContainer width="100%" height="80%">
          <AreaChart data={chartData}>
            <defs>
              <linearGradient id="speedGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#E10600" stopOpacity={0.3}/>
                <stop offset="95%" stopColor="#E10600" stopOpacity={0}/>
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#FFFFFF10" vertical={false} />
            <XAxis 
              dataKey="Distance" 
              tick={{ fontSize: 10, fill: '#FFFFFF40' }} 
              axisLine={false}
              tickLine={false}
              label={{ value: 'Distance (m)', position: 'insideBottom', offset: -5, fontSize: 10, fill: '#FFFFFF40' }}
            />
            <YAxis 
              domain={[0, 340]} 
              tick={{ fontSize: 10, fill: '#FFFFFF40' }} 
              axisLine={false}
              tickLine={false}
            />
            <Tooltip 
              contentStyle={{ backgroundColor: '#15151E', border: '1px solid #FFFFFF10', borderRadius: '8px', fontSize: '10px' }}
              itemStyle={{ fontWeight: 'bold' }}
            />
            <Area 
              type="monotone" 
              dataKey="Speed" 
              stroke="#E10600" 
              strokeWidth={2} 
              fillOpacity={1} 
              fill="url(#speedGradient)" 
              dot={false}
              animationDuration={1500}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Throttle & Brake Chart */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="f1-card p-4 h-64">
          <h5 className="text-[10px] font-black uppercase tracking-widest text-white/40 mb-4 italic">Throttle Input %</h5>
          <ResponsiveContainer width="100%" height="80%">
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#FFFFFF05" vertical={false} />
              <XAxis dataKey="Distance" hide />
              <YAxis domain={[0, 100]} hide />
              <Tooltip 
                contentStyle={{ backgroundColor: '#15151E', border: '1px solid #FFFFFF10', fontSize: '10px' }}
              />
              <Line 
                type="stepAfter" 
                dataKey="Throttle" 
                stroke="#22C55E" 
                strokeWidth={2} 
                dot={false} 
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="f1-card p-4 h-64">
          <h5 className="text-[10px] font-black uppercase tracking-widest text-white/40 mb-4 italic">Brake Pressure</h5>
          <ResponsiveContainer width="100%" height="80%">
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#FFFFFF05" vertical={false} />
              <XAxis dataKey="Distance" hide />
              <YAxis domain={[0, 100]} hide />
              <Tooltip 
                contentStyle={{ backgroundColor: '#15151E', border: '1px solid #FFFFFF10', fontSize: '10px' }}
              />
              <Line 
                type="stepAfter" 
                dataKey="Brake" 
                stroke="#E10600" 
                strokeWidth={2} 
                dot={false} 
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};

export default TelemetryChart;
