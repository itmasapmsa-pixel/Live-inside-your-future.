import React, { useState } from 'react';
import { Play } from 'lucide-react';
import { useSmartHome } from '../../store/smartHomeStore';

export const AutomationView: React.FC = () => {
  const { scenes, activeSceneId, activateScene, updateScene, environment, setEnvironment } = useSmartHome();
  const [editingId, setEditingId] = useState<string | null>(null);

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs text-slate-400 mb-1">Scenes · Schedules · Sunrise & Sunset Rules</p>
        <h1 className="font-display text-3xl font-semibold tracking-tight text-white">
          Automation Manager
        </h1>
      </div>

      {/* Environment Simulation Controls */}
      <div className="bg-[#0c1424] border border-slate-800/80 rounded-xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h2 className="font-display text-lg font-semibold text-white">Day & Night Automation Cycle</h2>
          <p className="text-xs text-slate-400 mt-1">
            Simulate sunrise, noon daylight, dusk, and night across the 3D villa and solar inverter.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-3">
            <span className="text-xs text-slate-400">Time</span>
            <input
              type="range"
              min={0}
              max={23.9}
              step={0.1}
              value={environment.timeOfDay}
              onChange={(e) => setEnvironment({ timeOfDay: Number(e.target.value) })}
              className="lux-slider w-32"
            />
            <span className="font-mono text-xs text-white tabular-nums w-12">
              {String(Math.floor(environment.timeOfDay)).padStart(2, '0')}:
              {String(Math.floor((environment.timeOfDay % 1) * 60)).padStart(2, '0')}
            </span>
          </div>
          <button
            onClick={() => setEnvironment({ autoCycle: !environment.autoCycle })}
            className={`px-3.5 py-2 text-xs font-medium rounded-lg border cursor-pointer ${
              environment.autoCycle
                ? 'bg-cyan-500/20 border-cyan-400/60 text-cyan-300'
                : 'bg-[#080f1e] border-slate-700 text-slate-300'
            }`}
          >
            {environment.autoCycle ? 'Pause Cycle' : 'Auto Cycle'}
          </button>
        </div>
      </div>

      {/* Scene Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {scenes.map((scene) => {
          const isActive = activeSceneId === scene.id;
          const isEditing = editingId === scene.id;
          return (
            <div
              key={scene.id}
              className={`bg-[#0c1424] border rounded-xl p-6 flex flex-col justify-between gap-4 ${
                isActive ? 'border-cyan-400/60' : 'border-slate-800/80'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h3 className="font-display text-lg font-semibold text-white">{scene.name}</h3>
                    <p className="mt-1 text-xs text-slate-400">{scene.actions.length} device actions</p>
                  </div>
                  <button
                    onClick={() => activateScene(scene.id)}
                    className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-cyan-400 text-slate-950 rounded-lg hover:bg-cyan-300 transition-colors cursor-pointer shrink-0"
                  >
                    <Play className="w-3.5 h-3.5" />
                    Run
                  </button>
                </div>
                <p className="mt-3 text-sm text-slate-300 leading-relaxed">{scene.description}</p>
              </div>

              {isEditing ? (
                <div className="pt-4 border-t border-slate-800 space-y-3">
                  <div>
                    <label className="text-[11px] text-slate-400 block mb-1">Schedule</label>
                    <input
                      type="text"
                      value={scene.schedule}
                      onChange={(e) => updateScene(scene.id, { schedule: e.target.value })}
                      className="w-full bg-[#080f1e] border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-400 block mb-1">Description</label>
                    <textarea
                      rows={2}
                      value={scene.description}
                      onChange={(e) => updateScene(scene.id, { description: e.target.value })}
                      className="w-full bg-[#080f1e] border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                    />
                  </div>
                  <button
                    onClick={() => setEditingId(null)}
                    className="px-3 py-1.5 text-xs font-medium text-cyan-300 border border-cyan-400/50 rounded-md cursor-pointer"
                  >
                    Done Editing
                  </button>
                </div>
              ) : (
                <div className="flex items-center justify-between pt-4 border-t border-slate-800/80 text-xs">
                  <span className="text-slate-400">{scene.schedule}</span>
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => updateScene(scene.id, { enabled: !scene.enabled })}
                      className={`cursor-pointer ${scene.enabled ? 'text-emerald-400' : 'text-slate-500'}`}
                    >
                      {scene.enabled ? 'Enabled' : 'Disabled'}
                    </button>
                    <button
                      onClick={() => setEditingId(scene.id)}
                      className="text-cyan-300 hover:text-cyan-200 cursor-pointer"
                    >
                      Edit
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
