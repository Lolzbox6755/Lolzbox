import { ArrowLeft, RotateCcw } from 'lucide-react';
import { DEFAULT_SETTINGS } from '../game/storage';
import type { DummyBehaviorMode, GameSettings, GoreLevel } from '../game/types';

interface Props {
  settings: GameSettings;
  onChange: (next: GameSettings) => void;
  onBack: () => void;
}

function SliderRow({
  label,
  value,
  min,
  max,
  step,
  format,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  format: (v: number) => string;
  onChange: (v: number) => void;
}) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-sm">
        <span className="text-[#d1d5db] font-medium">{label}</span>
        <span className="font-mono-num text-xs text-[#e85d04]">{format(value)}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="w-full tac-slider"
      />
    </div>
  );
}

function ToggleRow({
  label,
  desc,
  checked,
  onToggle,
}: {
  label: string;
  desc: string;
  checked: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-3 border-b border-white/6 last:border-b-0">
      <div>
        <div className="text-sm font-medium text-white">{label}</div>
        <div className="text-xs text-[#8b949e] mt-0.5">{desc}</div>
      </div>
      <button
        onClick={onToggle}
        className={`relative w-11 h-6 rounded-full transition-colors shrink-0 ${
          checked ? 'bg-[#e85d04]' : 'bg-[#2a313e]'
        }`}
      >
        <span
          className={`block w-5 h-5 rounded-full bg-white transition-transform transform ${
            checked ? 'translate-x-5' : 'translate-x-0.5'
          }`}
        />
      </button>
    </div>
  );
}

export function SettingsMenu({ settings, onChange, onBack }: Props) {
  const update = <K extends keyof GameSettings>(key: K, val: GameSettings[K]) => {
    onChange({ ...settings, [key]: val });
  };

  return (
    <div className="fixed inset-0 z-20 flex flex-col bg-[#0b0d10]/94 animate-panel-in">
      <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-white/10">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="p-2 -ml-2 rounded-md text-[#9ca3af] hover:text-white hover:bg-white/6 transition-colors"
            aria-label="Back"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-white leading-none">
            Settings
          </h2>
        </div>
        <button
          onClick={() => onChange({ ...DEFAULT_SETTINGS })}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#cbd5e1] bg-[#191d25] hover:bg-[#232934] border border-white/10 rounded-md transition-colors whitespace-nowrap"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset Defaults
        </button>
      </div>

      <div className="flex-1 overflow-y-auto scroll-sleek px-6 py-6">
        <div className="max-w-[960px] mx-auto grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Audio & Controls */}
          <div className="p-6 rounded-lg bg-[#12151b] border border-white/10 space-y-5">
            <h3 className="font-display text-xl font-bold text-white">Audio & Controls</h3>
            <SliderRow
              label="Master Volume"
              value={settings.masterVolume}
              min={0}
              max={1}
              step={0.05}
              format={(v) => `${Math.round(v * 100)}%`}
              onChange={(v) => update('masterVolume', v)}
            />
            <SliderRow
              label="Weapon SFX Volume"
              value={settings.sfxVolume}
              min={0}
              max={1}
              step={0.05}
              format={(v) => `${Math.round(v * 100)}%`}
              onChange={(v) => update('sfxVolume', v)}
            />
            <SliderRow
              label="Mouse Sensitivity"
              value={settings.mouseSensitivity}
              min={0.2}
              max={2.4}
              step={0.1}
              format={(v) => `${v.toFixed(1)}x`}
              onChange={(v) => update('mouseSensitivity', v)}
            />
            <SliderRow
              label="Field of View"
              value={settings.fov}
              min={62}
              max={100}
              step={1}
              format={(v) => `${v}°`}
              onChange={(v) => update('fov', v)}
            />
            <SliderRow
              label="Slow-Motion Speed (T)"
              value={settings.slowMoStrength}
              min={0.15}
              max={0.5}
              step={0.05}
              format={(v) => `${Math.round(v * 100)}%`}
              onChange={(v) => update('slowMoStrength', v)}
            />

            <div className="pt-2">
              <ToggleRow
                label="Invert Vertical Look"
                desc="Flip mouse Y-axis pitch control"
                checked={settings.invertY}
                onToggle={() => update('invertY', !settings.invertY)}
              />
              <div className="pt-3 flex items-center justify-between gap-4">
                <span className="text-sm font-medium text-white">Touch Controls</span>
                <div className="flex gap-1 p-1 bg-[#181c24] rounded border border-white/8">
                  {(['auto', 'on', 'off'] as const).map((mode) => (
                    <button
                      key={mode}
                      onClick={() => update('touchControls', mode)}
                      className={`px-3 py-1 text-xs font-semibold rounded capitalize transition-colors ${
                        settings.touchControls === mode ? 'bg-[#e85d04] text-white' : 'text-[#9ca3af] hover:text-white'
                      }`}
                    >
                      {mode}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Gore & Performance */}
          <div className="p-6 rounded-lg bg-[#12151b] border border-white/10 space-y-5">
            <h3 className="font-display text-xl font-bold text-white">Gore & Graphics</h3>

            <div className="space-y-2">
              <div className="text-sm font-medium text-[#d1d5db]">Blood & Gore Intensity</div>
              <div className="grid grid-cols-4 gap-1 p-1 bg-[#181c24] rounded border border-white/8">
                {(['off', 'low', 'realistic', 'extreme'] as GoreLevel[]).map((lvl) => (
                  <button
                    key={lvl}
                    onClick={() => update('goreLevel', lvl)}
                    className={`py-2 text-xs font-semibold rounded capitalize transition-colors ${
                      settings.goreLevel === lvl ? 'bg-[#dc2626] text-white' : 'text-[#9ca3af] hover:text-white'
                    }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-sm font-medium text-[#d1d5db]">Shadow Quality</div>
              <div className="grid grid-cols-3 gap-1 p-1 bg-[#181c24] rounded border border-white/8">
                {(['low', 'medium', 'high'] as const).map((q) => (
                  <button
                    key={q}
                    onClick={() => update('shadowQuality', q)}
                    className={`py-2 text-xs font-semibold rounded capitalize transition-colors ${
                      settings.shadowQuality === q ? 'bg-[#e85d04] text-white' : 'text-[#9ca3af] hover:text-white'
                    }`}
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-white/8">
              <div className="text-sm font-medium text-[#d1d5db]">Dummy AI Behavior</div>
              <div className="grid grid-cols-5 gap-1 p-1 bg-[#181c24] rounded border border-white/8">
                {(
                  [
                    { id: 'mixed', label: 'Mixed' },
                    { id: 'calm', label: 'Calm' },
                    { id: 'panic', label: 'Run' },
                    { id: 'hostile', label: 'Fight' },
                    { id: 'static', label: 'Static' },
                  ] as { id: DummyBehaviorMode; label: string }[]
                ).map((b) => (
                  <button
                    key={b.id}
                    onClick={() => update('dummyBehavior', b.id)}
                    className={`py-2 text-[11px] font-semibold rounded transition-colors ${
                      settings.dummyBehavior === b.id ? 'bg-[#e85d04] text-white' : 'text-[#9ca3af] hover:text-white'
                    }`}
                  >
                    {b.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <ToggleRow
                label="Talking Dummy Voices"
                desc="Speak reactions aloud when dummies talk, panic, or fight"
                checked={settings.dummyVoices}
                onToggle={() => update('dummyVoices', !settings.dummyVoices)}
              />
              <ToggleRow
                label="Dismemberment & Gibs"
                desc="Allow severed heads and limbs on heavy caliber hits"
                checked={settings.dismemberment}
                onToggle={() => update('dismemberment', !settings.dismemberment)}
              />
              <ToggleRow
                label="Persistent Blood Decals"
                desc="Paint directional blood spatter and pools on floors & walls"
                checked={settings.bloodDecals}
                onToggle={() => update('bloodDecals', !settings.bloodDecals)}
              />
              <ToggleRow
                label="Ejected Shell Casings"
                desc="Physics brass casings with floor bounce audio"
                checked={settings.shellCasings}
                onToggle={() => update('shellCasings', !settings.shellCasings)}
              />
              <ToggleRow
                label="Body Cam HUD Mode"
                desc="Wide-angle lens, subtle walk tilt, and timestamp overlay"
                checked={settings.bodyCamOverlay}
                onToggle={() => update('bodyCamOverlay', !settings.bodyCamOverlay)}
              />
              <ToggleRow
                label="FPS Counter"
                desc="Show frame rate in the top corner during play"
                checked={settings.showFps}
                onToggle={() => update('showFps', !settings.showFps)}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
