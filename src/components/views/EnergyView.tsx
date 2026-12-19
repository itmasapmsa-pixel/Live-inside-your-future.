import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertTriangle, BatteryCharging, Sun, Zap } from 'lucide-react';
import { useSmartHome } from '../../store/smartHomeStore';

type RangeKey = 'daily' | 'weekly' | 'monthly' | 'annual';

const SERIES_DATA: Record<RangeKey, { label: string; usage: number; solar: number }[]> = {
  daily: [
    { label: '00h', usage: 1.2, solar: 0 },
    { label: '04h', usage: 1.0, solar: 0 },
    { label: '08h', usage: 2.6, solar: 1.9 },
    { label: '12h', usage: 3.4, solar: 5.8 },
    { label: '16h', usage: 3.8, solar: 3.9 },
    { label: '20h', usage: 4.5, solar: 0.2 },
  ],
  weekly: [
    { label: 'Mon', usage: 26, solar: 21 },
    { label: 'Tue', usage: 29, solar: 23 },
    { label: 'Wed', usage: 24, solar: 18 },
    { label: 'Thu', usage: 31, solar: 25 },
    { label: 'Fri', usage: 34, solar: 22 },
    { label: 'Sat', usage: 38, solar: 26 },
    { label: 'Sun', usage: 33, solar: 24 },
  ],
  monthly: [
    { label: 'Wk 1', usage: 196, solar: 150 },
    { label: 'Wk 2', usage: 214, solar: 162 },
    { label: 'Wk 3', usage: 188, solar: 148 },
    { label: 'Wk 4', usage: 208, solar: 158 },
  ],
  annual: [
    { label: 'Q1', usage: 2280, solar: 1420 },
    { label: 'Q2', usage: 2640, solar: 1960 },
    { label: 'Q3', usage: 2920, solar: 2180 },
    { label: 'Q4', usage: 2410, solar: 1540 },
  ],
};

export const EnergyView: React.FC = () => {
  const {
    devices,
    energy,
    totalPowerKw,
    intelligentModes,
    toggleIntelligentMode,
    updateIntelligentModeThreshold,
    updateEnergySettings,
  } = useSmartHome();

  const [range, setRange] = useState<RangeKey>('daily');

  const breakdown = useMemo(() => {
    const groups = { AC: 0, Lighting: 0, Geysers: 0, Pumps: 0, Appliances: 0 };
    devices.forEach((d) => {
      if (!d.isOn) return;
      if (d.type === 'ac') groups.AC += d.currentWatts;
      else if (d.type === 'light' || d.type === 'rgb_light') groups.Lighting += d.currentWatts;
      else if (d.type === 'geyser') groups.Geysers += d.currentWatts;
      else if (d.type === 'pump') groups.Pumps += d.currentWatts;
      else groups.Appliances += d.currentWatts;
    });
    return Object.entries(groups).map(([name, watts]) => ({ name, watts }));
  }, [devices]);

  const overBudget = totalPowerKw > energy.alertThresholdKw;
  const estMonthlyBill = (energy.dailyKwh * 30 * energy.costPerKwh).toFixed(2);

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs text-slate-400 mb-1">Consumption · Solar · Intelligent Efficiency</p>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-white">
            Energy Centre
          </h1>
        </div>
        <div className="flex items-center gap-1 p-1 bg-[#0c1424] border border-slate-800 rounded-lg">
          {(['daily', 'weekly', 'monthly', 'annual'] as RangeKey[]).map((r) => (
            <button
              key={r}
              onClick={() => setRange(r)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize cursor-pointer ${
                range === r ? 'bg-cyan-500/20 text-cyan-300' : 'text-slate-400 hover:text-white'
              }`}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      {overBudget && (
        <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-amber-500/10 border border-amber-400/40 text-amber-200 text-sm">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>
            High consumption alert: live load ({totalPowerKw.toFixed(2)} kW) exceeds threshold ({energy.alertThresholdKw.toFixed(1)} kW).
          </span>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-[#0c1424] border border-slate-800/80 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Live Load</span>
            <Zap className="w-4 h-4 text-cyan-300" />
          </div>
          <div className="mt-3 font-mono text-2xl font-semibold text-white tabular-nums">
            {totalPowerKw.toFixed(2)} kW
          </div>
          <div className="mt-1 text-xs text-slate-400 tabular-nums">
            Grid import {energy.gridImportKw.toFixed(2)} kW
          </div>
        </div>
        <div className="bg-[#0c1424] border border-slate-800/80 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Solar Generation</span>
            <Sun className="w-4 h-4 text-[#e2c268]" />
          </div>
          <div className="mt-3 font-mono text-2xl font-semibold text-[#e2c268] tabular-nums">
            {energy.solarGenerationKw.toFixed(2)} kW
          </div>
          <div className="mt-1 text-xs text-slate-400">Rooftop 10-panel array (sim)</div>
        </div>
        <div className="bg-[#0c1424] border border-slate-800/80 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Battery Reserve</span>
            <BatteryCharging className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="mt-3 font-mono text-2xl font-semibold text-white tabular-nums">
            {energy.batteryPercent}%
          </div>
          <div className="mt-1 text-xs text-slate-400 tabular-nums">
            {energy.batteryCapacityKwh} kWh wall storage
          </div>
        </div>
        <div className="bg-[#0c1424] border border-slate-800/80 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Est. Monthly Bill</span>
            <span className="font-mono text-[11px]">${energy.costPerKwh}/kWh</span>
          </div>
          <div className="mt-3 font-mono text-2xl font-semibold text-white tabular-nums">
            ${estMonthlyBill}
          </div>
          <div className="mt-1 text-xs text-slate-400">Based on {energy.dailyKwh} kWh/day</div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-[#0c1424] border border-slate-800/80 rounded-xl p-6">
          <h2 className="font-display text-lg font-semibold text-white mb-1">
            Usage vs Solar Generation
          </h2>
          <p className="text-xs text-slate-400 mb-5 capitalize">
            Simulated {range} profile (kW / kWh)
          </p>
          <div className="h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={SERIES_DATA[range]}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="label" stroke="#64748b" fontSize={12} />
                <YAxis stroke="#64748b" fontSize={12} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#080f1e', border: '1px solid #334155', borderRadius: 8, color: '#f1f5f9' }}
                />
                <Area type="monotone" dataKey="usage" stroke="#22d3ee" fill="#06b6d4" fillOpacity={0.18} name="Consumption" />
                <Area type="monotone" dataKey="solar" stroke="#e2c268" fill="#d4af37" fillOpacity={0.16} name="Solar" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 bg-[#0c1424] border border-slate-800/80 rounded-xl p-6">
          <h2 className="font-display text-lg font-semibold text-white mb-1">
            Live Appliance Load
          </h2>
          <p className="text-xs text-slate-400 mb-5">Watts drawn by active device category</p>
          <div className="h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={breakdown} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis type="number" stroke="#64748b" fontSize={12} />
                <YAxis type="category" dataKey="name" stroke="#94a3b8" fontSize={12} width={82} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#080f1e', border: '1px solid #334155', borderRadius: 8, color: '#f1f5f9' }}
                />
                <Bar dataKey="watts" fill="#22d3ee" radius={[0, 4, 4, 0]} name="Watts" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Intelligent Energy Automation Modes */}
      <div className="bg-[#0c1424] border border-slate-800/80 rounded-xl p-6">
        <h2 className="font-display text-lg font-semibold text-white mb-1">Intelligent Automation Modes</h2>
        <p className="text-xs text-slate-400 mb-6">
          Configure automatic energy-saving thresholds and schedules.
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {intelligentModes.map((mode) => (
            <div key={mode.id} className="bg-[#080f1e] border border-slate-800 rounded-xl p-4 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <h3 className="text-sm font-medium text-white">{mode.name}</h3>
                  <button
                    onClick={() => toggleIntelligentMode(mode.id)}
                    className={`px-2.5 py-1 text-[11px] font-medium rounded-md border cursor-pointer shrink-0 ${
                      mode.enabled
                        ? 'bg-cyan-500/20 border-cyan-400/60 text-cyan-300'
                        : 'bg-[#0c1424] border-slate-700 text-slate-400'
                    }`}
                  >
                    {mode.enabled ? 'Enabled' : 'Off'}
                  </button>
                </div>
                <p className="mt-2 text-xs text-slate-400 leading-relaxed">{mode.description}</p>
              </div>
              <div className="flex items-center justify-between pt-3 border-t border-slate-800/70 text-xs">
                <span className="text-slate-400">{mode.scheduleWindow}</span>
                <label className="flex items-center gap-1.5 text-slate-200">
                  <input
                    type="number"
                    value={mode.thresholdValue}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      updateIntelligentModeThreshold(mode.id, val);
                      if (mode.id === 'energy_alert') updateEnergySettings({ alertThresholdKw: val });
                    }}
                    className="w-14 bg-[#0c1424] border border-slate-700 rounded px-1.5 py-0.5 text-right font-mono text-xs tabular-nums"
                  />
                  <span className="text-[11px] text-slate-400">{mode.thresholdUnit}</span>
                </label>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
