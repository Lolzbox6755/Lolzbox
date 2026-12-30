import { useEffect, useRef, useState } from 'react';
import {
  Backpack,
  Clock,
  Crosshair,
  Eye,
  Flame,
  Heart,
  Home,
  Map as MapIcon,
  Megaphone,
  Plus,
  Radio,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import { MAP_LOOKUP } from '../game/mapsData';
import type { DummyPersonality } from '../game/ragdoll';
import { SCENARIOS } from '../game/scenariosData';
import { computeWeaponStats, WEAPONS } from '../game/weaponsData';
import type {
  DummyBehaviorMode,
  GameSettings,
  HudTelemetry,
  MapId,
  ScenarioId,
  WeaponAttachments,
  WeaponCategory,
  WeaponId,
} from '../game/types';

const BAG_CATEGORIES: { id: 'all' | WeaponCategory; label: string }[] = [
  { id: 'all', label: 'All (20)' },
  { id: 'rifle', label: 'Rifles' },
  { id: 'smg', label: 'SMGs' },
  { id: 'shotgun', label: 'Shotguns' },
  { id: 'sniper', label: 'Snipers' },
  { id: 'lmg', label: 'LMGs' },
  { id: 'pistol', label: 'Pistols' },
  { id: 'heavy', label: 'Heavy' },
];

function formatStreamTime(sec: number): string {
  const total = Math.max(0, Math.floor(sec));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

interface Props {
  hud: HudTelemetry;
  loadout: WeaponId[];
  attachmentsMap: Record<WeaponId, WeaponAttachments>;
  ammoSnapshot: Record<string, { inMag: number; reserve: number }>;
  settings: GameSettings;
  onToggleBag: () => void;
  onSwitchWeapon: (slotIdx: number) => void;
  onEquipWeaponId: (id: WeaponId) => void;
  onOpenMods: () => void;
  onSpawnDummy: (personality?: DummyPersonality) => void;
  onSetDummyBehavior: (mode: DummyBehaviorMode) => void;
  onToggleDummyVoices: () => void;
  onResetScene: () => void;
  onRestock: () => void;
  onToggleSlowMo: () => void;
  onOpenMaps: () => void;
  onExitMenu: () => void;
  onTouchMove: (x: number, y: number) => void;
  onTouchLook: (dx: number, dy: number) => void;
  onTouchFire: (held: boolean) => void;
  onTouchAds: (active: boolean) => void;
  onTriggerReload: () => void;
  onThrowFlashbang: () => void;
  onShoutCompliance: () => void;
  onDeployScenario: (id: ScenarioId) => void;
}

export function GameHud({
  hud,
  loadout,
  attachmentsMap,
  ammoSnapshot,
  settings,
  onToggleBag,
  onEquipWeaponId,
  onOpenMods,
  onSpawnDummy,
  onSetDummyBehavior,
  onToggleDummyVoices,
  onResetScene,
  onRestock,
  onToggleSlowMo,
  onOpenMaps,
  onExitMenu,
  onTouchMove,
  onTouchLook,
  onTouchFire,
  onTouchAds,
  onTriggerReload,
  onThrowFlashbang,
  onShoutCompliance,
  onDeployScenario,
}: Props) {
  const [timestamp, setTimestamp] = useState('');
  const [isTouchDevice, setIsTouchDevice] = useState(false);
  const [bagFilter, setBagFilter] = useState<'all' | WeaponCategory>('all');
  const joyRef = useRef<{ id: number; startX: number; startY: number } | null>(null);
  const [joyKnob, setJoyKnob] = useState({ x: 0, y: 0 });
  const lookRef = useRef<{ id: number; x: number; y: number } | null>(null);

  useEffect(() => {
    setIsTouchDevice('ontouchstart' in window || navigator.maxTouchPoints > 0);
  }, []);

  useEffect(() => {
    if (!hud.bodyCamActive) return;
    const tick = () => {
      const d = new Date();
      setTimestamp(
        `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${d.toTimeString().slice(0, 8)}`
      );
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [hud.bodyCamActive]);

  const showTouch =
    settings.touchControls === 'on' || (settings.touchControls === 'auto' && isTouchDevice);
  const activeMap = MAP_LOOKUP[hud.currentMapName as MapId];
  const bagWeapons = bagFilter === 'all' ? WEAPONS : WEAPONS.filter((w) => w.category === bagFilter);

  return (
    <div className="fixed inset-0 z-10 pointer-events-none select-none overflow-hidden">
      {/* NVG Night Vision Overlay */}
      {hud.nightVisionActive && (
        <div className="absolute inset-0 nvg-overlay pointer-events-none" />
      )}

      {/* Flashbang Breach White Flash Overlay */}
      {hud.breachFlash > 0.01 && (
        <div
          className="absolute inset-0 bg-[#f6f8fb] pointer-events-none"
          style={{ opacity: Math.min(0.88, hud.breachFlash) }}
        />
      )}

      {/* Player Damage Vignette */}
      {hud.playerHurtFlash > 0.01 && (
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            opacity: Math.min(0.85, hud.playerHurtFlash),
            boxShadow: 'inset 0 0 110px 42px rgba(220, 38, 38, 0.85)',
          }}
        />
      )}

      {/* Live Stream Mod Broadcast Overlay */}
      {hud.livestreamActive && !hud.bagOpen && (
        <>
          <div className="absolute top-16 left-4 flex items-center gap-2 pointer-events-none">
            <div className="flex items-center gap-1.5 px-2.5 py-1 bg-[#dc2626] text-white text-[11px] font-bold tracking-wider uppercase rounded-[2px]">
              <Radio className="w-3.5 h-3.5" />
              LIVE
            </div>
            <div className="flex items-center gap-2 px-2.5 py-1 bg-[#0c0e11]/88 border border-white/12 text-white text-[11px] font-mono-num rounded-[2px]">
              <Eye className="w-3.5 h-3.5 text-red-400" />
              <span>{hud.streamViewers.toLocaleString()}</span>
              <span className="text-white/30">·</span>
              <Heart className="w-3 h-3 text-rose-400 fill-rose-400" />
              <span>{hud.streamLikes.toLocaleString()}</span>
              <span className="text-white/30">·</span>
              <span className="text-white/75">{formatStreamTime(hud.streamElapsed)}</span>
            </div>
          </div>

          <div className="absolute bottom-14 left-4 w-64 sm:w-72 flex flex-col gap-1 pointer-events-none">
            {hud.streamComments.map((c) => (
              <div
                key={c.id}
                className="px-2.5 py-1 bg-[#0c0e11]/78 border border-white/10 text-[11px] leading-snug text-white/95 rounded-[2px]"
              >
                {c.badge && (
                  <span
                    className={`mr-1.5 px-1 py-0.2 text-[9px] font-bold rounded-[1px] ${
                      c.badge === 'DONO'
                        ? 'bg-amber-500 text-black'
                        : c.badge === 'MOD'
                          ? 'bg-emerald-500 text-black'
                          : 'bg-sky-500 text-black'
                    }`}
                  >
                    {c.badge}
                  </span>
                )}
                <span className="font-bold mr-1.5" style={{ color: c.color }}>
                  {c.user}
                </span>
                <span>{c.text}</span>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Floating Screen-Projected Dummy Speech Bubbles */}
      {!hud.bagOpen && hud.speechBubbles.length > 0 && (
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          {hud.speechBubbles.map((b) => {
            const borderTone =
              b.mood === 'hostile'
                ? 'border-red-500/85 bg-[#1b0909]/92 text-red-100'
                : b.mood === 'panic'
                  ? 'border-amber-400/85 bg-[#1b1408]/92 text-amber-50'
                  : b.mood === 'pain'
                    ? 'border-red-400/90 bg-[#2b0707]/95 text-red-200'
                    : 'border-white/25 bg-[#0b0e14]/88 text-white';
            return (
              <div
                key={b.id}
                className={`absolute px-2.5 py-1 border text-[11px] font-semibold tracking-tight whitespace-nowrap shadow-lg -translate-x-1/2 -translate-y-full ${borderTone}`}
                style={{
                  left: `${b.x}%`,
                  top: `${b.y}%`,
                  opacity: b.opacity,
                  transform: `translate(-50%, -100%) scale(${b.scale})`,
                }}
              >
                {b.text}
              </div>
            );
          })}
        </div>
      )}

      {/* Body Cam Lens Overlay */}
      {hud.bodyCamActive && (
        <>
          <div className="absolute inset-0 bodycam-vignette pointer-events-none" />
          <div className="absolute top-4 right-5 text-right font-mono-num text-[11px] leading-snug text-white/90 tracking-wider pointer-events-none">
            <div>AXON BODY · {timestamp}</div>
            <div className="text-red-400">REC · {activeMap?.name?.toUpperCase() ?? 'FIELD'}</div>
          </div>
        </>
      )}

      {/* Top Left Minimal Status */}
      <div className="absolute top-3.5 left-4 flex items-center gap-2 pointer-events-auto">
        <button
          onClick={onExitMenu}
          className="flex items-center gap-1.5 px-2.5 py-2 rounded-[2px] bg-[#0c0e11]/88 hover:bg-[#161b22] border border-white/12 text-[11px] font-semibold uppercase tracking-wider text-[#eceff2] transition-colors"
          aria-label="Main Menu"
        >
          <Home className="w-3.5 h-3.5" />
          Menu
        </button>
        <div className="hidden sm:flex items-center gap-2 text-[11px] font-mono-num text-[#d4dae2] bg-[#0c0e11]/82 px-3 py-2 rounded-[2px] border border-white/10">
          <span>{activeMap?.name ?? hud.currentMapName}</span>
          {hud.isSwatMode ? (
            <>
              <span className="text-white/25">·</span>
              <span className="text-[#60a5fa] font-semibold">SWAT</span>
              <span className="text-white/25">·</span>
              <span>SUSP {hud.criminalsRemaining}/{hud.criminalsTotal}</span>
              <span className="text-white/25">·</span>
              <span>ARR {hud.suspectsArrested}</span>
              <span className="text-white/25">·</span>
              <span>CIV {hud.hostagesSafe}/{hud.hostagesTotal}</span>
              <span className="text-white/25">·</span>
              <span>{formatStreamTime(hud.missionElapsed)}</span>
            </>
          ) : (
            <>
              <span className="text-white/25">·</span>
              <span>KO {hud.kills}</span>
              {hud.headshots > 0 && (
                <>
                  <span className="text-white/25">·</span>
                  <span className="text-[#d96b27]">HS {hud.headshots}</span>
                </>
              )}
              {hud.currentMapName === 'range' && (
                <>
                  <span className="text-white/25">·</span>
                  <span>PTS {hud.rangeScore}</span>
                </>
              )}
            </>
          )}
          {settings.showFps && (
            <>
              <span className="text-white/25">·</span>
              <span className="text-[#9ca4b0]">{hud.fps} FPS</span>
            </>
          )}
        </div>
      </div>

      {/* Tactical Radio Callout Line */}
      {!hud.bagOpen && hud.lastCallout && (
        <div className="absolute top-14 left-1/2 -translate-x-1/2 px-3.5 py-1.5 bg-[#0c0e11]/88 border border-white/12 rounded-[2px] text-[11px] font-mono-num text-[#eceff2] tracking-wide pointer-events-none whitespace-nowrap">
          {hud.lastCallout}
        </div>
      )}

      {/* Top Right Quick Actions */}
      <div className="absolute top-3.5 right-4 flex items-center gap-1.5 pointer-events-auto" style={hud.bodyCamActive ? { top: '44px' } : undefined}>
        <button
          onClick={onShoutCompliance}
          className="flex items-center gap-1.5 px-2.5 py-2 rounded-[2px] bg-[#0c0e11]/88 hover:bg-[#172030] border border-[#3b82f6]/50 text-[11px] font-semibold text-[#eceff2] transition-colors"
          title="Shout Compliance (E)"
        >
          <Megaphone className="w-3.5 h-3.5 text-[#60a5fa]" />
          <span className="hidden md:inline">Shout</span>
          <span className="hidden lg:inline text-white/50 font-mono-num">[E]</span>
        </button>
        <button
          onClick={onThrowFlashbang}
          className="flex items-center gap-1.5 px-2.5 py-2 rounded-[2px] bg-[#0c0e11]/88 hover:bg-[#1a1f28] border border-white/15 text-[11px] font-semibold text-[#eceff2] transition-colors"
          title="Throw Flashbang (G)"
        >
          <Zap className="w-3.5 h-3.5 text-[#f2c14e]" />
          <span className="font-mono-num">{hud.flashbangCount}</span>
          <span className="hidden lg:inline text-white/50 font-mono-num">[G]</span>
        </button>
        <button
          onClick={onOpenMods}
          className="flex items-center gap-1.5 px-2.5 py-2 rounded-[2px] bg-[#0c0e11]/88 hover:bg-[#181c24] border border-white/15 text-[11px] font-semibold text-[#eceff2] transition-colors"
          title="Open Mods"
        >
          <Flame className="w-3.5 h-3.5 text-[#d96b27]" />
          <span className="hidden sm:inline">Mods</span>
          {hud.activeModsCount > 0 && (
            <span className="font-mono-num text-[10px] text-[#f29559]">{hud.activeModsCount}</span>
          )}
        </button>
        <button
          onClick={onToggleSlowMo}
          className={`flex items-center gap-1.5 px-2.5 py-2 rounded-[2px] border text-[11px] font-semibold transition-colors ${
            hud.isSlowMo
              ? 'bg-[#d96b27] border-[#d96b27] text-white'
              : 'bg-[#0c0e11]/88 hover:bg-[#161b22] border-white/12 text-[#eceff2]'
          }`}
          title="Slow Motion (T)"
        >
          <Clock className="w-3.5 h-3.5" />
          <span className="hidden md:inline">Slow</span>
        </button>
        {!hud.isSwatMode && (
          <button
            onClick={() => onSpawnDummy()}
            className="flex items-center gap-1 px-2.5 py-2 rounded-[2px] bg-[#0c0e11]/88 hover:bg-[#161b22] border border-white/12 text-[11px] font-semibold text-[#eceff2] transition-colors"
            title="Spawn Dummy (F)"
          >
            <Plus className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">AI</span>
          </button>
        )}
        <button
          onClick={onToggleBag}
          className={`flex items-center gap-1.5 px-3 py-2 rounded-[2px] border text-[11px] font-semibold transition-colors ${
            hud.bagOpen
              ? 'bg-[#d96b27] border-[#d96b27] text-white'
              : 'bg-[#0c0e11]/92 hover:bg-[#1b2029] border-[#d96b27]/75 text-white'
          }`}
        >
          <Backpack className="w-3.5 h-3.5" />
          Bag
          <span className="hidden sm:inline text-white/55 font-mono-num">[B]</span>
        </button>
      </div>

      {/* Sandbox Quick AI Control Strip */}
      {hud.gameMode === 'sandbox' && !hud.bagOpen && (
        <div
          className="absolute left-4 flex flex-wrap items-center gap-1.5 pointer-events-auto max-w-[92vw]"
          style={{ top: hud.livestreamActive ? '100px' : '64px' }}
        >
          <div className="flex items-center bg-[#090b0f]/88 border border-white/15 p-0.5 gap-0.5">
            {(
              [
                { id: 'mixed', label: 'Mix' },
                { id: 'calm', label: 'Calm' },
                { id: 'panic', label: 'Run' },
                { id: 'hostile', label: 'Fight' },
                { id: 'static', label: 'Off' },
              ] as { id: DummyBehaviorMode; label: string }[]
            ).map((b) => (
              <button
                key={b.id}
                onClick={() => onSetDummyBehavior(b.id)}
                className={`px-2 py-1 text-[10px] font-bold uppercase tracking-wider transition-colors ${
                  hud.dummyBehavior === b.id
                    ? b.id === 'hostile'
                      ? 'bg-red-600 text-white'
                      : b.id === 'panic'
                        ? 'bg-amber-600 text-white'
                        : 'bg-[#059669] text-white'
                    : 'text-[#9ca3af] hover:text-white'
                }`}
              >
                {b.label}
              </button>
            ))}
          </div>
          <button
            onClick={() => onSpawnDummy('fighter')}
            className="px-2 py-1.5 bg-[#3a0d0d]/90 hover:bg-red-700 border border-red-500/45 text-[10px] font-bold uppercase tracking-wider text-red-100 transition-colors"
          >
            +Fighter
          </button>
          <button
            onClick={() => onSpawnDummy('coward')}
            className="px-2 py-1.5 bg-[#2d1e07]/90 hover:bg-amber-700 border border-amber-500/45 text-[10px] font-bold uppercase tracking-wider text-amber-100 transition-colors"
          >
            +Runner
          </button>
          <button
            onClick={onToggleDummyVoices}
            className="p-1.5 bg-[#090b0f]/88 hover:bg-[#191f2a] border border-white/15 text-white/85 transition-colors"
            title="Toggle Dummy Voices"
          >
            {settings.dummyVoices ? <Volume2 className="w-3.5 h-3.5 text-[#34d399]" /> : <VolumeX className="w-3.5 h-3.5 text-red-400" />}
          </button>
        </div>
      )}

      {/* Center Crosshair & Hit Marker */}
      {!hud.bagOpen && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="relative flex items-center justify-center">
            {!hud.isAds && (
              <>
                <span className="absolute w-2.5 h-[1.5px] bg-white/85 -translate-x-3" />
                <span className="absolute w-2.5 h-[1.5px] bg-white/85 translate-x-3" />
                <span className="absolute h-2.5 w-[1.5px] bg-white/85 -translate-y-3" />
                <span className="absolute h-2.5 w-[1.5px] bg-white/85 translate-y-3" />
                <span className="w-1 h-1 rounded-full bg-[#e85d04]" />
              </>
            )}
            {hud.hitMarker !== 'none' && (
              <div
                className={`absolute w-6 h-6 rotate-45 ${
                  hud.hitMarker === 'headshot'
                    ? 'text-red-500'
                    : hud.hitMarker === 'steel'
                      ? 'text-amber-300'
                      : 'text-white'
                }`}
              >
                <span className="absolute top-0 left-1/2 w-[2px] h-2 -translate-x-1/2 bg-current" />
                <span className="absolute bottom-0 left-1/2 w-[2px] h-2 -translate-x-1/2 bg-current" />
                <span className="absolute left-0 top-1/2 h-[2px] w-2 -translate-y-1/2 bg-current" />
                <span className="absolute right-0 top-1/2 h-[2px] w-2 -translate-y-1/2 bg-current" />
              </div>
            )}
            {hud.isReloading && (
              <div className="absolute top-8 w-20 h-1 bg-black/60 rounded overflow-hidden">
                <div
                  className="h-full bg-[#e85d04]"
                  style={{ width: `${Math.round(hud.reloadProgress * 100)}%` }}
                />
              </div>
            )}
          </div>
        </div>
      )}

      {/* Subtle Aim Hint (desktop when pointer not locked) */}
      {!showTouch && !hud.bagOpen && hud.fireHint && (
        <div className="absolute top-16 left-1/2 -translate-x-1/2 text-xs text-white/70 bg-[#0b0d10]/65 px-3 py-1 rounded border border-white/10 pointer-events-none whitespace-nowrap">
          {hud.fireHint} · WASD Move · R Reload · B Bag · T Slow-Mo
        </div>
      )}

      {/* Unarmed Bag-on-Spawn Prompt */}
      {!hud.armed && !hud.bagOpen && (
        <div className="absolute bottom-24 left-1/2 -translate-x-1/2 pointer-events-auto">
          <button
            onClick={onToggleBag}
            className="flex items-center gap-2.5 px-5 py-3 bg-[#e85d04] hover:bg-[#f97316] border border-white/25 rounded-md text-white text-sm font-bold tracking-wide shadow-2xl transition-colors whitespace-nowrap"
          >
            <Backpack className="w-5 h-5" />
            Open Bag [B] to Pick a Gun (20 Guns)
          </button>
        </div>
      )}

      {/* Bottom Right Ammo & Health Readout */}
      <div className="absolute bottom-5 right-5 text-right pointer-events-none space-y-2">
        <div className="flex items-center justify-end gap-2">
          <Heart className={`w-3.5 h-3.5 ${hud.playerHp < 40 ? 'text-red-500' : 'text-[#34d399]'}`} />
          <div className="w-28 h-1.5 bg-[#090b0f]/80 border border-white/15 overflow-hidden">
            <div
              className={`h-full transition-all duration-150 ${hud.playerHp < 40 ? 'bg-red-500' : 'bg-[#10b981]'}`}
              style={{ width: `${Math.max(0, Math.min(100, (hud.playerHp / hud.playerMaxHp) * 100))}%` }}
            />
          </div>
          <span className="text-[11px] font-mono-num text-white/90 w-7 text-right">{hud.playerHp}</span>
        </div>
        {hud.armed ? (
          <div>
            <div className="font-display text-4xl font-bold text-white leading-none font-mono-num drop-shadow">
              {hud.ammoInMag}
              <span className="text-xl text-white/50 ml-1">/ {hud.reserveAmmo}</span>
            </div>
            <div className="text-xs font-medium text-[#d1d5db] mt-1 tracking-wide uppercase">
              {hud.weaponName} · {hud.caliber}
              {hud.suppressed ? ' · Suppressed' : ''}
            </div>
          </div>
        ) : (
          <div>
            <div className="font-display text-2xl font-bold text-[#fb923c] leading-none tracking-wide uppercase drop-shadow">
              Tactical Bag Equipped
            </div>
            <div className="text-[11px] text-white/70 mt-0.5">
              20 guns inside · Tap Bag [B]
            </div>
          </div>
        )}
      </div>

      {/* Bottom Left Compact Key Controls (desktop) */}
      {!showTouch && !hud.bagOpen && (
        <div className="absolute bottom-5 left-5 hidden md:flex items-center gap-3 text-[11px] font-mono-num text-white/55 pointer-events-none">
          <span>[1-5] Weapons</span>
          <span>[R] Reload</span>
          <span>[G] Flash</span>
          <span>[E] Shout</span>
          <span>[RMB] ADS</span>
          <span>[C] Crouch</span>
        </div>
      )}

      {/* Mobile Touch Controls */}
      {showTouch && !hud.bagOpen && (
        <>
          {/* Right half invisible drag-look surface */}
          <div
            className="absolute top-16 bottom-0 right-0 left-1/2 pointer-events-auto"
            onTouchStart={(e) => {
              const t = e.changedTouches[0];
              lookRef.current = { id: t.identifier, x: t.clientX, y: t.clientY };
            }}
            onTouchMove={(e) => {
              const active = lookRef.current;
              if (!active) return;
              for (let i = 0; i < e.changedTouches.length; i++) {
                const t = e.changedTouches[i];
                if (t.identifier === active.id) {
                  onTouchLook(t.clientX - active.x, t.clientY - active.y);
                  active.x = t.clientX;
                  active.y = t.clientY;
                }
              }
            }}
            onTouchEnd={() => {
              lookRef.current = null;
            }}
          />

          {/* Left Virtual Joystick */}
          <div
            className="absolute bottom-7 left-7 w-28 h-28 rounded-full bg-black/40 border border-white/20 flex items-center justify-center pointer-events-auto"
            onTouchStart={(e) => {
              const t = e.changedTouches[0];
              joyRef.current = { id: t.identifier, startX: t.clientX, startY: t.clientY };
            }}
            onTouchMove={(e) => {
              const joy = joyRef.current;
              if (!joy) return;
              for (let i = 0; i < e.changedTouches.length; i++) {
                const t = e.changedTouches[i];
                if (t.identifier === joy.id) {
                  const dx = Math.max(-42, Math.min(42, t.clientX - joy.startX));
                  const dy = Math.max(-42, Math.min(42, t.clientY - joy.startY));
                  setJoyKnob({ x: dx, y: dy });
                  onTouchMove(dx / 42, -dy / 42);
                }
              }
            }}
            onTouchEnd={() => {
              joyRef.current = null;
              setJoyKnob({ x: 0, y: 0 });
              onTouchMove(0, 0);
            }}
          >
            <div
              className="w-11 h-11 rounded-full bg-white/30 border border-white/50"
              style={{ transform: `translate(${joyKnob.x}px, ${joyKnob.y}px)` }}
            />
          </div>

          {/* Right Touch Action Buttons */}
          <div className="absolute bottom-20 right-5 flex items-center gap-3 pointer-events-auto">
            <button
              onTouchStart={(e) => {
                e.preventDefault();
                onTriggerReload();
              }}
              className="w-12 h-12 rounded-full bg-black/55 border border-white/25 text-white flex items-center justify-center"
              aria-label="Reload"
            >
              <RefreshCw className="w-5 h-5" />
            </button>
            <button
              onTouchStart={(e) => {
                e.preventDefault();
                onTouchAds(true);
              }}
              onTouchEnd={() => onTouchAds(false)}
              className="w-12 h-12 rounded-full bg-black/55 border border-white/25 text-white flex items-center justify-center"
              aria-label="Aim"
            >
              <Crosshair className="w-5 h-5" />
            </button>
            <button
              onTouchStart={(e) => {
                e.preventDefault();
                onTouchFire(true);
              }}
              onTouchEnd={() => onTouchFire(false)}
              className="w-16 h-16 rounded-full bg-[#e85d04]/90 border-2 border-white/40 text-white text-xs font-bold tracking-wide"
            >
              FIRE
            </button>
          </div>
        </>
      )}

      {/* Tactical Mission Debrief / Victory Overlay */}
      {hud.isSwatMode && hud.missionStatus === 'victory' && !hud.bagOpen && (
        <div className="absolute inset-0 bg-[#07090c]/82 flex items-center justify-center p-4 pointer-events-auto z-30">
          <div className="w-full max-w-[460px] bg-[#101318] border border-white/15 rounded-[2px] p-6 space-y-5 animate-panel-in">
            <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-4">
              <div>
                <div className="flex items-center gap-1.5 text-[10px] font-mono-num uppercase tracking-widest text-[#60a5fa]">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Area Secured
                </div>
                <h3 className="font-display text-3xl font-bold uppercase text-white leading-tight mt-1">
                  {hud.scenarioTitle || 'Operation Complete'}
                </h3>
              </div>
              <div className="text-right font-mono-num">
                <div className="text-[10px] uppercase text-[#8d95a0]">Score</div>
                <div className="text-2xl font-bold text-white leading-none mt-0.5">{hud.swatScore}</div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-xs font-mono-num">
              <div className="p-3 bg-[#161a21] border border-white/8 rounded-[2px]">
                <div className="text-[10px] uppercase text-[#8d95a0]">Arrested</div>
                <div className="text-lg font-bold text-[#60a5fa] mt-0.5">{hud.suspectsArrested}</div>
              </div>
              <div className="p-3 bg-[#161a21] border border-white/8 rounded-[2px]">
                <div className="text-[10px] uppercase text-[#8d95a0]">Neutralized</div>
                <div className="text-lg font-bold text-white mt-0.5">{Math.max(0, hud.criminalsTotal - hud.suspectsArrested)}</div>
              </div>
              <div className="p-3 bg-[#161a21] border border-white/8 rounded-[2px]">
                <div className="text-[10px] uppercase text-[#8d95a0]">Hostages Safe</div>
                <div className="text-lg font-bold text-[#34d399] mt-0.5">{hud.hostagesSafe} / {hud.hostagesTotal}</div>
              </div>
              <div className="p-3 bg-[#161a21] border border-white/8 rounded-[2px]">
                <div className="text-[10px] uppercase text-[#8d95a0]">Elapsed</div>
                <div className="text-lg font-bold text-white mt-0.5">{formatStreamTime(hud.missionElapsed)}</div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                onClick={onResetScene}
                className="flex-1 py-2.5 bg-[#1a2029] hover:bg-[#232b36] border border-white/12 text-xs font-semibold uppercase tracking-wider text-white rounded-[2px] transition-colors"
              >
                Retry
              </button>
              {hud.scenarioId && (() => {
                const idx = SCENARIOS.findIndex((s) => s.id === hud.scenarioId);
                const next = SCENARIOS[(idx + 1) % SCENARIOS.length];
                return (
                  <button
                    onClick={() => onDeployScenario(next.id)}
                    className="flex-1 py-2.5 bg-[#2563eb] hover:bg-[#3b82f6] text-xs font-bold uppercase tracking-wider text-white rounded-[2px] transition-colors whitespace-nowrap"
                  >
                    Next Op →
                  </button>
                );
              })()}
              <button
                onClick={onExitMenu}
                className="px-4 py-2.5 bg-[#12151a] hover:bg-[#1c2129] border border-white/12 text-xs font-semibold uppercase tracking-wider text-[#b8c0ca] rounded-[2px] transition-colors"
              >
                Menu
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Tactical Bag Drawer Overlay (ALL 20 Guns Categorized!) */}
      {hud.bagOpen && (
        <div className="absolute inset-0 bg-black/76 flex items-center justify-center p-4 pointer-events-auto">
          <div className="w-full max-w-[820px] rounded-[2px] bg-[#0f1216] border border-white/14 overflow-hidden animate-bag-in flex flex-col max-h-[88vh]">
            <div className="flex items-center justify-between px-6 py-4 border-b border-white/10 shrink-0">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-[2px] bg-[#d96b27]/15 text-[#d96b27]">
                  <Backpack className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-display text-2xl font-bold text-white leading-none">
                    Tactical Bag — Full Arsenal
                  </h3>
                  <p className="text-xs text-[#8b949e] mt-0.5">
                    Pick any of the 20 firearms right from your bag to deploy instantly
                  </p>
                </div>
              </div>
              <button
                onClick={onToggleBag}
                className="p-2 rounded-md text-[#9ca3af] hover:text-white hover:bg-white/8 transition-colors"
                aria-label="Close bag"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Category Filter Tabs */}
            <div className="flex items-center gap-1.5 px-5 py-2.5 border-b border-white/8 overflow-x-auto scroll-sleek shrink-0 bg-[#0d1016]">
              {BAG_CATEGORIES.map((c) => (
                <button
                  key={c.id}
                  onClick={() => setBagFilter(c.id)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded transition-colors whitespace-nowrap shrink-0 ${
                    bagFilter === c.id
                      ? 'bg-[#e85d04] text-white'
                      : 'bg-[#171b23] text-[#9ca3af] hover:text-white border border-white/8'
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>

            <div className="p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 overflow-y-auto scroll-sleek flex-1">
              {bagWeapons.map((def) => {
                const att = attachmentsMap[def.id];
                const comp = computeWeaponStats(def, att);
                const snap = ammoSnapshot[def.id] ?? { inMag: comp.effectiveMag, reserve: def.reserveAmmo * 3 };
                const active = hud.armed && hud.weaponId === def.id;
                const slotIdx = loadout.indexOf(def.id);

                return (
                  <button
                    key={def.id}
                    onClick={() => {
                      onEquipWeaponId(def.id);
                      onToggleBag();
                    }}
                    className={`p-3.5 rounded-lg border text-left transition-colors ${
                      active
                        ? 'bg-[#e85d04]/18 border-[#e85d04] text-white'
                        : 'bg-[#161a22] border-white/8 hover:border-white/25 text-[#d1d5db]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-[10px] font-mono-num uppercase text-[#9ca3af]">
                          {def.category} {slotIdx !== -1 ? `· SLOT ${slotIdx + 1}` : ''}
                        </div>
                        <span className="font-display text-xl font-bold text-white leading-tight">
                          {def.name}
                        </span>
                      </div>
                      <span className="font-mono-num text-[11px] text-[#fb923c] shrink-0">
                        {snap.inMag}/{snap.reserve}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-[11px] font-mono-num text-[#9ca3af] mt-2">
                      <span>DMG {Math.round(comp.effectiveDamage * def.pellets)}</span>
                      <span className="text-white/20">·</span>
                      <span>{def.caliber}</span>
                      {def.explosive && (
                        <>
                          <span className="text-white/20">·</span>
                          <span className="text-[#f97316] font-bold">BLAST</span>
                        </>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="px-5 py-3.5 border-t border-white/10 bg-[#0d1015] flex flex-wrap items-center justify-between gap-2 shrink-0">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => {
                    onRestock();
                    onToggleBag();
                  }}
                  className="px-3 py-2 text-xs font-semibold rounded bg-[#1d232f] hover:bg-[#272f3f] text-white transition-colors"
                >
                  Refill All
                </button>
                <button
                  onClick={() => {
                    onResetScene();
                    onToggleBag();
                  }}
                  className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded bg-[#1d232f] hover:bg-[#272f3f] text-white transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Clean &amp; Reset
                </button>
                <button
                  onClick={onOpenMods}
                  className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded bg-[#2d1410] hover:bg-[#431c15] border border-red-500/40 text-[#fca5a5] transition-colors"
                >
                  <Flame className="w-3.5 h-3.5" />
                  Mods ({hud.activeModsCount})
                </button>
                <button
                  onClick={onOpenMaps}
                  className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded bg-[#1d232f] hover:bg-[#272f3f] text-white transition-colors"
                >
                  <MapIcon className="w-3.5 h-3.5" />
                  Switch Map
                </button>
              </div>
              <button
                onClick={onToggleBag}
                className="px-4 py-2 text-xs font-semibold rounded bg-[#e85d04] hover:bg-[#f97316] text-white transition-colors"
              >
                Close Bag
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
