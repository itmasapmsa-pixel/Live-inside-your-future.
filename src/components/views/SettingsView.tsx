import React from 'react';
import { RotateCcw, Server, Volume2, VolumeX } from 'lucide-react';
import { useSmartHome } from '../../store/smartHomeStore';
import type { GraphicsQuality, OperatingMode } from '../../types/smartHome';

export const SettingsView: React.FC = () => {
  const {
    operatingMode,
    setOperatingMode,
    graphicsQuality,
    setGraphicsQuality,
    soundEnabled,
    setSoundEnabled,
    hardware,
    resetAllData,
  } = useSmartHome();

  return (
    <div className="space-y-8 max-w-4xl">
      <div>
        <p className="text-xs text-slate-400 mb-1">Operating Modes · Hardware Bridge · Graphics</p>
        <h1 className="font-display text-3xl font-semibold tracking-tight text-white">Settings</h1>
      </div>

      {/* Operating Mode Switch */}
      <div className="bg-[#0c1424] border border-slate-800/80 rounded-xl p-6 space-y-4">
        <h2 className="font-display text-lg font-semibold text-white">System Operating Mode</h2>
        <p className="text-xs text-slate-400 leading-relaxed">
          Clearly separates virtual simulations from real hardware execution. Commands in LIVE mode are never marked confirmed unless your real bridge responds.
        </p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {([
            ['DEMO', 'Simulated device states and telemetry for full exploration.'],
            ['VIRTUAL', 'Interactive control inside the 3D villa without real hardware calls.'],
            ['LIVE', 'Forwards commands via secure server-side Home Assistant / MQTT bridge.'],
          ] as [OperatingMode, string][]).map(([mode, desc]) => (
            <button
              key={mode}
              onClick={() => setOperatingMode(mode)}
              className={`text-left p-4 rounded-xl border transition-colors cursor-pointer ${
                operatingMode === mode
                  ? 'bg-cyan-500/15 border-cyan-400/60 text-white'
                  : 'bg-[#080f1e] border-slate-800 text-slate-300 hover:border-slate-600'
              }`}
            >
              <div className="font-mono text-sm font-semibold">{mode}</div>
              <div className="mt-1.5 text-xs text-slate-400 leading-relaxed">{desc}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Hardware Bridge Status */}
      <div className="bg-[#0c1424] border border-slate-800/80 rounded-xl p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Server className="w-4 h-4 text-cyan-300" />
          <h2 className="font-display text-lg font-semibold text-white">Hardware Integration Bridge</h2>
        </div>
        <p className="text-xs text-slate-400">
          Tokens and broker credentials remain strictly server-side in environment variables and are never exposed in browser code.
        </p>
        <div className="divide-y divide-slate-800/70 text-sm">
          <div className="py-3 flex items-center justify-between">
            <span className="text-slate-200">Home Assistant REST Proxy</span>
            <span className={hardware.homeAssistantConfigured ? 'text-emerald-400 text-xs' : 'text-slate-400 text-xs'}>
              {hardware.homeAssistantConfigured ? 'Configured on server' : 'Not configured (HOME_ASSISTANT_URL)'}
            </span>
          </div>
          <div className="py-3 flex items-center justify-between">
            <span className="text-slate-200">MQTT Broker Bridge</span>
            <span className={hardware.mqttConfigured ? 'text-emerald-400 text-xs' : 'text-slate-400 text-xs'}>
              {hardware.mqttConfigured ? 'Configured on server' : 'Not configured (MQTT_BROKER_URL)'}
            </span>
          </div>
          <div className="py-3 flex items-center justify-between">
            <span className="text-slate-200">Live Weather API</span>
            <span className={hardware.weatherApiConfigured ? 'text-emerald-400 text-xs' : 'text-slate-400 text-xs'}>
              {hardware.weatherApiConfigured ? 'Connected' : 'Simulated (WEATHER_API_KEY)'}
            </span>
          </div>
        </div>
      </div>

      {/* Graphics & Audio */}
      <div className="bg-[#0c1424] border border-slate-800/80 rounded-xl p-6 space-y-5">
        <h2 className="font-display text-lg font-semibold text-white">Graphics & Feedback</h2>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="text-sm text-white">3D Graphics Quality</div>
            <div className="text-xs text-slate-400">Balances fidelity and frame pacing across desktop and mobile.</div>
          </div>
          <div className="flex items-center gap-1 p-1 bg-[#080f1e] border border-slate-800 rounded-lg">
            {(['performance', 'balanced', 'high'] as GraphicsQuality[]).map((q) => (
              <button
                key={q}
                onClick={() => setGraphicsQuality(q)}
                className={`px-3 py-1.5 text-xs rounded-md capitalize cursor-pointer ${
                  graphicsQuality === q ? 'bg-cyan-500/20 text-cyan-300' : 'text-slate-400 hover:text-white'
                }`}
              >
                {q}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between pt-4 border-t border-slate-800/70">
          <div>
            <div className="text-sm text-white">Interaction Audio Cues</div>
            <div className="text-xs text-slate-400">Soft synthesized sounds for switches, doors, and scenes.</div>
          </div>
          <button
            onClick={() => setSoundEnabled(!soundEnabled)}
            className="flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-700 bg-[#080f1e] text-slate-200 cursor-pointer"
          >
            {soundEnabled ? <Volume2 className="w-3.5 h-3.5 text-cyan-300" /> : <VolumeX className="w-3.5 h-3.5 text-slate-400" />}
            {soundEnabled ? 'Enabled' : 'Muted'}
          </button>
        </div>

        <div className="flex items-center justify-between pt-4 border-t border-slate-800/70">
          <div>
            <div className="text-sm text-white">Reset Simulation State</div>
            <div className="text-xs text-slate-400">Clears saved local device changes and restores initial villa state.</div>
          </div>
          <button
            onClick={resetAllData}
            className="flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg border border-rose-500/40 bg-rose-500/10 text-rose-200 hover:bg-rose-500/20 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        </div>
      </div>
    </div>
  );
};
