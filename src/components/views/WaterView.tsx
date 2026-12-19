import React from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { AlertTriangle, Droplets, Power } from 'lucide-react';
import { useSmartHome } from '../../store/smartHomeStore';

const WATER_HISTORY = [
  { day: 'Mon', liters: 610 },
  { day: 'Tue', liters: 580 },
  { day: 'Wed', liters: 645 },
  { day: 'Thu', liters: 720 },
  { day: 'Fri', liters: 690 },
  { day: 'Sat', liters: 810 },
  { day: 'Sun', liters: 642 },
];

export const WaterView: React.FC = () => {
  const { water, toggleWaterPump, updateWaterSettings } = useSmartHome();

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs text-slate-400 mb-1">Overhead · Underground · Pump Automation</p>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-white">
            Water Management
          </h1>
        </div>
        <button
          onClick={toggleWaterPump}
          className={`flex items-center gap-2 px-5 py-2.5 text-xs font-semibold rounded-lg border cursor-pointer transition-colors ${
            water.pumpRunning
              ? 'bg-sky-400/20 border-sky-400/60 text-sky-200'
              : 'bg-cyan-400 border-cyan-300 text-slate-950 hover:bg-cyan-300'
          }`}
        >
          <Power className="w-4 h-4" />
          {water.pumpRunning ? 'Stop Transfer Pump' : 'Start Transfer Pump'}
        </button>
      </div>

      {(water.overflowAlert || water.leakDetected) && (
        <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-amber-500/10 border border-amber-400/40 text-amber-200 text-sm">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>
            {water.overflowAlert ? 'Overhead tank nearing overflow threshold. ' : ''}
            {water.leakDetected ? 'Simulated leakage sensor triggered in utility manifold.' : ''}
          </span>
        </div>
      )}

      {/* Tank Visual Indicators */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-[#0c1424] border border-slate-800/80 rounded-xl p-6 flex items-center gap-6">
          <div className="relative w-24 h-40 rounded-xl border border-slate-700 bg-[#060b16] overflow-hidden shrink-0">
            <div
              className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-cyan-600 to-sky-400 transition-all duration-700"
              style={{ height: `${water.overheadTankPercent}%` }}
            />
          </div>
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <Droplets className="w-4 h-4 text-sky-400" />
              Overhead Storage Tank
            </div>
            <div className="font-mono text-4xl font-semibold text-white tabular-nums">
              {water.overheadTankPercent.toFixed(1)}%
            </div>
            <div className="text-xs text-slate-400 tabular-nums">
              {Math.round((water.overheadTankPercent / 100) * water.overheadCapacityLiters).toLocaleString()} / {water.overheadCapacityLiters.toLocaleString()} L
            </div>
          </div>
        </div>

        <div className="bg-[#0c1424] border border-slate-800/80 rounded-xl p-6 flex items-center gap-6">
          <div className="relative w-24 h-40 rounded-xl border border-slate-700 bg-[#060b16] overflow-hidden shrink-0">
            <div
              className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-blue-700 to-cyan-500 transition-all duration-700"
              style={{ height: `${water.undergroundTankPercent}%` }}
            />
          </div>
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <Droplets className="w-4 h-4 text-cyan-400" />
              Underground Sump Tank
            </div>
            <div className="font-mono text-4xl font-semibold text-white tabular-nums">
              {water.undergroundTankPercent.toFixed(1)}%
            </div>
            <div className="text-xs text-slate-400 tabular-nums">
              {Math.round((water.undergroundTankPercent / 100) * water.undergroundCapacityLiters).toLocaleString()} / {water.undergroundCapacityLiters.toLocaleString()} L
            </div>
          </div>
        </div>
      </div>

      {/* Pump Schedule & Consumption Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-[#0c1424] border border-slate-800/80 rounded-xl p-6 space-y-5">
          <h2 className="font-display text-lg font-semibold text-white">Pump Scheduling & Alerts</h2>
          <div className="flex items-center justify-between py-2.5 border-b border-slate-800/70">
            <span className="text-sm text-slate-200">Automated schedule</span>
            <button
              onClick={() => updateWaterSettings({ pumpScheduleEnabled: !water.pumpScheduleEnabled })}
              className={`px-3 py-1 text-xs rounded-md border cursor-pointer ${
                water.pumpScheduleEnabled
                  ? 'bg-cyan-500/20 border-cyan-400 text-cyan-300'
                  : 'bg-[#080f1e] border-slate-700 text-slate-400'
              }`}
            >
              {water.pumpScheduleEnabled ? 'Enabled' : 'Disabled'}
            </button>
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1.5">Daily run window</label>
            <input
              type="text"
              value={water.pumpScheduleWindow}
              onChange={(e) => updateWaterSettings({ pumpScheduleWindow: e.target.value })}
              className="w-full bg-[#080f1e] border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
            />
          </div>
          <div className="text-xs text-slate-400 leading-relaxed pt-2 border-t border-slate-800/70">
            Safety note: Real pump automation requires appropriately rated relay contactors and licensed electrical installation.
          </div>
        </div>

        <div className="lg:col-span-7 bg-[#0c1424] border border-slate-800/80 rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-display text-lg font-semibold text-white">Consumption History</h2>
              <p className="text-xs text-slate-400 tabular-nums">
                Today (simulated): {water.dailyConsumptionLiters} L
              </p>
            </div>
          </div>
          <div className="h-[240px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={WATER_HISTORY}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="day" stroke="#64748b" fontSize={12} />
                <YAxis stroke="#64748b" fontSize={12} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#080f1e', border: '1px solid #334155', borderRadius: 8, color: '#f1f5f9' }}
                />
                <Bar dataKey="liters" fill="#38bdf8" radius={[4, 4, 0, 0]} name="Liters" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};
