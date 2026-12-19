import React, { useMemo, useState } from 'react';
import { Fan, Lightbulb, Power, Snowflake, Thermometer } from 'lucide-react';
import { useSmartHome } from '../../store/smartHomeStore';
import { VILLA_ROOMS } from '../../villa/villaLayout';
import type { FloorId } from '../../types/smartHome';

const RGB_SWATCHES = ['#ffe8c2', '#22d3ee', '#38bdf8', '#e2c268', '#a78bfa', '#34d399'];

export const RoomsView: React.FC = () => {
  const {
    devices,
    toggleDevice,
    updateDevice,
    toggleRoomLights,
    performLivingInteraction,
    living,
    canAccessDevice,
  } = useSmartHome();

  const [selectedFloor, setSelectedFloor] = useState<'all' | FloorId>('all');
  const [activeRoomId, setActiveRoomId] = useState<string>('living_room');

  const visibleRooms = useMemo(
    () => (selectedFloor === 'all' ? VILLA_ROOMS : VILLA_ROOMS.filter((r) => r.floorId === selectedFloor)),
    [selectedFloor]
  );

  const selectedRoom = VILLA_ROOMS.find((r) => r.id === activeRoomId) ?? visibleRooms[0] ?? VILLA_ROOMS[0];
  const roomDevices = useMemo(
    () => devices.filter((d) => d.roomId === selectedRoom.id),
    [devices, selectedRoom.id]
  );
  const roomWatts = useMemo(
    () => roomDevices.reduce((sum, d) => sum + (d.isOn ? d.currentWatts : 0), 0),
    [roomDevices]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs text-slate-400 mb-1">Floor & Room-Based Control</p>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-white">Rooms</h1>
        </div>
        <div className="flex items-center gap-1 p-1 bg-[#0c1424] border border-slate-800 rounded-lg">
          {([
            ['all', 'All Floors'],
            ['ground', 'Ground'],
            ['first', 'First'],
            ['second', 'Second'],
          ] as const).map(([val, label]) => (
            <button
              key={val}
              onClick={() => setSelectedFloor(val)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                selectedFloor === val ? 'bg-cyan-500/20 text-cyan-300' : 'text-slate-400 hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Room Selector Column */}
        <div className="lg:col-span-4 space-y-2 max-h-[680px] overflow-y-auto pr-1">
          {visibleRooms.map((room) => {
            const rd = devices.filter((d) => d.roomId === room.id);
            const activeCount = rd.filter((d) => d.isOn && d.type !== 'sensor' && d.type !== 'camera').length;
            const selected = room.id === selectedRoom.id;
            return (
              <button
                key={room.id}
                onClick={() => setActiveRoomId(room.id)}
                className={`w-full text-left p-4 rounded-xl border transition-colors cursor-pointer ${
                  selected
                    ? 'bg-[#101c32] border-cyan-400/60'
                    : 'bg-[#0c1424] border-slate-800/80 hover:border-slate-600'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-white">{room.name}</span>
                  <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                    {room.areaSqFt} sq ft
                  </span>
                </div>
                <div className="mt-1 text-xs text-slate-400">
                  {room.floorId.charAt(0).toUpperCase() + room.floorId.slice(1)} Floor · {activeCount} active
                </div>
              </button>
            );
          })}
        </div>

        {/* Selected Room Control Panel */}
        <div className="lg:col-span-8 bg-[#0c1424] border border-slate-800/80 rounded-xl p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-slate-800 pb-5">
            <div>
              <h2 className="font-display text-2xl font-semibold text-white">{selectedRoom.name}</h2>
              <p className="mt-1 text-sm text-slate-400 max-w-xl">{selectedRoom.description}</p>
              <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-slate-300 tabular-nums">
                <span className="flex items-center gap-1.5">
                  <Thermometer className="w-3.5 h-3.5 text-[#e2c268]" />
                  {selectedRoom.defaultTemp}°C · {selectedRoom.defaultHumidity}% RH
                </span>
                <span>Live draw: {roomWatts} W</span>
                <span>{selectedRoom.areaSqFt} sq ft</span>
              </div>
            </div>
            <button
              onClick={() => toggleRoomLights(selectedRoom.id, !roomDevices.some((d) => (d.type === 'light' || d.type === 'rgb_light') && d.isOn))}
              className="flex items-center gap-2 px-4 py-2 text-xs font-medium bg-[#080f1e] border border-slate-700 rounded-lg text-slate-100 hover:border-amber-400/50 cursor-pointer shrink-0 whitespace-nowrap"
            >
              <Lightbulb className="w-3.5 h-3.5 text-amber-300" />
              Toggle Room Lights
            </button>
          </div>

          {/* Virtual Living Interactive Actions for this room */}
          {(selectedRoom.id === 'living_room' ||
            selectedRoom.id === 'kitchen' ||
            selectedRoom.id === 'guest_bathroom' ||
            selectedRoom.id === 'master_bedroom' ||
            selectedRoom.id === 'swimming_pool') && (
            <div className="flex flex-wrap gap-2">
              {selectedRoom.id === 'living_room' && (
                <button
                  onClick={() => performLivingInteraction('sit_sofa')}
                  className="px-3.5 py-2 text-xs font-medium rounded-lg bg-[#080f1e] border border-slate-700 text-slate-200 hover:border-cyan-400 cursor-pointer"
                >
                  {living.posture === 'sitting_sofa' ? 'Stand Up from Sofa' : 'Sit on Sofa'}
                </button>
              )}
              {selectedRoom.id === 'kitchen' && (
                <>
                  <button
                    onClick={() => performLivingInteraction('toggle_fridge')}
                    className="px-3.5 py-2 text-xs font-medium rounded-lg bg-[#080f1e] border border-slate-700 text-slate-200 hover:border-cyan-400 cursor-pointer"
                  >
                    {living.fridgeOpen ? 'Close Refrigerator' : 'Open Refrigerator'}
                  </button>
                  <button
                    onClick={() => performLivingInteraction('toggle_cabinet')}
                    className="px-3.5 py-2 text-xs font-medium rounded-lg bg-[#080f1e] border border-slate-700 text-slate-200 hover:border-cyan-400 cursor-pointer"
                  >
                    {living.cabinetOpen ? 'Close Cabinets' : 'Open Cabinets'}
                  </button>
                </>
              )}
              {selectedRoom.id === 'master_bedroom' && (
                <>
                  <button
                    onClick={() => performLivingInteraction('lie_bed')}
                    className="px-3.5 py-2 text-xs font-medium rounded-lg bg-[#080f1e] border border-slate-700 text-slate-200 hover:border-cyan-400 cursor-pointer"
                  >
                    {living.posture === 'lying_bed' ? 'Wake Up' : 'Lie Down on Bed'}
                  </button>
                  <button
                    onClick={() => performLivingInteraction('sleep_cycle')}
                    className="px-3.5 py-2 text-xs font-medium rounded-lg bg-[#080f1e] border border-amber-400/50 text-amber-200 hover:border-amber-300 cursor-pointer"
                  >
                    Sleep Until Morning
                  </button>
                </>
              )}
              {selectedRoom.id === 'swimming_pool' && (
                <button
                  onClick={() => performLivingInteraction('enter_pool')}
                  className="px-3.5 py-2 text-xs font-medium rounded-lg bg-[#080f1e] border border-cyan-400/50 text-cyan-200 cursor-pointer"
                >
                  {living.posture === 'in_pool' ? 'Exit Infinity Pool' : 'Enter Infinity Pool'}
                </button>
              )}
            </div>
          )}

          {/* Device Control Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {roomDevices.map((dev) => {
              const allowed = canAccessDevice(dev);
              return (
                <div
                  key={dev.id}
                  className="bg-[#080f1e] border border-slate-800/90 rounded-xl p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-sm font-medium text-white">{dev.name}</div>
                      <div className="text-[11px] text-slate-400 mt-0.5 capitalize tabular-nums">
                        {dev.type.replace('_', ' ')} · {dev.protocol.replace('_', ' ')} · {dev.currentWatts} W
                      </div>
                    </div>
                    {dev.type !== 'sensor' && (
                      <button
                        disabled={!allowed}
                        onClick={() => toggleDevice(dev.id)}
                        className={`p-2 rounded-lg border transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                          dev.isOn
                            ? 'bg-cyan-500/20 border-cyan-400/60 text-cyan-300'
                            : 'bg-[#0c1424] border-slate-700 text-slate-400 hover:text-white'
                        }`}
                        aria-label={`Toggle ${dev.name}`}
                      >
                        <Power className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  {/* Brightness / Curtain Slider */}
                  {(dev.type === 'light' || dev.type === 'rgb_light' || dev.type === 'curtain') && (
                    <div className="flex items-center gap-3">
                      <span className="text-[11px] text-slate-400 w-16">
                        {dev.type === 'curtain' ? 'Open' : 'Dimmer'}
                      </span>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={dev.level ?? 0}
                        disabled={!allowed}
                        onChange={(e) =>
                          updateDevice(dev.id, {
                            level: Number(e.target.value),
                            isOn: Number(e.target.value) > 0,
                          })
                        }
                        className="lux-slider flex-1"
                      />
                      <span className="font-mono text-xs text-slate-300 tabular-nums w-9 text-right">
                        {dev.level ?? 0}%
                      </span>
                    </div>
                  )}

                  {/* RGB Swatches */}
                  {dev.type === 'rgb_light' && (
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] text-slate-400 w-16">Color</span>
                      {RGB_SWATCHES.map((hex) => (
                        <button
                          key={hex}
                          disabled={!allowed}
                          onClick={() => updateDevice(dev.id, { color: hex, isOn: true })}
                          className={`w-5 h-5 rounded-full border cursor-pointer transition-transform ${
                            dev.color === hex ? 'border-white scale-110' : 'border-slate-700'
                          }`}
                          style={{ backgroundColor: hex }}
                          aria-label={`Set color ${hex}`}
                        />
                      ))}
                    </div>
                  )}

                  {/* Fan Speed */}
                  {dev.type === 'fan' && (
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5 text-[11px] text-slate-400">
                        <Fan className="w-3.5 h-3.5" />
                        Speed
                      </span>
                      <div className="flex gap-1">
                        {[1, 2, 3].map((spd) => (
                          <button
                            key={spd}
                            disabled={!allowed}
                            onClick={() => updateDevice(dev.id, { speed: spd, isOn: true })}
                            className={`px-2.5 py-1 text-xs rounded-md border cursor-pointer ${
                              dev.isOn && dev.speed === spd
                                ? 'bg-cyan-500/20 border-cyan-400 text-cyan-300'
                                : 'bg-[#0c1424] border-slate-700 text-slate-400'
                            }`}
                          >
                            {spd}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* AC Temp & Mode */}
                  {dev.type === 'ac' && (
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="flex items-center gap-1.5 text-[11px] text-slate-400">
                          <Snowflake className="w-3.5 h-3.5 text-sky-300" />
                          Target
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            disabled={!allowed}
                            onClick={() => updateDevice(dev.id, { temperature: Math.max(16, (dev.temperature ?? 22) - 0.5) })}
                            className="w-7 h-7 rounded bg-[#0c1424] border border-slate-700 text-slate-200 cursor-pointer"
                          >
                            -
                          </button>
                          <span className="font-mono text-sm text-white tabular-nums w-14 text-center">
                            {(dev.temperature ?? 22).toFixed(1)}°C
                          </span>
                          <button
                            disabled={!allowed}
                            onClick={() => updateDevice(dev.id, { temperature: Math.min(30, (dev.temperature ?? 22) + 0.5) })}
                            className="w-7 h-7 rounded bg-[#0c1424] border border-slate-700 text-slate-200 cursor-pointer"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  {dev.sensorValue && (
                    <div className="text-xs text-slate-400">Reading: {dev.sensorValue}</div>
                  )}

                  {!allowed && (
                    <div className="text-[11px] text-amber-300">Restricted for current user role</div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
