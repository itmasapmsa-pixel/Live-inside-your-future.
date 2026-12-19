import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  Cloud,
  CloudRain,
  Eye,
  Footprints,
  Lightbulb,
  Moon,
  Move3d,
  Sun,
  User,
} from 'lucide-react';
import { useSmartHome } from '../store/smartHomeStore';
import {
  CameraMode,
  FloorCutaway,
  NearbyInteraction,
  VillaEngine,
} from '../villa/villaEngine';
import { VILLA_ROOMS } from '../villa/villaLayout';
import type { FloorId, NavSection, WeatherCondition } from '../types/smartHome';

interface VillaViewportProps {
  initialMode: CameraMode;
  onNavigate: (section: NavSection) => void;
}

export const VillaViewport: React.FC<VillaViewportProps> = ({ initialMode, onNavigate }) => {
  const {
    devices,
    environment,
    living,
    graphicsQuality,
    operatingMode,
    toggleDevice,
    toggleRoomLights,
    setEnvironment,
    setLivingAction,
    performLivingInteraction,
  } = useSmartHome();

  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<VillaEngine | null>(null);

  const [cameraMode, setCameraMode] = useState<CameraMode>(initialMode);
  const [cutaway, setCutaway] = useState<FloorCutaway>('all');
  const [dockOpen, setDockOpen] = useState<boolean>(true);
  const [loading, setLoading] = useState<boolean>(true);
  const [webglError, setWebglError] = useState<string | null>(null);

  const [currentRoomId, setCurrentRoomId] = useState<string>(
    initialMode === 'orbit' ? 'living_room' : 'garden'
  );
  const [currentRoomName, setCurrentRoomName] = useState<string>(
    initialMode === 'orbit' ? 'Villa Exterior' : 'Garden & Courtyard'
  );
  const [currentFloor, setCurrentFloor] = useState<FloorId>('ground');
  const [nearby, setNearby] = useState<NearbyInteraction | null>(null);
  const [mobileRun, setMobileRun] = useState<boolean>(false);
  const [paused, setPaused] = useState<boolean>(false);

  const handlersRef = useRef({ performLivingInteraction, toggleDevice, setLivingAction });
  handlersRef.current = { performLivingInteraction, toggleDevice, setLivingAction };

  // Mount Three.js engine once
  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    try {
      const engine = new VillaEngine(
        el,
        { devices, environment, living, graphicsQuality },
        initialMode,
        {
          onRoomChange: (roomId, roomName, floorId) => {
            setCurrentRoomId(roomId);
            setCurrentRoomName(roomName);
            setCurrentFloor(floorId);
          },
          onNearbyInteraction: (info) => setNearby(info),
          onInteract: (actionId) => handlersRef.current.performLivingInteraction(actionId),
          onDeviceClick: (deviceId) => handlersRef.current.toggleDevice(deviceId),
          onTogglePause: () => setPaused((p) => !p),
          onPostureAutoStand: () =>
            handlersRef.current.setLivingAction({ posture: 'standing', activeLabel: null }),
        }
      );
      engineRef.current = engine;
      const timer = window.setTimeout(() => setLoading(false), 320);

      const onKey = (e: KeyboardEvent) => {
        if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
        if (e.key === 'h' || e.key === 'H') setDockOpen((v) => !v);
      };
      window.addEventListener('keydown', onKey);

      return () => {
        window.clearTimeout(timer);
        window.removeEventListener('keydown', onKey);
        engine.dispose();
        engineRef.current = null;
      };
    } catch {
      setWebglError('WebGL could not be initialized on this device.');
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Push live state updates into the running 3D engine without remounting
  useEffect(() => {
    engineRef.current?.syncSnapshot({ devices, environment, living, graphicsQuality });
  }, [devices, environment, living, graphicsQuality]);

  useEffect(() => {
    engineRef.current?.setCameraMode(cameraMode);
  }, [cameraMode]);

  useEffect(() => {
    engineRef.current?.setCutaway(cutaway);
  }, [cutaway]);

  useEffect(() => {
    engineRef.current?.setPaused(paused);
  }, [paused]);

  const roomLights = useMemo(
    () =>
      devices.filter(
        (d) => d.roomId === currentRoomId && (d.type === 'light' || d.type === 'rgb_light')
      ),
    [devices, currentRoomId]
  );
  const anyRoomLightOn = roomLights.some((d) => d.isOn);

  const formattedTime = useMemo(() => {
    const totalMins = Math.floor(environment.timeOfDay * 60) % (24 * 60);
    const h = Math.floor(totalMins / 60);
    const m = totalMins % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }, [environment.timeOfDay]);

  const floorLabel: Record<FloorId, string> = {
    ground: 'Ground Floor',
    first: 'First Floor',
    second: 'Second Floor',
  };

  const setTouchMove = (moveX: number, moveZ: number) => {
    engineRef.current?.setMobileInput({ moveX, moveZ, run: mobileRun });
  };

  return (
    <div className="relative w-full h-screen overflow-hidden bg-[#060b16] select-none">
      {/* Dedicated WebGL Mount Container */}
      <div ref={mountRef} className="absolute inset-0 w-full h-full" />

      {/* Subtle Loading Overlay */}
      {loading && (
        <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-[#060b16] transition-opacity">
          <p className="font-display text-2xl font-semibold tracking-tight text-slate-100">
            LUXORA
          </p>
          <p className="mt-2 text-sm text-slate-400">Preparing three-storey villa geometry…</p>
        </div>
      )}

      {/* Graceful WebGL Fallback */}
      {webglError && (
        <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-[#060b16] p-8 text-center">
          <p className="font-display text-xl font-semibold text-slate-100">{webglError}</p>
          <p className="mt-2 max-w-md text-sm text-slate-400">
            You can continue managing every room, energy schedule, and device from the Smart Dashboard.
          </p>
          <button
            onClick={() => onNavigate('dashboard')}
            className="mt-6 px-5 py-2.5 text-sm font-medium bg-cyan-500 text-slate-950 rounded-lg hover:bg-cyan-400 transition-colors"
          >
            Open Smart Dashboard
          </button>
        </div>
      )}

      {/* Minimal Top-Left Navigation & Current Room Readout (solid rgba, zero backdrop-blur over WebGL) */}
      <div className="absolute top-4 left-4 z-20 flex items-center gap-3">
        <button
          onClick={() => onNavigate('dashboard')}
          className="flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-100 bg-[#080f1e]/90 border border-slate-700/60 rounded-lg hover:border-cyan-400/60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Dashboard
        </button>
        <div className="px-3.5 py-2 bg-[#080f1e]/90 border border-slate-700/60 rounded-lg">
          <div className="text-xs font-medium text-slate-100 whitespace-nowrap">
            {currentRoomName}
          </div>
          <div className="text-[11px] text-slate-400 whitespace-nowrap">
            {floorLabel[currentFloor]} · {operatingMode} Mode · {formattedTime}
          </div>
        </div>
      </div>

      {/* Minimal Top-Right Controls Hint */}
      <div className="hidden lg:flex items-center gap-4 absolute top-4 right-4 z-20 px-3.5 py-2 bg-[#080f1e]/90 border border-slate-700/60 rounded-lg text-[11px] text-slate-300">
        {cameraMode === 'orbit' ? (
          <span>WASD / Arrows pan · Q/E height · Drag orbit · Scroll zoom · ESC pause</span>
        ) : (
          <span>WASD / ↑↓ walk · ←→/Q turn · Drag look · Shift run · Space jump · E interact · ESC pause</span>
        )}
      </div>

      {/* Center First-Person Reticle */}
      {cameraMode === 'first_person' && !paused && (
        <div className="pointer-events-none fixed inset-0 z-10 flex items-center justify-center">
          <div className="w-1.5 h-1.5 rounded-full bg-white/75" />
        </div>
      )}

      {/* ESC Pause Overlay */}
      {paused && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#040812]/80 p-4">
          <div className="w-full max-w-md bg-[#0b1324] border border-slate-700/80 rounded-2xl p-6 space-y-5 shadow-2xl">
            <div>
              <p className="text-xs text-cyan-300">Paused</p>
              <h2 className="font-display text-2xl font-semibold text-white mt-0.5">
                {currentRoomName}
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                {floorLabel[currentFloor]} · {operatingMode} Mode
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs text-slate-300 bg-[#070d19] border border-slate-800 rounded-xl p-3.5">
              <div><span className="font-mono text-cyan-300">W A S D</span> · Move</div>
              <div><span className="font-mono text-cyan-300">↑ ↓</span> · Forward / Back</div>
              <div><span className="font-mono text-cyan-300">← → / Q</span> · Turn Camera</div>
              <div><span className="font-mono text-cyan-300">Mouse Drag</span> · Look / Orbit</div>
              <div><span className="font-mono text-cyan-300">Shift</span> · Run / Fast Pan</div>
              <div><span className="font-mono text-cyan-300">Space</span> · Jump</div>
              <div><span className="font-mono text-cyan-300">E</span> · Interact</div>
              <div><span className="font-mono text-cyan-300">H</span> · Hide Controls</div>
            </div>

            <div className="flex flex-col gap-2.5">
              <button
                onClick={() => setPaused(false)}
                className="w-full py-2.5 text-sm font-semibold bg-cyan-400 text-slate-950 rounded-lg hover:bg-cyan-300 transition-colors cursor-pointer"
              >
                Resume Exploration
              </button>
              <button
                onClick={() => onNavigate('dashboard')}
                className="w-full py-2.5 text-sm font-medium bg-[#080f1e] border border-slate-700 text-slate-100 rounded-lg hover:border-cyan-400/50 transition-colors cursor-pointer"
              >
                Return to Smart Dashboard
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Contextual Interaction Prompt */}
      {cameraMode !== 'orbit' && nearby && (
        <div className="absolute bottom-36 left-1/2 -translate-x-1/2 z-20">
          <button
            onClick={() => engineRef.current?.triggerNearbyInteract()}
            className="flex items-center gap-3 px-4 py-2.5 bg-[#081224]/95 border border-cyan-500/50 rounded-lg text-sm text-slate-100 hover:bg-[#0d1c36] transition-colors cursor-pointer whitespace-nowrap"
          >
            <span className="font-mono text-xs font-semibold text-cyan-300">E</span>
            <span>{nearby.label}</span>
          </button>
        </div>
      )}

      {/* Active Posture Banner */}
      {living.posture !== 'standing' && (
        <div className="absolute top-20 left-4 z-20 flex items-center gap-3 px-3.5 py-2 bg-[#080f1e]/90 border border-amber-400/40 rounded-lg text-xs text-slate-200">
          <span>{living.activeLabel || 'Active interaction'}</span>
          {living.posture === 'lying_bed' && (
            <button
              onClick={() => performLivingInteraction('sleep_cycle')}
              className="text-amber-300 hover:text-amber-200 font-medium underline cursor-pointer"
            >
              Sleep until morning
            </button>
          )}
          <button
            onClick={() =>
              performLivingInteraction(
                living.posture === 'sitting_sofa'
                  ? 'sit_sofa'
                  : living.posture === 'lying_bed'
                    ? 'lie_bed'
                    : living.posture === 'in_pool'
                      ? 'enter_pool'
                      : 'sit_outdoor'
              )
            }
            className="text-cyan-300 hover:text-cyan-200 font-medium cursor-pointer"
          >
            Stand up
          </button>
        </div>
      )}

      {/* Mobile Touch Controls (shown only on narrow viewports in walkthrough modes) */}
      {cameraMode !== 'orbit' && (
        <div className="md:hidden fixed bottom-28 inset-x-4 z-20 flex items-end justify-between pointer-events-none">
          <div className="grid grid-cols-3 gap-1.5 pointer-events-auto">
            <div />
            <button
              onPointerDown={() => setTouchMove(0, 1)}
              onPointerUp={() => setTouchMove(0, 0)}
              onPointerLeave={() => setTouchMove(0, 0)}
              className="w-11 h-11 rounded-lg bg-[#080f1e]/90 border border-slate-700 text-slate-100 text-xs font-medium"
            >
              W
            </button>
            <div />
            <button
              onPointerDown={() => setTouchMove(-1, 0)}
              onPointerUp={() => setTouchMove(0, 0)}
              onPointerLeave={() => setTouchMove(0, 0)}
              className="w-11 h-11 rounded-lg bg-[#080f1e]/90 border border-slate-700 text-slate-100 text-xs font-medium"
            >
              A
            </button>
            <button
              onPointerDown={() => setTouchMove(0, -1)}
              onPointerUp={() => setTouchMove(0, 0)}
              onPointerLeave={() => setTouchMove(0, 0)}
              className="w-11 h-11 rounded-lg bg-[#080f1e]/90 border border-slate-700 text-slate-100 text-xs font-medium"
            >
              S
            </button>
            <button
              onPointerDown={() => setTouchMove(1, 0)}
              onPointerUp={() => setTouchMove(0, 0)}
              onPointerLeave={() => setTouchMove(0, 0)}
              className="w-11 h-11 rounded-lg bg-[#080f1e]/90 border border-slate-700 text-slate-100 text-xs font-medium"
            >
              D
            </button>
          </div>
          <div className="flex flex-col gap-2 pointer-events-auto">
            <button
              onClick={() => setMobileRun((v) => !v)}
              className={`px-3 py-2 rounded-lg text-xs font-medium border ${
                mobileRun
                  ? 'bg-cyan-500 text-slate-950 border-cyan-400'
                  : 'bg-[#080f1e]/90 text-slate-100 border-slate-700'
              }`}
            >
              Run
            </button>
            <button
              onClick={() => engineRef.current?.triggerJump()}
              className="px-3 py-2 rounded-lg bg-[#080f1e]/90 border border-slate-700 text-slate-100 text-xs font-medium"
            >
              Jump
            </button>
          </div>
        </div>
      )}

      {/* Collapsible Unified Bottom Control Dock */}
      <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center max-w-[96vw]">
        <button
          onClick={() => setDockOpen((v) => !v)}
          className="mb-1.5 flex items-center gap-1.5 px-3 py-1 bg-[#080f1e]/95 border border-slate-700/70 rounded-md text-[11px] font-medium text-slate-300 hover:text-white transition-colors cursor-pointer"
        >
          {dockOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
          {dockOpen ? 'Hide Controls' : 'Show Controls'}
        </button>

        {dockOpen && (
          <div className="flex flex-wrap md:flex-nowrap items-center gap-3 px-4 py-3 bg-[#080f1e]/95 border border-slate-700/70 rounded-xl shadow-2xl">
            {/* Camera Mode Segmented Control */}
            <div className="flex items-center gap-1 p-1 bg-[#040812] rounded-lg border border-slate-800/80">
              {([
                ['first_person', 'Walk', Footprints],
                ['third_person', 'Avatar', User],
                ['orbit', 'Orbit', Move3d],
              ] as const).map(([mode, label, Icon]) => (
                <button
                  key={mode}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    setCameraMode(mode);
                    engineRef.current?.focusCanvas();
                  }}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    cameraMode === mode
                      ? 'bg-cyan-500/20 text-cyan-300'
                      : 'text-slate-400 hover:text-slate-100'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {label}
                </button>
              ))}
            </div>

            {/* Floor Cutaway (for Orbit Inspection) */}
            {cameraMode === 'orbit' && (
              <div className="flex items-center gap-1 p-1 bg-[#040812] rounded-lg border border-slate-800/80">
                {(['all', 'ground', 'first', 'second'] as FloorCutaway[]).map((cut) => (
                  <button
                    key={cut}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      setCutaway(cut);
                      engineRef.current?.focusCanvas();
                    }}
                    className={`px-2 py-1.5 text-xs font-medium rounded-md transition-colors capitalize whitespace-nowrap shrink-0 cursor-pointer ${
                      cutaway === cut
                        ? 'bg-slate-700/70 text-white'
                        : 'text-slate-400 hover:text-slate-100'
                    }`}
                  >
                    {cut === 'all' ? 'All' : cut === 'ground' ? 'GF' : cut === 'first' ? '1F' : '2F'}
                  </button>
                ))}
              </div>
            )}

            {/* Room Teleport Selector */}
            <div className="flex items-center gap-1.5">
              <Eye className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <select
                value={currentRoomId}
                onChange={(e) => {
                  const val = e.target.value;
                  e.currentTarget.blur();
                  engineRef.current?.teleportToRoom(val);
                  engineRef.current?.focusCanvas();
                }}
                aria-label="Teleport to room"
                className="bg-[#040812] text-xs text-slate-200 border border-slate-700/80 rounded-lg px-2.5 py-1.5 outline-none focus:border-cyan-500 cursor-pointer max-w-[155px]"
              >
                {VILLA_ROOMS.map((room) => (
                  <option key={room.id} value={room.id}>
                    {room.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Time of Day Slider */}
            <div className="flex items-center gap-2 min-w-[140px]">
              {environment.timeOfDay >= 6 && environment.timeOfDay < 18.5 ? (
                <Sun className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              ) : (
                <Moon className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
              )}
              <input
                type="range"
                min={0}
                max={23.9}
                step={0.1}
                value={environment.timeOfDay}
                onChange={(e) => setEnvironment({ timeOfDay: Number(e.target.value) })}
                aria-label="Time of day"
                className="lux-slider w-20"
              />
              <span className="font-mono text-[11px] text-slate-300 tabular-nums w-10">
                {formattedTime}
              </span>
            </div>

            {/* Weather Toggle */}
            <div className="flex items-center gap-1 p-1 bg-[#040812] rounded-lg border border-slate-800/80">
              {([
                ['clear', Sun],
                ['cloudy', Cloud],
                ['rain', CloudRain],
              ] as [WeatherCondition, React.FC<{ className?: string }>][]).map(([w, Icon]) => (
                <button
                  key={w}
                  onClick={() => setEnvironment({ weather: w })}
                  aria-label={`Weather ${w}`}
                  className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                    environment.weather === w
                      ? 'bg-cyan-500/20 text-cyan-300'
                      : 'text-slate-400 hover:text-slate-100'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                </button>
              ))}
            </div>

            {/* Current Room Lights Quick Toggle */}
            {roomLights.length > 0 && (
              <button
                onClick={() => toggleRoomLights(currentRoomId, !anyRoomLightOn)}
                className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  anyRoomLightOn
                    ? 'bg-amber-400/15 border-amber-400/50 text-amber-200'
                    : 'bg-[#040812] border-slate-700/80 text-slate-300 hover:border-slate-500'
                }`}
              >
                <Lightbulb className="w-3.5 h-3.5" />
                {anyRoomLightOn ? 'Lights On' : 'Lights Off'}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
