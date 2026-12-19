import React, { useMemo, useState } from 'react';
import { Power, Search } from 'lucide-react';
import { useSmartHome } from '../../store/smartHomeStore';
import { VILLA_ROOMS } from '../../villa/villaLayout';

export const DevicesView: React.FC = () => {
  const { devices, toggleDevice, operatingMode, canAccessDevice } = useSmartHome();
  const [query, setQuery] = useState('');
  const [floorFilter, setFloorFilter] = useState<'all' | 'ground' | 'first' | 'second'>('all');

  const roomMap = useMemo(() => new Map(VILLA_ROOMS.map((r) => [r.id, r.name])), []);

  const filtered = useMemo(() => {
    return devices.filter((d) => {
      if (floorFilter !== 'all' && d.floorId !== floorFilter) return false;
      const q = query.trim().toLowerCase();
      if (!q) return true;
      return (
        d.name.toLowerCase().includes(q) ||
        d.type.toLowerCase().includes(q) ||
        d.protocol.toLowerCase().includes(q) ||
        (roomMap.get(d.roomId) ?? '').toLowerCase().includes(q)
      );
    });
  }, [devices, query, floorFilter, roomMap]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs text-slate-400 mb-1">
            Unified Registry · {devices.length} Total Devices · {operatingMode} Mode
          </p>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-white">Devices</h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search device, room, protocol…"
              className="pl-9 pr-3 py-2 bg-[#0c1424] border border-slate-700 rounded-lg text-xs text-white placeholder:text-slate-500 w-60 outline-none focus:border-cyan-400"
            />
          </div>
          <select
            value={floorFilter}
            onChange={(e) => setFloorFilter(e.target.value as typeof floorFilter)}
            className="bg-[#0c1424] border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200 outline-none focus:border-cyan-400 cursor-pointer"
          >
            <option value="all">All floors</option>
            <option value="ground">Ground floor</option>
            <option value="first">First floor</option>
            <option value="second">Second floor</option>
          </select>
        </div>
      </div>

      <div className="bg-[#0c1424] border border-slate-800/80 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-800 text-xs text-slate-400 bg-[#080f1e]">
                <th className="py-3 px-4 font-medium">Device</th>
                <th className="py-3 px-4 font-medium">Room</th>
                <th className="py-3 px-4 font-medium">Protocol</th>
                <th className="py-3 px-4 font-medium">Connection</th>
                <th className="py-3 px-4 font-medium text-right">Power</th>
                <th className="py-3 px-4 font-medium text-right">State</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((dev) => {
                const allowed = canAccessDevice(dev);
                return (
                  <tr key={dev.id} className="border-b border-slate-800/50 last:border-0 hover:bg-[#101a2e]/70">
                    <td className="py-3 px-4">
                      <div className="text-slate-100 font-medium">{dev.name}</div>
                      <div className="text-[11px] text-slate-500 font-mono">{dev.id}</div>
                    </td>
                    <td className="py-3 px-4 text-slate-300">{roomMap.get(dev.roomId) ?? dev.roomId}</td>
                    <td className="py-3 px-4 text-xs text-slate-400 capitalize">{dev.protocol.replace('_', ' ')}</td>
                    <td className="py-3 px-4 text-xs text-slate-300 capitalize">{dev.connectionState}</td>
                    <td className="py-3 px-4 text-right font-mono text-xs text-slate-300 tabular-nums">
                      {dev.currentWatts} W
                    </td>
                    <td className="py-3 px-4 text-right">
                      {dev.type === 'sensor' ? (
                        <span className="text-xs text-slate-400">{dev.sensorValue || 'Active'}</span>
                      ) : (
                        <button
                          disabled={!allowed}
                          onClick={() => toggleDevice(dev.id)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                            dev.isOn
                              ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-300'
                              : 'bg-[#080f1e] border-slate-700 text-slate-400 hover:text-white'
                          }`}
                        >
                          <Power className="w-3 h-3" />
                          {dev.isOn ? 'On' : 'Off'}
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {filtered.length === 0 && (
          <div className="p-10 text-center text-sm text-slate-400">
            No devices match your current search filter.
          </div>
        )}
      </div>
    </div>
  );
};
