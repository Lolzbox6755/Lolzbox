import { ArrowLeft, Boxes, Crosshair } from 'lucide-react';
import { SANDBOX_MAPS, STANDARD_MAPS } from '../game/mapsData';
import type { GameMode } from '../game/types';

interface Props {
  selectedMode: GameMode;
  onSelectMode: (mode: GameMode) => void;
  onBack: () => void;
}

export function ModeSelector({ selectedMode, onSelectMode, onBack }: Props) {
  return (
    <div className="fixed inset-0 z-20 flex flex-col bg-[#090b0f]/95 animate-panel-in">
      {/* Header */}
      <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-white/10">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="p-2 -ml-2 rounded-sm text-[#9ca3af] hover:text-white hover:bg-white/8 transition-colors"
            aria-label="Back"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white leading-none tracking-tight uppercase">
              Choose Mode
            </h2>
            <p className="text-xs text-[#8b949e] mt-1">
              Play tactical arenas or open Sandbox with Baseplate, Grassy Field &amp; Test Zone
            </p>
          </div>
        </div>
      </div>

      {/* Mode Cards */}
      <div className="flex-1 overflow-y-auto scroll-sleek px-6 py-6 flex items-center justify-center">
        <div className="w-full max-w-[1040px] grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* STANDARD */}
          <button
            onClick={() => onSelectMode('standard')}
            className={`group relative flex flex-col text-left rounded-sm overflow-hidden border transition-all bg-[#10141b] ${
              selectedMode === 'standard'
                ? 'border-[#e85d04] shadow-[0_0_0_1px_rgba(232,93,4,0.45)]'
                : 'border-white/12 hover:border-[#e85d04]/70'
            }`}
          >
            <div className="relative h-48 sm:h-56 overflow-hidden bg-[#181e28]">
              <img
                src={STANDARD_MAPS[6].previewImage}
                alt="Standard Mode"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#10141b] via-[#10141b]/35 to-transparent" />
              <div className="absolute top-3 left-3 flex items-center gap-1.5 px-2.5 py-1 bg-[#090b0f]/88 border border-white/15 text-[11px] font-mono-num uppercase tracking-widest text-[#e85d04]">
                <Crosshair className="w-3.5 h-3.5" />
                {STANDARD_MAPS.length} Tactical Arenas
              </div>
              <div className="absolute bottom-3 left-5 right-5">
                <h3 className="font-display text-3xl sm:text-4xl font-bold text-white leading-none tracking-tight uppercase">
                  Standard
                </h3>
              </div>
            </div>
            <div className="flex-1 flex flex-col justify-between p-5 gap-4">
              <p className="text-sm text-[#b3bcc9] leading-relaxed">
                Full tactical arsenal across Firing Range, Grand Mall, FreshMart Grocery, Cargo Warehouse, Urban Rooftop, Subway Station, Construction Site, and Desert Compound.
              </p>
              <div className="flex items-center justify-between pt-3 border-t border-white/10">
                <span className="text-xs font-mono-num text-[#8b949e] uppercase tracking-wider">
                  Reactive AI · Realistic Ballistics
                </span>
                <span className="px-4 py-1.5 bg-[#e85d04] group-hover:bg-[#f97316] text-white text-xs font-bold uppercase tracking-wider transition-colors">
                  Play Standard
                </span>
              </div>
            </div>
          </button>

          {/* SANDBOX */}
          <button
            onClick={() => onSelectMode('sandbox')}
            className={`group relative flex flex-col text-left rounded-sm overflow-hidden border transition-all bg-[#10141b] ${
              selectedMode === 'sandbox'
                ? 'border-[#10b981] shadow-[0_0_0_1px_rgba(16,185,129,0.45)]'
                : 'border-white/12 hover:border-[#10b981]/75'
            }`}
          >
            <div className="relative h-48 sm:h-56 overflow-hidden bg-[#181e28]">
              <img
                src={SANDBOX_MAPS[1].previewImage}
                alt="Sandbox Mode"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#10141b] via-[#10141b]/35 to-transparent" />
              <div className="absolute top-3 left-3 flex items-center gap-1.5 px-2.5 py-1 bg-[#090b0f]/88 border border-white/15 text-[11px] font-mono-num uppercase tracking-widest text-[#34d399]">
                <Boxes className="w-3.5 h-3.5" />
                3 Sandbox Maps Only
              </div>
              <div className="absolute bottom-3 left-5 right-5">
                <h3 className="font-display text-3xl sm:text-4xl font-bold text-white leading-none tracking-tight uppercase">
                  Sandbox
                </h3>
              </div>
            </div>
            <div className="flex-1 flex flex-col justify-between p-5 gap-4">
              <p className="text-sm text-[#b3bcc9] leading-relaxed">
                Pure physics playground featuring live AI behavior controls (Calm, Panic, Fight, Static), instant role spawning, and only <span className="text-white font-semibold">Baseplate</span>, <span className="text-white font-semibold">Grassy Field</span>, and <span className="text-white font-semibold">Test Zone</span>.
              </p>
              <div className="flex items-center justify-between pt-3 border-t border-white/10">
                <span className="text-xs font-mono-num text-[#8b949e] uppercase tracking-wider">
                  Baseplate · Grassy · Test Zone
                </span>
                <span className="px-4 py-1.5 bg-[#059669] group-hover:bg-[#10b981] text-white text-xs font-bold uppercase tracking-wider transition-colors">
                  Open Sandbox
                </span>
              </div>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
}
