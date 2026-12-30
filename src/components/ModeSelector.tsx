import { ArrowLeft, Boxes, Crosshair, ListChecks, Shield } from 'lucide-react';
import { SANDBOX_MAPS, STANDARD_MAPS } from '../game/mapsData';
import { SCENARIOS } from '../game/scenariosData';
import type { GameMode } from '../game/types';

interface Props {
  selectedMode: GameMode;
  onSelectMode: (mode: GameMode) => void;
  onOpenScenarios: () => void;
  onBack: () => void;
}

export function ModeSelector({ selectedMode, onSelectMode, onOpenScenarios, onBack }: Props) {
  return (
    <div className="fixed inset-0 z-20 flex flex-col bg-[#0c0e11] text-[#eceff2] animate-panel-in">
      <div className="flex items-center justify-between gap-4 px-5 py-3.5 border-b border-white/10 bg-[#0e1115] shrink-0">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="p-1.5 -ml-1.5 text-[#8d95a0] hover:text-white hover:bg-white/6 rounded-[2px] transition-colors"
            aria-label="Back"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold leading-none tracking-tight uppercase">
              Select Mode
            </h2>
            <p className="text-[11px] font-mono-num uppercase tracking-wider text-[#8d95a0] mt-0.5">
              17 Maps · 6 SWAT Scenarios · 20 Weapons
            </p>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto scroll-sleek px-5 py-5 flex items-start lg:items-center justify-center">
        <div className="w-full max-w-[1220px] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* STANDARD */}
          <button
            onClick={() => onSelectMode('standard')}
            className={`group flex flex-col text-left rounded-[2px] overflow-hidden border transition-colors bg-[#12151a] ${
              selectedMode === 'standard' ? 'border-[#d96b27]' : 'border-white/10 hover:border-white/30'
            }`}
          >
            <div className="relative h-40 overflow-hidden bg-[#181d24]">
              <img
                src={STANDARD_MAPS[8]?.previewImage ?? STANDARD_MAPS[0].previewImage}
                alt="Standard"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#12151a] via-[#12151a]/25 to-transparent" />
              <div className="absolute bottom-2.5 left-3.5 right-3.5 flex items-center gap-2 text-[10px] font-mono-num uppercase tracking-widest text-[#e5e9ee]">
                <Crosshair className="w-3.5 h-3.5 text-[#d96b27]" />
                {STANDARD_MAPS.length} Arenas
              </div>
            </div>
            <div className="flex-1 flex flex-col justify-between p-4 gap-4">
              <div>
                <h3 className="font-display text-2xl font-bold uppercase text-white leading-none">
                  Standard
                </h3>
                <p className="text-xs text-[#9ca4b0] mt-2 leading-relaxed">
                  Free-play ragdoll combat across all 14 detailed maps with reactive AI and the 20-gun tactical bag.
                </p>
              </div>
              <div className="pt-3 border-t border-white/8 text-[11px] font-mono-num font-bold uppercase tracking-wider text-[#d96b27]">
                Enter Loadout →
              </div>
            </div>
          </button>

          {/* SWAT RAID */}
          <button
            onClick={() => onSelectMode('swat')}
            className={`group flex flex-col text-left rounded-[2px] overflow-hidden border transition-colors bg-[#12151a] ${
              selectedMode === 'swat' ? 'border-[#3b82f6]' : 'border-white/10 hover:border-[#3b82f6]/60'
            }`}
          >
            <div className="relative h-40 overflow-hidden bg-[#181d24]">
              <img
                src="./src/assets/images/map_bank_heist_1798611440374.jpg"
                alt="SWAT Raid"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#12151a] via-[#12151a]/25 to-transparent" />
              <div className="absolute bottom-2.5 left-3.5 right-3.5 flex items-center gap-2 text-[10px] font-mono-num uppercase tracking-widest text-[#60a5fa]">
                <Shield className="w-3.5 h-3.5" />
                SWAT Mode
              </div>
            </div>
            <div className="flex-1 flex flex-col justify-between p-4 gap-4">
              <div>
                <h3 className="font-display text-2xl font-bold uppercase text-white leading-none">
                  SWAT Raid
                </h3>
                <p className="text-xs text-[#9ca4b0] mt-2 leading-relaxed">
                  Deploy as SWAT against armed criminals &amp; hostages. Stun with flashbangs [G] and arrest suspects [E].
                </p>
              </div>
              <div className="pt-3 border-t border-white/8 text-[11px] font-mono-num font-bold uppercase tracking-wider text-[#60a5fa]">
                Choose Map →
              </div>
            </div>
          </button>

          {/* SCENARIOS */}
          <button
            onClick={onOpenScenarios}
            className={`group flex flex-col text-left rounded-[2px] overflow-hidden border transition-colors bg-[#12151a] ${
              selectedMode === 'scenarios' ? 'border-[#3b82f6]' : 'border-white/10 hover:border-[#3b82f6]/60'
            }`}
          >
            <div className="relative h-40 overflow-hidden bg-[#181d24]">
              <img
                src="./src/assets/images/map_motel_raid_1798611442306.jpg"
                alt="Scenarios"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#12151a] via-[#12151a]/25 to-transparent" />
              <div className="absolute bottom-2.5 left-3.5 right-3.5 flex items-center gap-2 text-[10px] font-mono-num uppercase tracking-widest text-[#60a5fa]">
                <ListChecks className="w-3.5 h-3.5" />
                {SCENARIOS.length} Operations
              </div>
            </div>
            <div className="flex-1 flex flex-col justify-between p-4 gap-4">
              <div>
                <h3 className="font-display text-2xl font-bold uppercase text-white leading-none">
                  Scenarios
                </h3>
                <p className="text-xs text-[#9ca4b0] mt-2 leading-relaxed">
                  Authored tactical briefs including Vault Lockdown, Night Warrant, Black Tide, and Cold Ward.
                </p>
              </div>
              <div className="pt-3 border-t border-white/8 text-[11px] font-mono-num font-bold uppercase tracking-wider text-[#60a5fa]">
                Open Briefings →
              </div>
            </div>
          </button>

          {/* SANDBOX */}
          <button
            onClick={() => onSelectMode('sandbox')}
            className={`group flex flex-col text-left rounded-[2px] overflow-hidden border transition-colors bg-[#12151a] ${
              selectedMode === 'sandbox' ? 'border-[#10b981]' : 'border-white/10 hover:border-white/30'
            }`}
          >
            <div className="relative h-40 overflow-hidden bg-[#181d24]">
              <img
                src={SANDBOX_MAPS[1].previewImage}
                alt="Sandbox"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#12151a] via-[#12151a]/25 to-transparent" />
              <div className="absolute bottom-2.5 left-3.5 right-3.5 flex items-center gap-2 text-[10px] font-mono-num uppercase tracking-widest text-[#34d399]">
                <Boxes className="w-3.5 h-3.5" />
                3 Maps Only
              </div>
            </div>
            <div className="flex-1 flex flex-col justify-between p-4 gap-4">
              <div>
                <h3 className="font-display text-2xl font-bold uppercase text-white leading-none">
                  Sandbox
                </h3>
                <p className="text-xs text-[#9ca4b0] mt-2 leading-relaxed">
                  Open physics testing on Baseplate, Grassy Field, and Test Zone with live AI controls.
                </p>
              </div>
              <div className="pt-3 border-t border-white/8 text-[11px] font-mono-num font-bold uppercase tracking-wider text-[#34d399]">
                Open Sandbox →
              </div>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
}
