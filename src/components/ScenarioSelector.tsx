import { useState } from 'react';
import { ArrowLeft, Play, ShieldAlert } from 'lucide-react';
import { SCENARIOS } from '../game/scenariosData';
import { WEAPON_MAP } from '../game/weaponsData';
import type { ScenarioId } from '../game/types';

interface Props {
  onDeployScenario: (id: ScenarioId) => void;
  onBack: () => void;
}

export function ScenarioSelector({ onDeployScenario, onBack }: Props) {
  const [selectedId, setSelectedId] = useState<ScenarioId>(SCENARIOS[0].id);
  const active = SCENARIOS.find((s) => s.id === selectedId) ?? SCENARIOS[0];

  return (
    <div className="fixed inset-0 z-20 flex flex-col bg-[#0c0e11] text-[#eceff2] animate-panel-in">
      <div className="flex items-center justify-between gap-4 px-5 py-3.5 border-b border-white/10 bg-[#0e1115] shrink-0">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="p-1.5 -ml-1.5 text-[#8d95a0] hover:text-[#eceff2] hover:bg-white/6 rounded-[2px] transition-colors"
            aria-label="Back"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight uppercase leading-none">
              Tactical Scenarios
            </h2>
            <p className="text-[11px] font-mono-num uppercase tracking-wider text-[#8d95a0] mt-0.5">
              6 SWAT Operations · Flashbang [G] · Shout Compliance [E]
            </p>
          </div>
        </div>

        <button
          onClick={() => onDeployScenario(active.id)}
          className="flex items-center gap-2 px-5 py-2.5 bg-[#2563eb] hover:bg-[#3b82f6] text-white text-xs font-bold uppercase tracking-wider rounded-[2px] transition-colors whitespace-nowrap shrink-0"
        >
          <Play className="w-3.5 h-3.5 fill-current" />
          Deploy {active.codeName}
        </button>
      </div>

      <div className="flex-1 overflow-hidden flex flex-col lg:flex-row">
        {/* Left Operations List */}
        <div className="lg:w-[380px] border-b lg:border-b-0 lg:border-r border-white/10 overflow-y-auto scroll-sleek shrink-0 bg-[#0f1216]">
          {SCENARIOS.map((sc) => {
            const isSelected = sc.id === active.id;
            return (
              <button
                key={sc.id}
                onClick={() => setSelectedId(sc.id)}
                className={`w-full text-left px-4 py-3.5 border-b border-white/8 flex items-center gap-3.5 transition-colors ${
                  isSelected
                    ? 'bg-[#171d26] text-[#eceff2]'
                    : 'bg-transparent text-[#b8c0ca] hover:bg-[#14181e]'
                }`}
              >
                <div className="w-20 h-12 rounded-[2px] overflow-hidden bg-[#1a1f27] shrink-0 border border-white/10">
                  <img
                    src={sc.previewImage}
                    alt={sc.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2 text-[10px] font-mono-num uppercase tracking-wider">
                    <span className={isSelected ? 'text-[#60a5fa]' : 'text-[#8d95a0]'}>
                      {sc.codeName} · {sc.difficulty}
                    </span>
                    <span className="text-[#8d95a0]">{sc.suspectCount}S / {sc.hostageCount}H</span>
                  </div>
                  <div className="font-display text-xl font-bold leading-tight uppercase truncate mt-0.5">
                    {sc.title}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Right Mission Briefing */}
        <div className="flex-1 overflow-y-auto scroll-sleek bg-[#0c0e11]">
          <div className="max-w-[880px] mx-auto p-5 sm:p-8 space-y-6">
            <div className="relative aspect-[21/9] w-full rounded-[2px] overflow-hidden border border-white/10 bg-[#14171c]">
              <img
                src={active.previewImage}
                alt={active.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0c0e11] via-[#0c0e11]/30 to-transparent" />
              <div className="absolute bottom-4 left-5 right-5 flex flex-wrap items-end justify-between gap-3">
                <div>
                  <div className="text-[11px] font-mono-num uppercase tracking-widest text-[#60a5fa]">
                    {active.codeName} · {active.difficulty}
                  </div>
                  <h3 className="font-display text-4xl sm:text-5xl font-bold uppercase leading-none text-white mt-0.5">
                    {active.title}
                  </h3>
                </div>
                <div className="text-right font-mono-num text-xs text-[#cfd5dd]">
                  {active.suspectCount} Armed Suspects · {active.hostageCount} Hostages · {active.flashbangs} Flashbangs
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 bg-[#12151a] border border-white/10 rounded-[2px] space-y-1.5">
                <div className="text-[10px] font-mono-num uppercase tracking-widest text-[#8d95a0]">
                  Situation Briefing
                </div>
                <p className="text-sm text-[#d4dae2] leading-relaxed">{active.briefing}</p>
              </div>
              <div className="p-4 bg-[#12151a] border border-white/10 rounded-[2px] space-y-3">
                <div>
                  <div className="text-[10px] font-mono-num uppercase tracking-widest text-[#8d95a0]">
                    Objective
                  </div>
                  <p className="text-sm text-white font-medium mt-0.5">{active.objective}</p>
                </div>
                <div className="pt-2.5 border-t border-white/8">
                  <div className="flex items-center gap-1.5 text-[10px] font-mono-num uppercase tracking-widest text-[#60a5fa]">
                    <ShieldAlert className="w-3.5 h-3.5" />
                    Rules of Engagement
                  </div>
                  <p className="text-xs text-[#b8c0ca] mt-1 leading-relaxed">{active.roe}</p>
                </div>
              </div>
            </div>

            <div className="p-4 bg-[#12151a] border border-white/10 rounded-[2px] flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="text-[10px] font-mono-num uppercase tracking-widest text-[#8d95a0]">
                  Recommended Kit · Par {Math.floor(active.parSeconds / 60)}:{String(active.parSeconds % 60).padStart(2, '0')}
                </div>
                <div className="text-xs font-mono-num text-[#eceff2] mt-1.5">
                  {active.recommendedLoadout.map((w) => WEAPON_MAP[w]?.name ?? w).join('  ·  ')}
                </div>
              </div>
              <button
                onClick={() => onDeployScenario(active.id)}
                className="flex items-center gap-2 px-6 py-3 bg-[#2563eb] hover:bg-[#3b82f6] text-white text-xs font-bold uppercase tracking-wider rounded-[2px] transition-colors whitespace-nowrap"
              >
                <Play className="w-4 h-4 fill-current" />
                Deploy Operation
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
