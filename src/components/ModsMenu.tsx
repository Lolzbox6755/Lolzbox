import { useState } from 'react';
import { ArrowLeft, Flame, Radio, RotateCcw, Shield, Skull, Sparkles, Zap } from 'lucide-react';
import { MOD_LIST, type ModDefinition } from '../game/modsData';
import type { ModsState } from '../game/types';

interface Props {
  mods: ModsState;
  onToggleMod: (key: keyof ModsState) => void;
  onEnableChaos: () => void;
  onResetMods: () => void;
  onBack: () => void;
}

const CATEGORIES: ('All' | ModDefinition['category'])[] = [
  'All',
  'Broadcast',
  'Weapons',
  'Physics',
  'Gore',
  'Visuals',
  'AI',
];

function getCategoryIcon(cat: ModDefinition['category']) {
  switch (cat) {
    case 'Broadcast':
      return Radio;
    case 'Weapons':
      return Flame;
    case 'Physics':
      return Zap;
    case 'Gore':
      return Skull;
    case 'Visuals':
      return Sparkles;
    case 'AI':
      return Shield;
  }
}

export function ModsMenu({ mods, onToggleMod, onEnableChaos, onResetMods, onBack }: Props) {
  const [filter, setFilter] = useState<'All' | ModDefinition['category']>('All');
  const activeCount = Object.values(mods).filter(Boolean).length;
  const visible = filter === 'All' ? MOD_LIST : MOD_LIST.filter((m) => m.category === filter);

  return (
    <div className="fixed inset-0 z-20 flex flex-col bg-[#0c0e11] text-[#eceff2] animate-panel-in">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-white/10 bg-[#0e1115] shrink-0">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="p-1.5 -ml-1.5 rounded-[2px] text-[#8d95a0] hover:text-white hover:bg-white/6 transition-colors"
            aria-label="Back"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white leading-none uppercase tracking-tight">
              Mods
            </h2>
            <p className="text-[11px] font-mono-num uppercase tracking-wider text-[#8d95a0] mt-0.5">
              {activeCount} / {MOD_LIST.length} Active · Live Stream, Physics &amp; Ballistics
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={onResetMods}
            className="flex items-center gap-1.5 px-3 py-2 rounded-[2px] bg-[#14171c] hover:bg-[#1c2129] border border-white/12 text-[11px] font-semibold uppercase tracking-wider text-[#b8c0ca] transition-colors whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Default
          </button>
          <button
            onClick={onEnableChaos}
            className="flex items-center gap-1.5 px-4 py-2 rounded-[2px] bg-[#c9302c] hover:bg-[#dc3c38] text-[11px] font-bold text-white uppercase tracking-wider transition-colors whitespace-nowrap"
          >
            <Flame className="w-3.5 h-3.5" />
            Chaos Preset
          </button>
        </div>
      </div>

      {/* Category tabs */}
      <div className="flex items-center gap-1 px-5 py-2.5 border-b border-white/8 overflow-x-auto scroll-sleek bg-[#0f1216] shrink-0">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            onClick={() => setFilter(cat)}
            className={`px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider rounded-[2px] transition-colors whitespace-nowrap shrink-0 border ${
              filter === cat
                ? 'bg-[#d96b27] border-[#d96b27] text-white'
                : 'bg-[#14171c] border-white/8 text-[#8d95a0] hover:text-white'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Mod Cards Grid */}
      <div className="flex-1 overflow-y-auto scroll-sleek px-5 py-5">
        <div className="max-w-[1280px] mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {visible.map((mod) => {
            const enabled = mods[mod.key];
            const Icon = getCategoryIcon(mod.category);

            return (
              <button
                key={mod.key}
                type="button"
                onClick={() => onToggleMod(mod.key)}
                className={`group text-left p-4 rounded-[2px] border transition-colors flex flex-col justify-between gap-3 ${
                  enabled
                    ? 'bg-[#161b23] border-[#d96b27]'
                    : 'bg-[#12151a] border-white/10 hover:border-white/25'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-[2px] bg-[#1a1f28] border border-white/10 flex items-center justify-center shrink-0 text-[#d4dae2]">
                        <Icon className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="text-[10px] font-mono-num uppercase tracking-wider text-[#8d95a0]">
                          {mod.category}
                        </div>
                        <h3 className="font-display text-xl font-bold text-white leading-tight uppercase">
                          {mod.name}
                        </h3>
                      </div>
                    </div>

                    <span
                      className={`text-[10px] font-mono-num font-bold uppercase px-2 py-0.5 rounded-[2px] border shrink-0 ${
                        enabled
                          ? 'bg-[#d96b27]/20 border-[#d96b27] text-[#f29559]'
                          : 'bg-[#0c0e11] border-white/12 text-[#8d95a0]'
                      }`}
                    >
                      {enabled ? 'ON' : 'OFF'}
                    </span>
                  </div>

                  <p className="text-xs text-[#9ca4b0] mt-2.5 leading-relaxed">
                    {mod.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
