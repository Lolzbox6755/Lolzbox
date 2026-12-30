import { useState } from 'react';
import { ArrowLeft, Camera, RotateCcw } from 'lucide-react';
import {
  BACKPACK_OPTIONS,
  BODY_BUILD_OPTIONS,
  BODYCAM_MOUNTS,
  CAMO_OPTIONS,
  DEFAULT_CHARACTER,
  FACE_OPTIONS,
  GLOVE_OPTIONS,
  HEADSET_OPTIONS,
  HELMET_OPTIONS,
  LENS_TINT_OPTIONS,
  OPERATOR_PRESETS,
  PATCH_OPTIONS,
  SKIN_SWATCHES,
  TACTICAL_SWATCHES,
  VEST_OPTIONS,
} from '../game/characterData';
import type { CharacterConfig } from '../game/types';

interface Props {
  character: CharacterConfig;
  onChange: (next: CharacterConfig) => void;
  onBack: () => void;
}

type Tab = 'gear' | 'details' | 'bodycam' | 'colors';

function ColorPickerRow({
  label,
  value,
  swatches,
  onPick,
}: {
  label: string;
  value: string;
  swatches: { name: string; hex: string }[];
  onPick: (hex: string) => void;
}) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium uppercase tracking-wider text-[#b8c0ca]">{label}</span>
        <label className="flex items-center gap-2 text-[11px] text-[#8d95a0] cursor-pointer">
          <span className="font-mono-num uppercase">{value}</span>
          <input
            type="color"
            value={value}
            onChange={(e) => onPick(e.target.value)}
            className="w-5 h-5 rounded-[2px] border border-white/15 bg-transparent cursor-pointer"
          />
        </label>
      </div>
      <div className="grid grid-cols-6 gap-1.5">
        {swatches.map((sw) => {
          const active = value.toLowerCase() === sw.hex.toLowerCase();
          return (
            <button
              key={sw.hex}
              title={sw.name}
              onClick={() => onPick(sw.hex)}
              className={`h-7 rounded-[2px] border transition-colors ${
                active ? 'border-[#d96b27] ring-1 ring-[#d96b27]' : 'border-white/12 hover:border-white/40'
              }`}
              style={{ backgroundColor: sw.hex }}
            />
          );
        })}
      </div>
    </div>
  );
}

function OptionGrid<T extends string>({
  label,
  value,
  options,
  cols = 2,
  onSelect,
}: {
  label: string;
  value: T;
  options: { id: T; label: string }[];
  cols?: 2 | 3;
  onSelect: (id: T) => void;
}) {
  return (
    <div className="space-y-1.5">
      <div className="text-[10px] font-mono-num uppercase tracking-widest text-[#8d95a0]">{label}</div>
      <div className={`grid ${cols === 3 ? 'grid-cols-3' : 'grid-cols-2'} gap-1.5`}>
        {options.map((opt) => {
          const active = opt.id === value;
          return (
            <button
              key={opt.id}
              onClick={() => onSelect(opt.id)}
              className={`px-2.5 py-2 text-left text-xs font-medium rounded-[2px] border transition-colors whitespace-nowrap truncate ${
                active
                  ? 'bg-[#d96b27]/18 border-[#d96b27] text-white'
                  : 'bg-[#14171c] border-white/8 text-[#b8c0ca] hover:border-white/25 hover:text-white'
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function ToggleRow({
  label,
  description,
  checked,
  onToggle,
}: {
  label: string;
  description: string;
  checked: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      className="w-full flex items-center justify-between gap-3 px-3 py-2.5 bg-[#14171c] border border-white/10 hover:border-white/25 rounded-[2px] text-left transition-colors"
    >
      <div className="min-w-0">
        <div className="text-xs font-semibold text-[#eceff2]">{label}</div>
        <div className="text-[11px] text-[#8d95a0] truncate">{description}</div>
      </div>
      <span
        className={`text-[10px] font-mono-num font-bold uppercase px-2 py-0.5 rounded-[2px] border shrink-0 ${
          checked
            ? 'bg-[#d96b27]/20 border-[#d96b27] text-[#f29559]'
            : 'bg-[#0c0e11] border-white/12 text-[#8d95a0]'
        }`}
      >
        {checked ? 'ON' : 'OFF'}
      </span>
    </button>
  );
}

export function CharacterEditor({ character, onChange, onBack }: Props) {
  const [tab, setTab] = useState<Tab>('gear');

  const update = <K extends keyof CharacterConfig>(key: K, val: CharacterConfig[K]) => {
    onChange({ ...character, [key]: val });
  };

  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col md:flex-row">
      {/* Left Customization Rail */}
      <div className="pointer-events-auto w-full md:w-[440px] h-full flex flex-col bg-[#0c0e11]/95 border-r border-white/10 animate-panel-in">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10 shrink-0">
          <div className="flex items-center gap-3">
            <button
              onClick={onBack}
              className="p-1.5 -ml-1.5 text-[#8d95a0] hover:text-white hover:bg-white/6 rounded-[2px] transition-colors"
              aria-label="Back to menu"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h2 className="font-display text-2xl font-bold tracking-tight uppercase text-white leading-none">
                Operator Kit
              </h2>
              <p className="text-[11px] text-[#8d95a0] mt-0.5">Drag right side to inspect 360°</p>
            </div>
          </div>
          <button
            onClick={() => onChange({ ...DEFAULT_CHARACTER })}
            className="flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-medium text-[#b8c0ca] bg-[#14171c] hover:bg-[#1c2129] border border-white/10 rounded-[2px] transition-colors whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        </div>

        {/* One-Click Operator Presets Strip */}
        <div className="px-5 py-2.5 border-b border-white/8 bg-[#0f1216] shrink-0">
          <div className="text-[10px] font-mono-num uppercase tracking-widest text-[#8d95a0] mb-1.5">
            Presets
          </div>
          <div className="flex items-center gap-1.5 overflow-x-auto scroll-sleek pb-0.5">
            {OPERATOR_PRESETS.map((preset) => (
              <button
                key={preset.id}
                onClick={() => onChange({ ...preset.config })}
                title={preset.subtitle}
                className="px-2.5 py-1.5 text-[11px] font-medium text-[#d4dae2] bg-[#151920] hover:bg-[#1f2630] border border-white/10 hover:border-[#d96b27] rounded-[2px] whitespace-nowrap shrink-0 transition-colors"
              >
                {preset.name}
              </button>
            ))}
          </div>
        </div>

        {/* Tabs */}
        <div className="px-5 pt-3 pb-2 shrink-0">
          <div className="grid grid-cols-4 gap-1 p-0.5 bg-[#12151a] rounded-[2px] border border-white/8">
            {([
              { id: 'gear', label: 'Gear' },
              { id: 'details', label: 'Details' },
              { id: 'bodycam', label: 'Cam' },
              { id: 'colors', label: 'Colors' },
            ] as { id: Tab; label: string }[]).map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`py-1.5 text-[11px] font-semibold uppercase tracking-wider rounded-[2px] transition-colors whitespace-nowrap ${
                  tab === t.id ? 'bg-[#d96b27] text-white' : 'text-[#8d95a0] hover:text-white'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto scroll-sleek px-5 py-3 space-y-5">
          {tab === 'gear' && (
            <>
              <OptionGrid label="Helmet & Headgear" value={character.helmet} options={HELMET_OPTIONS} onSelect={(v) => update('helmet', v)} />
              <OptionGrid label="Vest & Plate Carrier" value={character.vest} options={VEST_OPTIONS} onSelect={(v) => update('vest', v)} />
              <OptionGrid label="Face & Eyewear" value={character.face} options={FACE_OPTIONS} onSelect={(v) => update('face', v)} />
              <OptionGrid label="ID Patch" value={character.patch} options={PATCH_OPTIONS} cols={3} onSelect={(v) => update('patch', v)} />
              <OptionGrid label="Communications" value={character.headset} options={HEADSET_OPTIONS} onSelect={(v) => update('headset', v)} />
              <OptionGrid label="Gloves" value={character.gloves} options={GLOVE_OPTIONS} cols={3} onSelect={(v) => update('gloves', v)} />
              <OptionGrid label="Pack & Rig" value={character.backpack} options={BACKPACK_OPTIONS} onSelect={(v) => update('backpack', v)} />
            </>
          )}

          {tab === 'details' && (
            <>
              <OptionGrid label="Camo Pattern" value={character.camoPattern} options={CAMO_OPTIONS} cols={3} onSelect={(v) => update('camoPattern', v)} />
              <OptionGrid label="Body Build" value={character.bodyBuild} options={BODY_BUILD_OPTIONS} cols={3} onSelect={(v) => update('bodyBuild', v)} />
              <div className="space-y-1.5">
                <div className="text-[10px] font-mono-num uppercase tracking-widest text-[#8d95a0]">Optic / Visor Lens Tint</div>
                <div className="grid grid-cols-5 gap-1.5">
                  {LENS_TINT_OPTIONS.map((opt) => {
                    const active = opt.id === character.lensTint;
                    return (
                      <button
                        key={opt.id}
                        onClick={() => update('lensTint', opt.id)}
                        className={`p-2 flex flex-col items-center gap-1 rounded-[2px] border text-[10px] font-medium transition-colors ${
                          active
                            ? 'bg-[#d96b27]/18 border-[#d96b27] text-white'
                            : 'bg-[#14171c] border-white/8 text-[#b8c0ca] hover:border-white/25'
                        }`}
                      >
                        <span className="w-5 h-2.5 rounded-[1px] border border-white/20" style={{ backgroundColor: opt.hex }} />
                        <span className="truncate w-full text-center">{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
              <OptionGrid
                label="Sidearm Holster Side"
                value={character.holsterSide}
                options={[
                  { id: 'right', label: 'Right Thigh' },
                  { id: 'left', label: 'Left Thigh' },
                ]}
                onSelect={(v) => update('holsterSide', v)}
              />
              <div className="space-y-2 pt-1">
                <div className="text-[10px] font-mono-num uppercase tracking-widest text-[#8d95a0]">Tactical Accessories</div>
                <ToggleRow
                  label="Flip Down Quad NVGs"
                  description="Lowers glowing green night vision optics over eyes"
                  checked={character.nvgFlippedDown}
                  onToggle={() => update('nvgFlippedDown', !character.nvgFlippedDown)}
                />
                <ToggleRow
                  label="Hard-Shell Knee Pads"
                  description="Adds molded protective pads to operator legs"
                  checked={character.kneePads}
                  onToggle={() => update('kneePads', !character.kneePads)}
                />
                <ToggleRow
                  label="Duty Belt & Holster Rig"
                  description="Adds mag pouches, belt hardware & drop-leg holster"
                  checked={character.beltRig}
                  onToggle={() => update('beltRig', !character.beltRig)}
                />
                <ToggleRow
                  label="Shoulder Flashlight"
                  description="Mounts tactical bezel light to right shoulder"
                  checked={character.shoulderLight}
                  onToggle={() => update('shoulderLight', !character.shoulderLight)}
                />
              </div>
            </>
          )}

          {tab === 'bodycam' && (
            <div className="space-y-4">
              <div className="p-4 rounded-[2px] bg-[#14171c] border border-white/10 space-y-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-[2px] bg-[#d96b27]/15 text-[#d96b27] border border-[#d96b27]/35">
                      <Camera className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-white">Tactical Body Camera</div>
                      <p className="text-[11px] text-[#8d95a0] mt-0.5">3D housing mounted on your operator</p>
                    </div>
                  </div>
                  <button
                    onClick={() => update('bodyCamEnabled', !character.bodyCamEnabled)}
                    className={`px-2.5 py-1 text-[10px] font-mono-num font-bold uppercase rounded-[2px] border transition-colors shrink-0 ${
                      character.bodyCamEnabled
                        ? 'bg-[#d96b27]/20 border-[#d96b27] text-[#f29559]'
                        : 'bg-[#0c0e11] border-white/15 text-[#8d95a0]'
                    }`}
                  >
                    {character.bodyCamEnabled ? 'ON' : 'OFF'}
                  </button>
                </div>

                {character.bodyCamEnabled && (
                  <div className="pt-3 border-t border-white/8">
                    <OptionGrid
                      label="Mount Position"
                      value={character.bodyCamMount}
                      options={BODYCAM_MOUNTS}
                      onSelect={(v) => update('bodyCamMount', v)}
                    />
                  </div>
                )}
              </div>

              <div className="p-3.5 rounded-[2px] bg-[#14171c] border border-white/8 text-xs text-[#8d95a0] leading-relaxed">
                Toggle <span className="text-white font-medium">Body Cam HUD Mode</span> in Settings for wide-angle lens overlay, timestamp, and subtle walking tilt.
              </div>
            </div>
          )}

          {tab === 'colors' && (
            <div className="space-y-5">
              <ColorPickerRow label="Shirt" value={character.shirtColor} swatches={TACTICAL_SWATCHES} onPick={(hex) => update('shirtColor', hex)} />
              <ColorPickerRow label="Pants" value={character.pantsColor} swatches={TACTICAL_SWATCHES} onPick={(hex) => update('pantsColor', hex)} />
              <ColorPickerRow label="Vest & Pack" value={character.gearColor} swatches={TACTICAL_SWATCHES} onPick={(hex) => update('gearColor', hex)} />
              <ColorPickerRow label="Helmet" value={character.helmetColor} swatches={TACTICAL_SWATCHES} onPick={(hex) => update('helmetColor', hex)} />
              <ColorPickerRow label="Boots" value={character.bootColor} swatches={TACTICAL_SWATCHES} onPick={(hex) => update('bootColor', hex)} />
              <ColorPickerRow label="Skin Tone" value={character.skinTone} swatches={SKIN_SWATCHES} onPick={(hex) => update('skinTone', hex)} />
            </div>
          )}
        </div>

        <div className="p-4 border-t border-white/10 shrink-0 bg-[#0e1115]">
          <button
            onClick={onBack}
            className="w-full py-2.5 rounded-[2px] bg-[#d96b27] hover:bg-[#e87932] text-white font-semibold text-xs uppercase tracking-wider transition-colors"
          >
            Save Operator
          </button>
        </div>
      </div>

      {/* Right open viewport hint */}
      <div className="hidden md:flex flex-1 items-end justify-end p-6 pointer-events-none">
        <div className="text-[11px] font-mono-num uppercase tracking-wider text-[#8d95a0]">
          Drag viewport to rotate 360°
        </div>
      </div>
    </div>
  );
}
