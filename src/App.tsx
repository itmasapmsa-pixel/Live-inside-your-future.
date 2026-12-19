import React, { useState } from 'react';
import {
  Compass,
  Cpu,
  Droplets,
  Home,
  LayoutDashboard,
  Menu,
  Play,
  Settings,
  Shield,
  Sliders,
  Sparkles,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { ROLE_LABELS, SmartHomeProvider, useSmartHome } from './store/smartHomeStore';
import { HomeLanding } from './components/HomeLanding';
import { VillaViewport } from './components/VillaViewport';
import { DashboardView } from './components/views/DashboardView';
import { RoomsView } from './components/views/RoomsView';
import { EnergyView } from './components/views/EnergyView';
import { SecurityView } from './components/views/SecurityView';
import { AutomationView } from './components/views/AutomationView';
import { WaterView } from './components/views/WaterView';
import { DevicesView } from './components/views/DevicesView';
import { FamilyView } from './components/views/FamilyView';
import { SettingsView } from './components/views/SettingsView';
import type { NavSection } from './types/smartHome';

const NAV_ITEMS: { id: NavSection; label: string; icon: React.FC<{ className?: string }> }[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'enter-villa', label: 'Enter My Villa', icon: Play },
  { id: 'explore-3d', label: '3D Explore', icon: Compass },
  { id: 'dashboard', label: 'Smart Dashboard', icon: LayoutDashboard },
  { id: 'rooms', label: 'Rooms', icon: Sliders },
  { id: 'energy', label: 'Energy Centre', icon: Zap },
  { id: 'security', label: 'Security', icon: Shield },
  { id: 'automation', label: 'Automation', icon: Sparkles },
  { id: 'water', label: 'Water Management', icon: Droplets },
  { id: 'devices', label: 'Devices', icon: Cpu },
  { id: 'family', label: 'Family', icon: Users },
  { id: 'settings', label: 'Settings', icon: Settings },
];

const LuxoraShell: React.FC = () => {
  const { totalPowerKw, onlineCount, energy, operatingMode, activeMember, toast } = useSmartHome();
  const [section, setSection] = useState<NavSection>('home');
  const [mobileOpen, setMobileOpen] = useState(false);

  const navigate = (next: NavSection) => {
    setSection(next);
    setMobileOpen(false);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const toastEl = toast ? (
    <div
      className={`fixed bottom-5 right-5 z-50 max-w-sm px-4 py-3 rounded-xl border text-xs font-medium shadow-2xl ${
        toast.tone === 'warning'
          ? 'bg-[#1a1408] border-amber-400/50 text-amber-200'
          : toast.tone === 'success'
            ? 'bg-[#081a18] border-emerald-400/50 text-emerald-200'
            : 'bg-[#0a1324] border-cyan-400/40 text-slate-100'
      }`}
    >
      {toast.text}
    </div>
  ) : null;

  if (section === 'home') {
    return (
      <>
        <HomeLanding
          onNavigate={navigate}
          totalPowerKw={totalPowerKw}
          onlineCount={onlineCount}
          solarKw={energy.solarGenerationKw}
        />
        {toastEl}
      </>
    );
  }

  if (section === 'enter-villa') {
    return (
      <>
        <VillaViewport key="fp" initialMode="first_person" onNavigate={navigate} />
        {toastEl}
      </>
    );
  }

  if (section === 'explore-3d') {
    return (
      <>
        <VillaViewport key="orbit" initialMode="orbit" onNavigate={navigate} />
        {toastEl}
      </>
    );
  }

  return (
    <div className="min-h-screen bg-[#060b16] text-slate-100 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 border-r border-slate-800/80 bg-[#080f1e] sticky top-0 h-screen">
        <div className="px-6 py-5 border-b border-slate-800/70">
          <button
            onClick={() => navigate('home')}
            className="font-display text-lg font-semibold tracking-wider text-white cursor-pointer"
          >
            LUXORA
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = section === id;
            return (
              <button
                key={id}
                onClick={() => navigate(id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-cyan-500/15 text-cyan-300 font-medium'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/40'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800/70 text-xs text-slate-400">
          <div className="text-slate-200 font-medium">{activeMember.name}</div>
          <div className="mt-0.5">{ROLE_LABELS[activeMember.role]} · {operatingMode} Mode</div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div className="fixed inset-0 bg-black/70" onClick={() => setMobileOpen(false)} />
          <aside className="relative z-50 w-72 max-w-[82vw] bg-[#080f1e] border-r border-slate-800 flex flex-col h-full">
            <div className="px-5 py-4 flex items-center justify-between border-b border-slate-800">
              <span className="font-display text-lg font-semibold tracking-wider text-white">LUXORA</span>
              <button
                onClick={() => setMobileOpen(false)}
                className="p-1.5 text-slate-400 hover:text-white"
                aria-label="Close menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
              {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
                const active = section === id;
                return (
                  <button
                    key={id}
                    onClick={() => navigate(id)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm ${
                      active ? 'bg-cyan-500/15 text-cyan-300 font-medium' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-20 flex items-center justify-between gap-4 px-5 lg:px-10 py-3.5 bg-[#060b16]/95 border-b border-slate-800/80">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-slate-800 text-slate-300"
              aria-label="Open navigation"
            >
              <Menu className="w-4 h-4" />
            </button>
            <span className="text-xs text-slate-400 whitespace-nowrap truncate">
              {operatingMode} Mode · {totalPowerKw.toFixed(2)} kW active · {onlineCount} online
            </span>
          </div>

          <button
            onClick={() => navigate('enter-villa')}
            className="px-3.5 py-1.5 text-xs font-semibold bg-cyan-400 text-slate-950 rounded-lg hover:bg-cyan-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Enter Villa
          </button>
        </header>

        <main className="flex-1 px-5 lg:px-10 py-8 max-w-7xl w-full mx-auto">
          {section === 'dashboard' && <DashboardView onNavigate={navigate} />}
          {section === 'rooms' && <RoomsView />}
          {section === 'energy' && <EnergyView />}
          {section === 'security' && <SecurityView />}
          {section === 'automation' && <AutomationView />}
          {section === 'water' && <WaterView />}
          {section === 'devices' && <DevicesView />}
          {section === 'family' && <FamilyView />}
          {section === 'settings' && <SettingsView />}
        </main>
      </div>

      {toastEl}
    </div>
  );
};

export default function App() {
  return (
    <SmartHomeProvider>
      <LuxoraShell />
    </SmartHomeProvider>
  );
}
