import { useEffect, useRef, useState } from 'react';
import {
  Backpack,
  Clock,
  Crosshair,
  Heart,
  Home,
  Map as MapIcon,
  Plus,
  RefreshCw,
  RotateCcw,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { MAP_LOOKUP } from '../game/mapsData';
import type { DummyPersonality } from '../game/ragdoll';
import { computeWeaponStats, WEAPON_MAP } from '../game/weaponsData';
import type {
  DummyBehaviorMode,
  GameSettings,
  HudTelemetry,
  MapId,
  WeaponAttachments,
  WeaponId,
} from '../game/types';

interface Props {
  hud: HudTelemetry;
  loadout: WeaponId[];
  attachmentsMap: Record<WeaponId, WeaponAttachments>;
  ammoSnapshot: Record<string, { inMag: number; reserve: number }>;
  settings: GameSettings;
  onToggleBag: () => void;
  onSwitchWeapon: (slotIdx: number) => void;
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
}

export function GameHud({
  hud,
  loadout,
  attachmentsMap,
  ammoSnapshot,
  settings,
  onToggleBag,
  onSwitchWeapon,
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
}: Props) {
  const [timestamp, setTimestamp] = useState('');
  const [isTouchDevice, setIsTouchDevice] = useState(false);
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

  return (
    <div className="fixed inset-0 z-10 pointer-events-none select-none overflow-hidden">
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
      <div className="absolute top-4 left-4 flex items-center gap-3 pointer-events-auto">
        <button
          onClick={onExitMenu}
          className="flex items-center gap-1.5 px-3 py-2 rounded-md bg-[#0b0d10]/78 hover:bg-[#141820] border border-white/12 text-xs font-medium text-[#e5e7eb] transition-colors"
          aria-label="Main Menu"
        >
          <Home className="w-3.5 h-3.5" />
          Menu
        </button>
        <div className="hidden sm:flex items-center gap-2.5 text-xs font-mono-num text-white/85 bg-[#0b0d10]/68 px-3 py-2 rounded-md border border-white/10">
          <span>{activeMap?.name ?? hud.currentMapName}</span>
          <span className="text-white/30">·</span>
          <span>KO {hud.kills}</span>
          {hud.headshots > 0 && (
            <>
              <span className="text-white/30">·</span>
              <span className="text-[#e85d04]">HS {hud.headshots}</span>
            </>
          )}
          {hud.currentMapName === 'range' && (
            <>
              <span className="text-white/30">·</span>
              <span>PTS {hud.rangeScore}</span>
            </>
          )}
          {settings.showFps && (
            <>
              <span className="text-white/30">·</span>
              <span className="text-emerald-400">{hud.fps} FPS</span>
            </>
          )}
        </div>
      </div>

      {/* Top Right Quick Actions (Bag Button + Slow-Mo + Spawn) */}
      <div className="absolute top-4 right-4 flex items-center gap-2 pointer-events-auto" style={hud.bodyCamActive ? { top: '46px' } : undefined}>
        <button
          onClick={onToggleSlowMo}
          className={`flex items-center gap-1.5 px-3 py-2 rounded-md border text-xs font-semibold transition-colors ${
            hud.isSlowMo
              ? 'bg-[#e85d04] border-[#e85d04] text-white'
              : 'bg-[#0b0d10]/78 hover:bg-[#141820] border-white/12 text-[#e5e7eb]'
          }`}
          title="Slow Motion (T)"
        >
          <Clock className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Slow-Mo</span>
        </button>
        <button
          onClick={() => onSpawnDummy()}
          className="flex items-center gap-1.5 px-3 py-2 rounded-sm bg-[#090b0f]/86 hover:bg-[#141922] border border-white/15 text-xs font-semibold text-[#e5e7eb] transition-colors"
          title="Spawn Dummy (F)"
        >
          <Plus className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Dummy</span>
        </button>
        <button
          onClick={onToggleBag}
          className={`flex items-center gap-1.5 px-3.5 py-2 rounded-sm border text-xs font-semibold transition-colors ${
            hud.bagOpen
              ? 'bg-[#e85d04] border-[#e85d04] text-white'
              : 'bg-[#090b0f]/90 hover:bg-[#191f2a] border-[#e85d04]/75 text-white'
          }`}
        >
          <Backpack className="w-4 h-4" />
          Bag
          <span className="hidden sm:inline text-white/60 font-mono-num">[B]</span>
        </button>
      </div>

      {/* Sandbox Quick AI Control Strip */}
      {hud.gameMode === 'sandbox' && !hud.bagOpen && (
        <div className="absolute top-16 left-4 flex flex-wrap items-center gap-1.5 pointer-events-auto max-w-[92vw]">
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
      </div>

      {/* Bottom Left Compact Key Controls (desktop) */}
      {!showTouch && !hud.bagOpen && (
        <div className="absolute bottom-5 left-5 hidden md:flex items-center gap-3 text-[11px] font-mono-num text-white/60 pointer-events-none">
          <span>[1-5] Weapons</span>
          <span>[R] Reload</span>
          <span>[RMB] ADS</span>
          <span>[C] Crouch</span>
          <span>[F] Dummy</span>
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

      {/* Tactical Bag Drawer Overlay */}
      {hud.bagOpen && (
        <div className="absolute inset-0 bg-black/65 flex items-center justify-center p-4 pointer-events-auto">
          <div className="w-full max-w-[680px] rounded-xl bg-[#11141a] border border-white/15 overflow-hidden animate-bag-in">
            <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-md bg-[#e85d04]/15 text-[#e85d04]">
                  <Backpack className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-display text-2xl font-bold text-white leading-none">
                    Tactical Bag
                  </h3>
                  <p className="text-xs text-[#8b949e] mt-0.5">
                    Pick a weapon from your bag or reset the arena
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

            <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[52vh] overflow-y-auto scroll-sleek">
              {loadout.map((id, idx) => {
                const def = WEAPON_MAP[id];
                const att = attachmentsMap[id];
                const comp = computeWeaponStats(def, att);
                const snap = ammoSnapshot[id] ?? { inMag: comp.effectiveMag, reserve: def.reserveAmmo };
                const active = hud.weaponId === id;

                return (
                  <button
                    key={id}
                    onClick={() => {
                      onSwitchWeapon(idx);
                      onToggleBag();
                    }}
                    className={`p-4 rounded-lg border text-left transition-colors ${
                      active
                        ? 'bg-[#e85d04]/16 border-[#e85d04] text-white'
                        : 'bg-[#171b23] border-white/8 hover:border-white/25 text-[#d1d5db]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-xl font-bold text-white leading-none">
                        {idx + 1}. {def.name}
                      </span>
                      <span className="font-mono-num text-xs text-[#e85d04]">
                        {snap.inMag}/{snap.reserve}
                      </span>
                    </div>
                    <div className="text-xs text-[#8b949e] mt-2 capitalize">
                      {att.optic.replace('_', ' ')} · {att.muzzle} · {att.magazine}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="px-5 py-4 border-t border-white/10 bg-[#0d1015] flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => {
                    onRestock();
                    onToggleBag();
                  }}
                  className="px-3 py-2 text-xs font-semibold rounded bg-[#1d232f] hover:bg-[#272f3f] text-white transition-colors"
                >
                  Refill Ammo
                </button>
                <button
                  onClick={() => {
                    onResetScene();
                    onToggleBag();
                  }}
                  className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded bg-[#1d232f] hover:bg-[#272f3f] text-white transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Clean & Reset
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
