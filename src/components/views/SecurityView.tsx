import React from 'react';
import { Camera, Lock, Shield, ShieldAlert, Unlock } from 'lucide-react';
import { useSmartHome } from '../../store/smartHomeStore';

const CAM_PREVIEWS: Record<string, string> = {
  cam_gate: '/src/assets/images/luxora_villa_hero_1797655425149.jpg',
  cam_pool: '/src/assets/images/luxora_living_interior_1797655424967.jpg',
  cam_roof: '/src/assets/images/luxora_rooftop_terrace_1797655427366.jpg',
};

export const SecurityView: React.FC = () => {
  const {
    devices,
    securityEvents,
    awayModeArmed,
    setAwayModeArmed,
    toggleDevice,
    operatingMode,
  } = useSmartHome();

  const cameras = devices.filter((d) => d.type === 'camera');
  const lock = devices.find((d) => d.id === 'ent_smart_lock');
  const garageDoor = devices.find((d) => d.id === 'gar_door');
  const sensors = devices.filter((d) => d.type === 'sensor');

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs text-slate-400 mb-1">
            Access Control · Sensors · Event Log
          </p>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-white">
            Security Centre
          </h1>
        </div>
        <button
          onClick={() => setAwayModeArmed(!awayModeArmed)}
          className={`flex items-center gap-2 px-5 py-2.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
            awayModeArmed
              ? 'bg-amber-400/20 border-amber-400/60 text-amber-200'
              : 'bg-cyan-400 border-cyan-300 text-slate-950 hover:bg-cyan-300'
          }`}
        >
          {awayModeArmed ? <ShieldAlert className="w-4 h-4" /> : <Shield className="w-4 h-4" />}
          {awayModeArmed ? 'Disarm Away Mode' : 'Arm Away Mode'}
        </button>
      </div>

      {/* Explicit honesty banner for simulated cameras */}
      <div className="px-4 py-3 rounded-xl bg-[#0c1424] border border-slate-700/70 text-xs text-slate-300">
        {operatingMode === 'LIVE'
          ? 'Live Mode active. Camera previews only stream when authorized RTSP/WebRTC feeds are connected on the server.'
          : 'Demo Preview Notice: The camera frames below are static architectural reference renders, not live CCTV video feeds.'}
      </div>

      {/* Camera Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {cameras.map((cam) => {
          const preview = CAM_PREVIEWS[cam.id];
          return (
            <div key={cam.id} className="bg-[#0c1424] border border-slate-800/80 rounded-xl overflow-hidden">
              <div className="relative aspect-video bg-[#050a14] flex items-center justify-center">
                {preview && cam.connectionState === 'online' ? (
                  <>
                    <img
                      src={preview}
                      alt={`${cam.name} demo architectural preview`}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover opacity-85"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/30" />
                    <span className="absolute top-3 left-3 text-[11px] font-medium text-slate-200">
                      Demo Preview · Not Live Video
                    </span>
                  </>
                ) : (
                  <div className="flex flex-col items-center gap-2 text-slate-500">
                    <Camera className="w-7 h-7" />
                    <span className="text-xs">Awaiting authorized camera stream</span>
                  </div>
                )}
              </div>
              <div className="p-4 flex items-center justify-between">
                <div>
                  <div className="text-sm font-medium text-white">{cam.name}</div>
                  <div className="text-[11px] text-slate-400 mt-0.5">{cam.sensorValue}</div>
                </div>
                <span className="text-xs text-slate-400 capitalize">{cam.connectionState}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Access Controls & Sensors */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-[#0c1424] border border-slate-800/80 rounded-xl p-6 space-y-4">
          <h2 className="font-display text-lg font-semibold text-white">Entry Access Control</h2>

          {lock && (
            <div className="flex items-center justify-between p-4 rounded-lg bg-[#080f1e] border border-slate-800">
              <div className="flex items-center gap-3">
                {lock.isOn ? (
                  <Lock className="w-4 h-4 text-emerald-400" />
                ) : (
                  <Unlock className="w-4 h-4 text-amber-300" />
                )}
                <div>
                  <div className="text-sm font-medium text-white">{lock.name}</div>
                  <div className="text-xs text-slate-400">Status: {lock.isOn ? 'Locked' : 'Unlocked'}</div>
                </div>
              </div>
              <button
                onClick={() => toggleDevice(lock.id)}
                className="px-3.5 py-1.5 text-xs font-medium rounded-md border border-slate-700 text-slate-200 hover:border-cyan-400 cursor-pointer"
              >
                {lock.isOn ? 'Unlock' : 'Lock'}
              </button>
            </div>
          )}

          {garageDoor && (
            <div className="flex items-center justify-between p-4 rounded-lg bg-[#080f1e] border border-slate-800">
              <div>
                <div className="text-sm font-medium text-white">{garageDoor.name}</div>
                <div className="text-xs text-slate-400">Status: {garageDoor.isOn ? 'Open' : 'Closed'}</div>
              </div>
              <button
                onClick={() => toggleDevice(garageDoor.id)}
                className="px-3.5 py-1.5 text-xs font-medium rounded-md border border-slate-700 text-slate-200 hover:border-cyan-400 cursor-pointer"
              >
                {garageDoor.isOn ? 'Close' : 'Open'}
              </button>
            </div>
          )}

          <div className="pt-2 space-y-2">
            <h3 className="text-xs font-medium text-slate-400">Door, Window & Motion Sensors</h3>
            {sensors.map((s) => (
              <div key={s.id} className="flex items-center justify-between py-2 border-b border-slate-800/60 last:border-0 text-sm">
                <span className="text-slate-200">{s.name}</span>
                <span className="text-xs text-slate-400">{s.sensorValue}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Event History */}
        <div className="bg-[#0c1424] border border-slate-800/80 rounded-xl p-6">
          <h2 className="font-display text-lg font-semibold text-white mb-4">Security Event History</h2>
          <div className="space-y-3">
            {securityEvents.map((ev) => (
              <div key={ev.id} className="flex items-start justify-between gap-4 py-2.5 border-b border-slate-800/60 last:border-0">
                <div>
                  <div className="text-sm text-slate-100">{ev.title}</div>
                  <div className="text-xs text-slate-400 mt-0.5">
                    {ev.location} · {ev.source}
                  </div>
                </div>
                <span className="font-mono text-xs text-slate-400 tabular-nums shrink-0">{ev.timestamp}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
