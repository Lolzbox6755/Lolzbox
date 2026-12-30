import { useState } from 'react';
import { ArrowLeft, Crosshair, RotateCcw } from 'lucide-react';
import {
  computeWeaponStats,
  defaultAttachments,
  FINISH_OPTIONS,
  MAGAZINE_OPTIONS,
  MUZZLE_OPTIONS,
  OPTIC_OPTIONS,
  UNDERBARREL_OPTIONS,
  WEAPON_MAP,
  WEAPONS,
} from '../game/weaponsData';
import type { WeaponAttachments, WeaponId } from '../game/types';

interface Props {
  weaponId: WeaponId;
  attachmentsMap: Record<WeaponId, WeaponAttachments>;
  onSelectWeapon: (id: WeaponId) => void;
  onChangeAttachments: (weaponId: WeaponId, att: WeaponAttachments) => void;
  onTestOnRange: () => void;
  onBack: () => void;
}

type SlotTab = 'optic' | 'muzzle' | 'underbarrel' | 'magazine' | 'finish';

function StatBar({ label, value, base }: { label: string; value: number; base: number }) {
  const diff = value - base;
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-xs">
        <span className="text-[#9ca3af]">{label}</span>
        <span className="font-mono-num text-white flex items-center gap-1.5">
          {value}
          {diff !== 0 && (
            <span className={diff > 0 ? 'text-emerald-400' : 'text-red-400'}>
              {diff > 0 ? `+${diff}` : diff}
            </span>
          )}
        </span>
      </div>
      <div className="h-1.5 rounded-sm bg-[#1f242e] overflow-hidden relative">
        <div
          className="h-full bg-[#e85d04] transition-all duration-200"
          style={{ width: `${Math.min(100, Math.max(4, value))}%` }}
        />
      </div>
    </div>
  );
}

export function GunsmithMenu({
  weaponId,
  attachmentsMap,
  onSelectWeapon,
  onChangeAttachments,
  onTestOnRange,
  onBack,
}: Props) {
  const [slot, setSlot] = useState<SlotTab>('optic');
  const def = WEAPON_MAP[weaponId];
  const att = attachmentsMap[weaponId] ?? defaultAttachments();
  const computed = computeWeaponStats(def, att);

  const patch = (partial: Partial<WeaponAttachments>) => {
    onChangeAttachments(weaponId, { ...att, ...partial });
  };

  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between">
      {/* Top Bar */}
      <div className="pointer-events-auto flex items-center justify-between gap-4 px-6 py-4 bg-[#0f1218]/92 border-b border-white/10">
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={onBack}
            className="p-2 -ml-2 rounded-md text-[#9ca3af] hover:text-white hover:bg-white/6 transition-colors"
            aria-label="Back"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <h2 className="font-display text-2xl font-bold text-white leading-none truncate">
              Gunsmith · {def.name}
            </h2>
            <p className="text-xs text-[#8b949e] mt-1 font-mono-num">
              {def.caliber} · {computed.effectiveMag} rds · {def.fireRate} RPM
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => onChangeAttachments(weaponId, defaultAttachments())}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#cbd5e1] bg-[#191d25] hover:bg-[#232934] border border-white/10 rounded-md transition-colors whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Strip
          </button>
          <button
            onClick={onTestOnRange}
            className="flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#e85d04] hover:bg-[#f97316] rounded-md transition-colors whitespace-nowrap"
          >
            <Crosshair className="w-4 h-4" />
            Test on Firing Range
          </button>
        </div>
      </div>

      {/* Bottom Dock: Weapon Switcher + Attachments + Stats */}
      <div className="pointer-events-auto bg-[#0f1218]/95 border-t border-white/10 animate-panel-in">
        {/* Weapon selector strip */}
        <div className="flex items-center gap-2 px-6 py-2.5 border-b border-white/8 overflow-x-auto scroll-sleek">
          {WEAPONS.map((w) => (
            <button
              key={w.id}
              onClick={() => onSelectWeapon(w.id)}
              className={`px-3 py-1.5 text-xs font-semibold rounded transition-colors whitespace-nowrap shrink-0 ${
                w.id === weaponId
                  ? 'bg-white text-[#0b0d10]'
                  : 'text-[#9ca3af] hover:text-white bg-[#171b23] border border-white/6'
              }`}
            >
              {w.name}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-6 px-6 py-4 max-w-[1440px] mx-auto">
          <div className="space-y-3">
            {/* Slot tabs */}
            <div className="flex items-center gap-1.5 flex-wrap">
              {([
                { id: 'optic', label: 'Optic' },
                { id: 'muzzle', label: 'Muzzle' },
                { id: 'underbarrel', label: 'Underbarrel' },
                { id: 'magazine', label: 'Magazine' },
                { id: 'finish', label: 'Finish' },
              ] as { id: SlotTab; label: string }[]).map((t) => (
                <button
                  key={t.id}
                  onClick={() => setSlot(t.id)}
                  className={`px-3.5 py-1.5 text-xs font-semibold rounded transition-colors whitespace-nowrap ${
                    slot === t.id
                      ? 'bg-[#e85d04] text-white'
                      : 'bg-[#191d25] text-[#9ca3af] hover:text-white border border-white/8'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {/* Active slot choices */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {slot === 'optic' &&
                OPTIC_OPTIONS.filter((o) => o.id !== 'acog' || def.supportsScope).map((opt) => (
                  <button
                    key={opt.id}
                    onClick={() => patch({ optic: opt.id })}
                    className={`p-3 rounded-md border text-left transition-colors ${
                      att.optic === opt.id
                        ? 'bg-[#e85d04]/15 border-[#e85d04] text-white'
                        : 'bg-[#161a22] border-white/8 text-[#cbd5e1] hover:border-white/25'
                    }`}
                  >
                    <div className="text-sm font-semibold">{opt.label}</div>
                    <div className="text-xs text-[#8b949e] mt-0.5">{opt.desc}</div>
                  </button>
                ))}

              {slot === 'muzzle' &&
                MUZZLE_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    onClick={() => patch({ muzzle: opt.id })}
                    className={`p-3 rounded-md border text-left transition-colors ${
                      att.muzzle === opt.id
                        ? 'bg-[#e85d04]/15 border-[#e85d04] text-white'
                        : 'bg-[#161a22] border-white/8 text-[#cbd5e1] hover:border-white/25'
                    }`}
                  >
                    <div className="text-sm font-semibold">{opt.label}</div>
                    <div className="text-xs text-[#8b949e] mt-0.5">{opt.desc}</div>
                  </button>
                ))}

              {slot === 'underbarrel' &&
                (def.supportsUnderbarrel
                  ? UNDERBARREL_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        onClick={() => patch({ underbarrel: opt.id })}
                        className={`p-3 rounded-md border text-left transition-colors ${
                          att.underbarrel === opt.id
                            ? 'bg-[#e85d04]/15 border-[#e85d04] text-white'
                            : 'bg-[#161a22] border-white/8 text-[#cbd5e1] hover:border-white/25'
                        }`}
                      >
                        <div className="text-sm font-semibold">{opt.label}</div>
                        <div className="text-xs text-[#8b949e] mt-0.5">{opt.desc}</div>
                      </button>
                    ))
                  : <div className="col-span-full text-xs text-[#8b949e] py-3">This weapon platform does not mount underbarrel accessories.</div>)}

              {slot === 'magazine' &&
                MAGAZINE_OPTIONS.filter((m) => m.id !== 'drum' || def.supportsDrum).map((opt) => (
                  <button
                    key={opt.id}
                    onClick={() => patch({ magazine: opt.id })}
                    className={`p-3 rounded-md border text-left transition-colors ${
                      att.magazine === opt.id
                        ? 'bg-[#e85d04]/15 border-[#e85d04] text-white'
                        : 'bg-[#161a22] border-white/8 text-[#cbd5e1] hover:border-white/25'
                    }`}
                  >
                    <div className="text-sm font-semibold">{opt.label}</div>
                    <div className="text-xs text-[#8b949e] mt-0.5">{opt.desc}</div>
                  </button>
                ))}

              {slot === 'finish' && (
                <div className="col-span-full grid grid-cols-3 sm:grid-cols-7 gap-2">
                  {FINISH_OPTIONS.map((fin) => {
                    const active = att.finish === fin.id;
                    return (
                      <button
                        key={fin.id}
                        onClick={() => patch({ finish: fin.id })}
                        className={`p-2.5 rounded-md border text-left transition-colors ${
                          active
                            ? 'bg-[#e85d04]/15 border-[#e85d04]'
                            : 'bg-[#161a22] border-white/8 hover:border-white/25'
                        }`}
                      >
                        <div
                          className="h-5 rounded-sm mb-1.5 border border-white/15"
                          style={{ background: `linear-gradient(120deg, ${fin.primary} 55%, ${fin.secondary} 100%)` }}
                        />
                        <div className="text-xs font-medium text-white truncate">{fin.label}</div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Right Live Stats Comparison */}
          <div className="space-y-2.5 lg:border-l lg:border-white/8 lg:pl-6">
            <StatBar label="Damage" value={computed.stats.damage} base={computed.base.damage} />
            <StatBar label="Recoil Control" value={computed.stats.recoilControl} base={computed.base.recoilControl} />
            <StatBar label="ADS Speed" value={computed.stats.adsSpeed} base={computed.base.adsSpeed} />
            <StatBar label="Effective Range" value={computed.stats.effectiveRange} base={computed.base.effectiveRange} />
            <StatBar label="Capacity" value={computed.stats.capacity} base={computed.base.capacity} />
          </div>
        </div>
      </div>
    </div>
  );
}
