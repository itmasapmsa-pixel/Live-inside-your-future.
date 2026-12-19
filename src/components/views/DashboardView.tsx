import React from 'react';
import {
  Cloud,
  CloudRain,
  Compass,
  Droplets,
  Lightbulb,
  Lock,
  Power,
  Shield,
  Sun,
  Thermometer,
  Unlock,
  Zap,
} from 'lucide-react';
import { useSmartHome } from '../../store/smartHomeStore';
import type { FloorId, NavSection } from '../../types/smartHome';

interface DashboardViewProps {
  onNavigate: (section: NavSection) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({ onNavigate }) => {
  const {
    devices,
    scenes,
    activeSceneId,
    activateScene,
    toggleAllLights,
    toggleFloorLights,
    totalPowerKw,
    onlineCount,
    offlineCount,
    energy,
    water,
    environment,
    awayModeArmed,
    operatingMode,
    activityLog,
    toggleDevice,
  } = useSmartHome();

  const mainLock = devices.find((d) => d.id === 'ent_smart_lock');
  const lightsOnCount = devices.filter((d) => (d.type === 'light' || d.type === 'rgb_light') && d.isOn).length;
  const totalLightsCount = devices.filter((d) => d.type === 'light' || d.type === 'rgb_light').length;
  const estimatedDailyCost = (energy.dailyKwh * energy.costPerKwh).toFixed(2);
  const WeatherIcon = environment.weather === 'rain' ? CloudRain : environment.weather === 'cloudy' ? Cloud : Sun;

  return (
    <div className="space-y-8">
      {/* Header row */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs text-slate-400 mb-1">
            {operatingMode} Mode · Live Synchronized Overview
          </p>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-white">
            Smart Dashboard
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => toggleAllLights(lightsOnCount === 0)}
            className="flex items-center gap-2 px-4 py-2 text-xs font-medium bg-[#0e1729] border border-slate-700/80 text-slate-100 rounded-lg hover:border-cyan-400/60 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Power className="w-3.5 h-3.5 text-amber-300" />
            {lightsOnCount > 0 ? 'All Lights Off' : 'All Lights On'}
          </button>
          <button
            onClick={() => onNavigate('enter-villa')}
            className="flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-cyan-400 text-slate-950 rounded-lg hover:bg-cyan-300 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Compass className="w-3.5 h-3.5" />
            Enter 3D Villa
          </button>
        </div>
      </div>

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-[#0c1424] border border-slate-800/80 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Live Electricity</span>
            <Zap className="w-4 h-4 text-cyan-300" />
          </div>
          <div className="mt-3 font-mono text-2xl font-semibold text-white tabular-nums">
            {totalPowerKw.toFixed(2)} kW
          </div>
          <div className="mt-1.5 text-xs text-slate-400 tabular-nums">
            Est. ${estimatedDailyCost}/day · Solar {energy.solarGenerationKw.toFixed(2)} kW
          </div>
        </div>

        <div className="bg-[#0c1424] border border-slate-800/80 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Climate & Weather</span>
            <Thermometer className="w-4 h-4 text-[#e2c268]" />
          </div>
          <div className="mt-3 font-mono text-2xl font-semibold text-white tabular-nums">
            {environment.indoorAvgTempC.toFixed(1)}°C
          </div>
          <div className="mt-1.5 flex items-center gap-1.5 text-xs text-slate-400 capitalize tabular-nums">
            <WeatherIcon className="w-3.5 h-3.5" />
            <span>Outdoor {environment.outdoorTempC.toFixed(1)}°C · {environment.weather}</span>
          </div>
        </div>

        <div className="bg-[#0c1424] border border-slate-800/80 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Water Overhead Tank</span>
            <Droplets className="w-4 h-4 text-sky-400" />
          </div>
          <div className="mt-3 font-mono text-2xl font-semibold text-white tabular-nums">
            {water.overheadTankPercent.toFixed(0)}%
          </div>
          <div className="mt-1.5 text-xs text-slate-400">
            Underground {water.undergroundTankPercent.toFixed(0)}% · Pump {water.pumpRunning ? 'Running' : 'Standby'}
          </div>
        </div>

        <div className="bg-[#0c1424] border border-slate-800/80 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>System & Security</span>
            <Shield className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="mt-3 font-mono text-2xl font-semibold text-white tabular-nums">
            {onlineCount} online
          </div>
          <div className="mt-1.5 text-xs text-slate-400">
            {offlineCount} offline · {awayModeArmed ? 'Away Armed' : 'Home Mode'}
          </div>
        </div>
      </div>

      {/* Scenes & Floor Controls */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 bg-[#0c1424] border border-slate-800/80 rounded-xl p-6">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="font-display text-lg font-semibold text-white">Automation Scenes</h2>
              <p className="text-xs text-slate-400 mt-0.5">One click updates lights, curtains, AC, and 3D ambiance instantly.</p>
            </div>
            <button
              onClick={() => onNavigate('automation')}
              className="text-xs font-medium text-cyan-300 hover:text-cyan-200 cursor-pointer"
            >
              Manage scenes
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {scenes.map((scene) => {
              const active = activeSceneId === scene.id;
              return (
                <button
                  key={scene.id}
                  onClick={() => activateScene(scene.id)}
                  className={`text-left p-4 rounded-lg border transition-colors cursor-pointer ${
                    active
                      ? 'bg-cyan-500/10 border-cyan-400/60 text-white'
                      : 'bg-[#080f1e] border-slate-800/80 text-slate-300 hover:border-slate-600'
                  }`}
                >
                  <div className="text-sm font-medium">{scene.name}</div>
                  <div className="mt-1 text-[11px] text-slate-400">{scene.schedule}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Floor lighting & Main Lock */}
        <div className="bg-[#0c1424] border border-slate-800/80 rounded-xl p-6 flex flex-col justify-between gap-6">
          <div>
            <h2 className="font-display text-lg font-semibold text-white mb-1">Floor Lighting</h2>
            <p className="text-xs text-slate-400 mb-4 tabular-nums">
              {lightsOnCount} of {totalLightsCount} lighting circuits active
            </p>
            <div className="space-y-3">
              {([
                ['ground', 'Ground Floor'],
                ['first', 'First Floor'],
                ['second', 'Second Floor'],
              ] as [FloorId, string][]).map(([floorId, label]) => {
                const fl = devices.filter(
                  (d) => d.floorId === floorId && (d.type === 'light' || d.type === 'rgb_light')
                );
                const onCount = fl.filter((d) => d.isOn).length;
                return (
                  <div
                    key={floorId}
                    className="flex items-center justify-between py-2.5 border-b border-slate-800/70 last:border-0"
                  >
                    <div>
                      <div className="text-sm text-slate-100">{label}</div>
                      <div className="text-[11px] text-slate-400 tabular-nums">
                        {onCount} / {fl.length} on
                      </div>
                    </div>
                    <button
                      onClick={() => toggleFloorLights(floorId, onCount === 0)}
                      className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                        onCount > 0
                          ? 'bg-amber-400/15 border-amber-400/40 text-amber-200'
                          : 'bg-[#080f1e] border-slate-700 text-slate-300'
                      }`}
                    >
                      <Lightbulb className="w-3.5 h-3.5" />
                      {onCount > 0 ? 'Turn Off' : 'Turn On'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {mainLock && (
            <button
              onClick={() => toggleDevice(mainLock.id)}
              className="flex items-center justify-between px-4 py-3 rounded-lg bg-[#080f1e] border border-slate-700/80 hover:border-cyan-400/50 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-3 text-left">
                {mainLock.isOn ? (
                  <Lock className="w-4 h-4 text-emerald-400" />
                ) : (
                  <Unlock className="w-4 h-4 text-amber-300" />
                )}
                <div>
                  <div className="text-xs font-medium text-white">Main Door Lock</div>
                  <div className="text-[11px] text-slate-400">
                    {mainLock.isOn ? 'Locked' : 'Unlocked'} · Click to toggle
                  </div>
                </div>
              </div>
              <span className="text-xs font-medium text-cyan-300">
                {mainLock.isOn ? 'Unlock' : 'Lock'}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Recent Activity Log */}
      <div className="bg-[#0c1424] border border-slate-800/80 rounded-xl p-6">
        <h2 className="font-display text-lg font-semibold text-white mb-4">Recent Household Activity</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-800 text-xs text-slate-400">
                <th className="py-2.5 pr-4 font-medium">Time</th>
                <th className="py-2.5 pr-4 font-medium">Member</th>
                <th className="py-2.5 pr-4 font-medium">Action</th>
                <th className="py-2.5 pr-4 font-medium">Target</th>
                <th className="py-2.5 font-medium text-right">Mode</th>
              </tr>
            </thead>
            <tbody>
              {activityLog.slice(0, 8).map((entry) => (
                <tr key={entry.id} className="border-b border-slate-800/50 last:border-0 text-slate-300">
                  <td className="py-2.5 pr-4 font-mono text-xs text-slate-400 tabular-nums">{entry.timestamp}</td>
                  <td className="py-2.5 pr-4">{entry.actor}</td>
                  <td className="py-2.5 pr-4">{entry.action}</td>
                  <td className="py-2.5 pr-4 text-slate-100">{entry.target}</td>
                  <td className="py-2.5 text-right text-xs text-slate-400">{entry.mode}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
