import { useState } from 'react';
import { ArrowLeft, ArrowRight, Check, SlidersHorizontal } from 'lucide-react';
import { computeWeaponStats, WEAPON_MAP, WEAPONS } from '../game/weaponsData';
import type { WeaponAttachments, WeaponCategory, WeaponId } from '../game/types';

interface Props {
  loadout: WeaponId[];
  attachmentsMap: Record<WeaponId, WeaponAttachments>;
  onToggleWeapon: (id: WeaponId) => void;
  onCustomize: (id: WeaponId) => void;
  onContinueToMaps: () => void;
  onBack: () => void;
}

const CATEGORIES: { id: 'all' | WeaponCategory; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'rifle', label: 'Rifles' },
  { id: 'smg', label: 'SMGs' },
  { id: 'shotgun', label: 'Shotguns' },
  { id: 'sniper', label: 'Snipers' },
  { id: 'lmg', label: 'LMGs' },
  { id: 'pistol', label: 'Pistols' },
  { id: 'heavy', label: 'Heavy' },
];

export function LoadoutSelector({
  loadout,
  attachmentsMap,
  onToggleWeapon,
  onCustomize,
  onContinueToMaps,
  onBack,
}: Props) {
  const [filter, setFilter] = useState<'all' | WeaponCategory>('all');
  const visible = filter === 'all' ? WEAPONS : WEAPONS.filter((w) => w.category === filter);

  return (
    <div className="fixed inset-0 z-20 flex flex-col bg-[#0b0d10]/94 animate-panel-in">
      {/* Header */}
      <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-white/10">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="p-2 -ml-2 rounded-md text-[#9ca3af] hover:text-white hover:bg-white/6 transition-colors"
            aria-label="Back"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white leading-none">
              Pack Your Bag
            </h2>
            <p className="text-xs text-[#8b949e] mt-1">
              Select up to 5 guns to deploy inside your tactical bag ({loadout.length}/5 selected)
            </p>
          </div>
        </div>
        <button
          onClick={onContinueToMaps}
          disabled={loadout.length === 0}
          className="flex items-center gap-2 px-5 py-2.5 rounded-md bg-[#e85d04] hover:bg-[#f97316] disabled:opacity-40 text-white text-sm font-semibold transition-colors whitespace-nowrap"
        >
          Pick Map
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      {/* Category Filter */}
      <div className="flex items-center gap-1.5 px-6 py-3 border-b border-white/8 overflow-x-auto scroll-sleek">
        {CATEGORIES.map((c) => (
          <button
            key={c.id}
            onClick={() => setFilter(c.id)}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded transition-colors whitespace-nowrap shrink-0 ${
              filter === c.id
                ? 'bg-white text-[#0b0d10]'
                : 'bg-[#161a22] text-[#9ca3af] hover:text-white border border-white/8'
            }`}
          >
            {c.label}
          </button>
        ))}
      </div>

      {/* Weapons grid */}
      <div className="flex-1 overflow-y-auto scroll-sleek px-6 py-6">
        <div className="max-w-[1280px] mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {visible.map((w) => {
            const slotIndex = loadout.indexOf(w.id);
            const selected = slotIndex !== -1;
            const comp = computeWeaponStats(w, attachmentsMap[w.id]);
            const fullBag = !selected && loadout.length >= 5;

            return (
              <div
                key={w.id}
                onClick={() => {
                  if (!fullBag) onToggleWeapon(w.id);
                }}
                className={`group flex flex-col justify-between p-5 rounded-lg border transition-colors cursor-pointer ${
                  selected
                    ? 'bg-[#191d25] border-[#e85d04]'
                    : fullBag
                      ? 'bg-[#12151b] border-white/6 opacity-50 cursor-not-allowed'
                      : 'bg-[#12151b] border-white/10 hover:border-white/25'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-xs text-[#8b949e] font-mono-num">
                        {w.caliber} · {w.category.toUpperCase()}
                      </div>
                      <h3 className="font-display text-2xl font-bold text-white mt-0.5 leading-none">
                        {w.name}
                      </h3>
                    </div>
                    <div
                      className={`w-7 h-7 rounded flex items-center justify-center border text-xs font-mono-num font-bold shrink-0 ${
                        selected
                          ? 'bg-[#e85d04] border-[#e85d04] text-white'
                          : 'border-white/15 text-[#8b949e]'
                      }`}
                    >
                      {selected ? <Check className="w-4 h-4" /> : '+'}
                    </div>
                  </div>
                  <p className="text-xs text-[#9ca3af] mt-3 leading-relaxed">
                    {w.description}
                  </p>
                </div>

                <div className="mt-5 pt-3 border-t border-white/8 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-3 text-xs font-mono-num text-[#cbd5e1]">
                    <span>DMG {Math.round(comp.effectiveDamage * w.pellets)}</span>
                    <span className="text-[#4b5563]">/</span>
                    <span>MAG {comp.effectiveMag}</span>
                    {comp.isSuppressed && (
                      <>
                        <span className="text-[#4b5563]">/</span>
                        <span className="text-[#e85d04]">SUPP</span>
                      </>
                    )}
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onCustomize(w.id);
                    }}
                    className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#cbd5e1] bg-[#202632] hover:bg-[#2a3242] rounded transition-colors whitespace-nowrap"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                    Customize
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Packed bag bar */}
      <div className="px-6 py-3.5 border-t border-white/10 bg-[#0f1218]">
        <div className="max-w-[1280px] mx-auto flex items-center gap-2 overflow-x-auto scroll-sleek">
          <span className="text-xs text-[#8b949e] mr-2 whitespace-nowrap">Bag Slots:</span>
          {[0, 1, 2, 3, 4].map((idx) => {
            const id = loadout[idx];
            const w = id ? WEAPON_MAP[id] : null;
            return (
              <div
                key={idx}
                className={`px-3 py-1.5 rounded text-xs font-medium border whitespace-nowrap shrink-0 ${
                  w ? 'bg-[#191d25] border-[#e85d04]/60 text-white' : 'bg-[#12151b] border-dashed border-white/12 text-[#5b6472]'
                }`}
              >
                <span className="font-mono-num text-[#8b949e] mr-1.5">{idx + 1}.</span>
                {w ? w.name : 'Empty'}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
