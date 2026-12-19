import React from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Compass, Layers, Shield, Zap } from 'lucide-react';
import type { NavSection } from '../types/smartHome';
import { TOTAL_VILLA_SQFT, VILLA_ROOMS } from '../villa/villaLayout';

const HERO_IMG = '/src/assets/images/luxora_villa_hero_1797655425149.jpg';
const LIVING_IMG = '/src/assets/images/luxora_living_interior_1797655424967.jpg';
const ROOF_IMG = '/src/assets/images/luxora_rooftop_terrace_1797655427366.jpg';
const MASTER_IMG = '/src/assets/images/luxora_master_suite_1797655426719.jpg';

interface HomeLandingProps {
  onNavigate: (section: NavSection) => void;
  totalPowerKw: number;
  onlineCount: number;
  solarKw: number;
}

export const HomeLanding: React.FC<HomeLandingProps> = ({
  onNavigate,
  totalPowerKw,
  onlineCount,
  solarKw,
}) => {
  return (
    <div className="min-h-screen bg-[#060b16] text-slate-100">
      {/* Clean 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 flex items-center justify-between gap-8 px-6 lg:px-12 py-4 bg-[#060b16]/90 border-b border-slate-800/70">
        <button
          onClick={() => onNavigate('home')}
          className="font-display text-lg font-semibold tracking-wider text-slate-100 whitespace-nowrap shrink-0 cursor-pointer"
        >
          LUXORA
        </button>

        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-300">
          <button onClick={() => onNavigate('explore-3d')} className="hover:text-cyan-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer">
            3D Explore
          </button>
          <button onClick={() => onNavigate('dashboard')} className="hover:text-cyan-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer">
            Dashboard
          </button>
          <button onClick={() => onNavigate('energy')} className="hover:text-cyan-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer">
            Energy
          </button>
          <button onClick={() => onNavigate('security')} className="hover:text-cyan-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer">
            Security
          </button>
          <button onClick={() => onNavigate('automation')} className="hover:text-cyan-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer">
            Automation
          </button>
        </nav>

        <button
          onClick={() => onNavigate('enter-villa')}
          className="px-4 py-2 text-xs font-semibold text-slate-950 bg-cyan-400 rounded-lg hover:bg-cyan-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Enter Villa
        </button>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden">
        <div className="relative h-[78vh] min-h-[540px] max-h-[820px] w-full">
          <img
            src={HERO_IMG}
            alt="Three-storey LUXORA modern luxury villa illuminated at twilight with infinity swimming pool"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#060b16] via-[#060b16]/45 to-[#060b16]/25" />

          <div className="absolute inset-0 flex flex-col justify-end px-6 lg:px-14 pb-16 max-w-6xl">
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55 }}
            >
              <p className="text-xs font-medium tracking-widest text-cyan-300 mb-3">
                Smart Living OS · Three-Storey Residence
              </p>
              <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-semibold tracking-tight text-white max-w-3xl [text-wrap:balance]">
                Live inside your future.
              </h1>
              <p className="mt-4 max-w-xl text-base text-slate-200 leading-relaxed">
                Step inside a fully playable three-storey virtual villa synchronized in real time with lighting, climate, curtains, solar energy, water systems, and security automation.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  onClick={() => onNavigate('enter-villa')}
                  className="flex items-center gap-2 px-6 py-3 text-sm font-semibold text-slate-950 bg-cyan-400 rounded-lg hover:bg-cyan-300 transition-colors cursor-pointer"
                >
                  Enter My Villa
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  onClick={() => onNavigate('explore-3d')}
                  className="flex items-center gap-2 px-6 py-3 text-sm font-medium text-white bg-[#0c1526]/85 border border-slate-600/70 rounded-lg hover:border-cyan-400/70 transition-colors cursor-pointer"
                >
                  <Compass className="w-4 h-4 text-cyan-300" />
                  Orbit 3D Architecture
                </button>
                <button
                  onClick={() => onNavigate('dashboard')}
                  className="px-4 py-3 text-sm font-medium text-slate-200 hover:text-cyan-300 transition-colors cursor-pointer"
                >
                  Open Smart Dashboard
                </button>
              </div>
            </motion.div>
          </div>
        </div>

        {/* Full-Width Key Specs Strip */}
        <div className="border-y border-slate-800/80 bg-[#080f1e]">
          <div className="max-w-7xl mx-auto px-6 lg:px-14 py-6 grid grid-cols-2 lg:grid-cols-4 gap-6">
            <div>
              <div className="font-mono text-2xl font-semibold text-white tabular-nums">
                {TOTAL_VILLA_SQFT.toLocaleString()} sq ft
              </div>
              <div className="mt-1 text-xs text-slate-400">Three floors · {VILLA_ROOMS.length} interactive zones</div>
            </div>
            <div>
              <div className="font-mono text-2xl font-semibold text-cyan-300 tabular-nums">
                {onlineCount} devices
              </div>
              <div className="mt-1 text-xs text-slate-400">Unified virtual & hardware bridge</div>
            </div>
            <div>
              <div className="font-mono text-2xl font-semibold text-white tabular-nums">
                {totalPowerKw.toFixed(2)} kW
              </div>
              <div className="mt-1 text-xs text-slate-400">Live simulated electricity draw</div>
            </div>
            <div>
              <div className="font-mono text-2xl font-semibold text-[#e2c268] tabular-nums">
                {solarKw.toFixed(2)} kW
              </div>
              <div className="mt-1 text-xs text-slate-400">Rooftop solar array generation</div>
            </div>
          </div>
        </div>
      </section>

      {/* Architectural Highlights Grid */}
      <section className="max-w-7xl mx-auto px-6 lg:px-14 py-20">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
          <div>
            <p className="text-xs font-medium tracking-widest text-[#e2c268] mb-2">Three Connected Floors</p>
            <h2 className="font-display text-3xl font-semibold tracking-tight text-white">
              Designed to walk, live, and automate.
            </h2>
          </div>
          <button
            onClick={() => onNavigate('rooms')}
            className="text-sm font-medium text-cyan-300 hover:text-cyan-200 transition-colors cursor-pointer"
          >
            Inspect all {VILLA_ROOMS.length} rooms
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              img: LIVING_IMG,
              title: 'Ground Floor Living',
              meta: 'Living · Dining · Kitchen · Garage · Pool',
              desc: 'Walk through Calacatta marble interiors, interact with the TV, smart fridge, induction cooktop, garage door, and glowing infinity pool.',
              action: 'explore-3d' as NavSection,
            },
            {
              img: MASTER_IMG,
              title: 'First Floor Suites',
              meta: 'Master Suite · Balcony · Family Lounge',
              desc: 'Control motorized corner curtains, RGB headboard coves, ceiling fans, climate setpoints, and spa rainfall shower simulations.',
              action: 'rooms' as NavSection,
            },
            {
              img: ROOF_IMG,
              title: 'Second Floor & Rooftop',
              meta: 'Home Theatre · Study · Sky Terrace',
              desc: 'Host movie nights with automated dimming, inspect the billiards recreation area, and track rooftop solar output.',
              action: 'energy' as NavSection,
            },
          ].map((card) => (
            <button
              key={card.title}
              onClick={() => onNavigate(card.action)}
              className="group text-left bg-[#0c1424] border border-slate-800/80 rounded-xl overflow-hidden hover:border-cyan-500/40 transition-colors cursor-pointer"
            >
              <div className="aspect-[4/3] overflow-hidden bg-slate-900">
                <img
                  src={card.img}
                  alt={card.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
              </div>
              <div className="p-6">
                <p className="text-xs text-slate-400 mb-1.5">{card.meta}</p>
                <h3 className="font-display text-lg font-semibold text-white">{card.title}</h3>
                <p className="mt-2 text-sm text-slate-400 leading-relaxed">{card.desc}</p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Ecosystem Pillars */}
      <section className="border-t border-slate-800/80 bg-[#080f1e]/60">
        <div className="max-w-7xl mx-auto px-6 lg:px-14 py-16 grid grid-cols-1 md:grid-cols-3 gap-10">
          <div>
            <Layers className="w-5 h-5 text-cyan-300 mb-4" />
            <h3 className="font-display text-lg font-semibold text-white">Synchronized Twin</h3>
            <p className="mt-2 text-sm text-slate-400 leading-relaxed">
              Toggle any switch, fan speed, curtain level, or AC temperature in the dashboard and watch the 3D villa respond instantly.
            </p>
          </div>
          <div>
            <Zap className="w-5 h-5 text-[#e2c268] mb-4" />
            <h3 className="font-display text-lg font-semibold text-white">Energy & Water Intelligence</h3>
            <p className="mt-2 text-sm text-slate-400 leading-relaxed">
              Track live load, rooftop solar generation, overhead and underground tank levels, and schedule smart automation modes.
            </p>
          </div>
          <div>
            <Shield className="w-5 h-5 text-cyan-300 mb-4" />
            <h3 className="font-display text-lg font-semibold text-white">Clear Hardware Separation</h3>
            <p className="mt-2 text-sm text-slate-400 leading-relaxed">
              Explicit Demo, Virtual, and Live modes keep simulations distinct from real Home Assistant or MQTT hardware states.
            </p>
          </div>
        </div>
      </section>

      <footer className="border-t border-slate-800/80 px-6 lg:px-14 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
        <span>LUXORA – Smart Living OS</span>
        <span>Demo & Virtual modes active by default · Real hardware requires server-side credentials</span>
      </footer>
    </div>
  );
};
