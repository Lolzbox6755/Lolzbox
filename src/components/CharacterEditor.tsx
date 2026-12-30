import { useState } from 'react';
import { ArrowLeft, Camera, RotateCcw } from 'lucide-react';
import {
  BACKPACK_OPTIONS,
  BODYCAM_MOUNTS,
  DEFAULT_CHARACTER,
  FACE_OPTIONS,
  GLOVE_OPTIONS,
  HEADSET_OPTIONS,
  HELMET_OPTIONS,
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

type Tab = 'gear' | 'bodycam' | 'colors';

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
    <div className="space-y-2.5">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-[#d1d5db]">{label}</span>
        <label className="flex items-center gap-2 text-xs text-[#9ca3af] cursor-pointer">
          <span className="font-mono-num uppercase">{value}</span>
          <input
            type="color"
            value={value}
            onChange={(e) => onPick(e.target.value)}
            className="w-6 h-6 rounded border border-white/15 bg-transparent cursor-pointer"
          />
        </label>
      </div>
      <div className="grid grid-cols-6 gap-2">
        {swatches.map((sw) => {
          const active = value.toLowerCase() === sw.hex.toLowerCase();
          return (
            <button
              key={sw.hex}
              title={sw.name}
              onClick={() => onPick(sw.hex)}
              className={`h-8 rounded transition-transform ${
                active ? 'ring-2 ring-[#e85d04] ring-offset-2 ring-offset-[#12151b] scale-105' : 'ring-1 ring-white/10 hover:scale-105'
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
  onSelect,
}: {
  label: string;
  value: T;
  options: { id: T; label: string }[];
  onSelect: (id: T) => void;
}) {
  return (
    <div className="space-y-2">
      <div className="text-xs font-semibold tracking-wider text-[#9ca3af]">{label}</div>
      <div className="grid grid-cols-2 gap-2">
        {options.map((opt) => {
          const active = opt.id === value;
          return (
            <button
              key={opt.id}
              onClick={() => onSelect(opt.id)}
              className={`px-3 py-2.5 text-left text-sm font-medium rounded-md border transition-colors whitespace-nowrap truncate ${
                active
                  ? 'bg-[#e85d04]/15 border-[#e85d04] text-white'
                  : 'bg-[#191d25] border-white/8 text-[#cbd5e1] hover:border-white/25 hover:text-white'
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

export function CharacterEditor({ character, onChange, onBack }: Props) {
  const [tab, setTab] = useState<Tab>('gear');

  const update = <K extends keyof CharacterConfig>(key: K, val: CharacterConfig[K]) => {
    onChange({ ...character, [key]: val });
  };

  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col md:flex-row">
      {/* Left Customization Panel */}
      <div className="pointer-events-auto w-full md:w-[420px] h-full flex flex-col bg-[#0f1218]/92 border-r border-white/10 animate-panel-in">
        <div className="flex items-center justify-between px-6 py-5 border-b border-white/8">
          <div className="flex items-center gap-3">
            <button
              onClick={onBack}
              className="p-2 -ml-2 rounded-md text-[#9ca3af] hover:text-white hover:bg-white/6 transition-colors"
              aria-label="Back to menu"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h2 className="font-display text-2xl font-bold tracking-wide text-white leading-none">
                Character Design
              </h2>
              <p className="text-xs text-[#8b949e] mt-1">Drag the operator to rotate 360°</p>
            </div>
          </div>
          <button
            onClick={() => onChange({ ...DEFAULT_CHARACTER })}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#cbd5e1] bg-[#191d25] hover:bg-[#232934] border border-white/10 rounded-md transition-colors whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        </div>

        {/* Segmented tabs */}
        <div className="px-6 pt-4 pb-2">
          <div className="grid grid-cols-3 gap-1 p-1 bg-[#161a22] rounded-md border border-white/8">
            {([
              { id: 'gear', label: 'Tactical Gear' },
              { id: 'bodycam', label: 'Body Cam' },
              { id: 'colors', label: 'Colors' },
            ] as { id: Tab; label: string }[]).map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`py-2 text-xs font-semibold rounded transition-colors whitespace-nowrap ${
                  tab === t.id ? 'bg-[#e85d04] text-white' : 'text-[#9ca3af] hover:text-white'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto scroll-sleek px-6 py-4 space-y-6">
          {tab === 'gear' && (
            <>
              <OptionGrid label="Helmet & Headgear" value={character.helmet} options={HELMET_OPTIONS} onSelect={(v) => update('helmet', v)} />
              <OptionGrid label="Vest & Plate Carrier" value={character.vest} options={VEST_OPTIONS} onSelect={(v) => update('vest', v)} />
              <OptionGrid label="Face & Eyewear" value={character.face} options={FACE_OPTIONS} onSelect={(v) => update('face', v)} />
              <OptionGrid label="Communications" value={character.headset} options={HEADSET_OPTIONS} onSelect={(v) => update('headset', v)} />
              <OptionGrid label="Gloves" value={character.gloves} options={GLOVE_OPTIONS} onSelect={(v) => update('gloves', v)} />
              <OptionGrid label="Range Backpack" value={character.backpack} options={BACKPACK_OPTIONS} onSelect={(v) => update('backpack', v)} />
            </>
          )}

          {tab === 'bodycam' && (
            <div className="space-y-6">
              <div className="p-4 rounded-md bg-[#161a22] border border-white/10 space-y-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 rounded-md bg-[#e85d04]/15 text-[#e85d04]">
                      <Camera className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-white">Tactical Body Camera</div>
                      <p className="text-xs text-[#8b949e] mt-0.5">Visible 3D housing on your operator</p>
                    </div>
                  </div>
                  <button
                    onClick={() => update('bodyCamEnabled', !character.bodyCamEnabled)}
                    className={`relative w-12 h-6 rounded-full transition-colors shrink-0 ${
                      character.bodyCamEnabled ? 'bg-[#e85d04]' : 'bg-[#2c3340]'
                    }`}
                  >
                    <span
                      className={`block w-5 h-5 rounded-full bg-white transition-transform transform ${
                        character.bodyCamEnabled ? 'translate-x-6' : 'translate-x-0.5'
                      }`}
                    />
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

              <div className="p-4 rounded-md bg-[#161a22] border border-white/8 text-xs text-[#9ca3af] leading-relaxed">
                Enable <span className="text-white font-medium">Body Cam HUD Mode</span> in Settings to deploy with a wide-angle body camera lens, timestamp overlay, and subtle walking tilt.
              </div>
            </div>
          )}

          {tab === 'colors' && (
            <div className="space-y-6">
              <ColorPickerRow
                label="Shirt Color"
                value={character.shirtColor}
                swatches={TACTICAL_SWATCHES}
                onPick={(hex) => update('shirtColor', hex)}
              />
              <ColorPickerRow
                label="Pants Color"
                value={character.pantsColor}
                swatches={TACTICAL_SWATCHES}
                onPick={(hex) => update('pantsColor', hex)}
              />
              <ColorPickerRow
                label="Vest & Backpack Color"
                value={character.gearColor}
                swatches={TACTICAL_SWATCHES}
                onPick={(hex) => update('gearColor', hex)}
              />
              <ColorPickerRow
                label="Helmet Color"
                value={character.helmetColor}
                swatches={TACTICAL_SWATCHES}
                onPick={(hex) => update('helmetColor', hex)}
              />
              <ColorPickerRow
                label="Skin Tone"
                value={character.skinTone}
                swatches={SKIN_SWATCHES}
                onPick={(hex) => update('skinTone', hex)}
              />
            </div>
          )}
        </div>

        <div className="p-5 border-t border-white/8">
          <button
            onClick={onBack}
            className="w-full py-3 rounded-md bg-[#e85d04] hover:bg-[#f97316] text-white font-semibold text-sm transition-colors"
          >
            Save Operator & Return
          </button>
        </div>
      </div>

      {/* Right open viewport hint */}
      <div className="hidden md:flex flex-1 items-end justify-end p-8 pointer-events-none">
        <div className="text-xs text-[#9ca3af] tracking-wide">Drag anywhere to inspect gear</div>
      </div>
    </div>
  );
}
