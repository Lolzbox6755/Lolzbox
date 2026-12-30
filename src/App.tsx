import { useEffect, useRef, useState } from 'react';
import {
  Download,
  Play,
  Settings,
  User,
  Wrench,
} from 'lucide-react';
import { CharacterEditor } from './components/CharacterEditor';
import { ExportModal } from './components/ExportModal';
import { GameHud } from './components/GameHud';
import { GunsmithMenu } from './components/GunsmithMenu';
import { LoadoutSelector } from './components/LoadoutSelector';
import { MapSelector } from './components/MapSelector';
import { ModeSelector } from './components/ModeSelector';
import { SettingsMenu } from './components/SettingsMenu';
import { GameEngine } from './game/GameEngine';
import { SANDBOX_MAPS, STANDARD_MAPS } from './game/mapsData';
import type { DummyPersonality } from './game/ragdoll';
import { loadSaveState, persistSaveState, type SaveState } from './game/storage';
import { WEAPON_MAP } from './game/weaponsData';
import type {
  CharacterConfig,
  DummyBehaviorMode,
  GameMode,
  GameSettings,
  HudTelemetry,
  MapId,
  ScreenId,
  WeaponAttachments,
  WeaponId,
} from './game/types';

const INITIAL_HUD: HudTelemetry = {
  weaponId: 'ak47',
  weaponName: 'AK-47',
  caliber: '7.62×39mm',
  ammoInMag: 30,
  magCapacity: 30,
  reserveAmmo: 180,
  isReloading: false,
  reloadProgress: 0,
  isAds: false,
  isSlowMo: false,
  isLocked: false,
  hitMarker: 'none',
  dummyAlive: 7,
  dummyTotal: 7,
  kills: 0,
  headshots: 0,
  rangeScore: 0,
  fps: 60,
  bagOpen: false,
  bodyCamActive: false,
  currentMapName: 'range',
  laserOn: false,
  suppressed: false,
  lastHitZone: '',
  fireHint: '',
  gameMode: 'standard',
  dummyBehavior: 'mixed',
  playerHp: 100,
  playerMaxHp: 100,
  playerHurtFlash: 0,
  speechBubbles: [],
};

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);

  const [save, setSave] = useState<SaveState>(() => loadSaveState());
  const [screen, setScreen] = useState<ScreenId>('menu');
  const [gunsmithWeapon, setGunsmithWeapon] = useState<WeaponId>('ak47');
  const [hud, setHud] = useState<HudTelemetry>(INITIAL_HUD);
  const [ammoSnap, setAmmoSnap] = useState<Record<string, { inMag: number; reserve: number }>>({});

  // Mount Three.js engine once
  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;
    const engine = new GameEngine(
      el,
      save.character,
      save.loadout,
      save.attachments,
      save.settings,
      {
        onHudUpdate: (nextHud) => {
          setHud(nextHud);
          if (nextHud.bagOpen) {
            setAmmoSnap(engine.getAmmoSnapshot());
          }
        },
      }
    );
    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Persist save state cleanly on changes
  useEffect(() => {
    persistSaveState(save);
  }, [save]);

  const navigate = (next: ScreenId) => {
    setScreen(next);
    engineRef.current?.setMode(next);
    if (next === 'gunsmith') {
      engineRef.current?.setPreviewWeapon(gunsmithWeapon);
    }
  };

  const handleCharacterChange = (character: CharacterConfig) => {
    setSave((prev) => ({ ...prev, character }));
    engineRef.current?.updateCharacter(character);
  };

  const handleSettingsChange = (settings: GameSettings) => {
    setSave((prev) => ({ ...prev, settings }));
    engineRef.current?.updateSettings(settings);
  };

  const handleSelectGameMode = (gameMode: GameMode, goToLoadout = false) => {
    setSave((prev) => {
      const validList = gameMode === 'sandbox' ? SANDBOX_MAPS : STANDARD_MAPS;
      const nextMap = validList.some((m) => m.id === prev.lastMap) ? prev.lastMap : validList[0].id;
      return { ...prev, gameMode, lastMap: nextMap };
    });
    engineRef.current?.setGameMode(gameMode);
    if (goToLoadout) navigate('loadout');
  };

  const handleSetDummyBehavior = (dummyBehavior: DummyBehaviorMode) => {
    setSave((prev) => ({ ...prev, settings: { ...prev.settings, dummyBehavior } }));
    engineRef.current?.setDummyBehavior(dummyBehavior);
  };

  const handleToggleDummyVoices = () => {
    setSave((prev) => ({
      ...prev,
      settings: { ...prev.settings, dummyVoices: !prev.settings.dummyVoices },
    }));
    engineRef.current?.toggleDummyVoices();
  };

  const handleToggleLoadoutWeapon = (id: WeaponId) => {
    setSave((prev) => {
      const exists = prev.loadout.includes(id);
      let next: WeaponId[];
      if (exists) {
        if (prev.loadout.length <= 1) return prev;
        next = prev.loadout.filter((x) => x !== id);
      } else {
        if (prev.loadout.length >= 5) return prev;
        next = [...prev.loadout, id];
      }
      engineRef.current?.updateLoadout(next);
      return { ...prev, loadout: next };
    });
  };

  const handleAttachmentsChange = (wId: WeaponId, att: WeaponAttachments) => {
    setSave((prev) => {
      const nextMap = { ...prev.attachments, [wId]: att };
      engineRef.current?.updateAttachments(nextMap, wId);
      return { ...prev, attachments: nextMap };
    });
  };

  const handleOpenGunsmithFor = (wId: WeaponId) => {
    setGunsmithWeapon(wId);
    setScreen('gunsmith');
    engineRef.current?.setMode('gunsmith');
    engineRef.current?.setPreviewWeapon(wId);
  };

  const handleDeploy = (mapId: MapId) => {
    setSave((prev) => ({ ...prev, lastMap: mapId }));
    setScreen('playing');
    engineRef.current?.deployMap(mapId);
  };

  const handleTestOnRange = () => {
    setSave((prev) => {
      const nextLoadout = prev.loadout.includes(gunsmithWeapon)
        ? [gunsmithWeapon, ...prev.loadout.filter((x) => x !== gunsmithWeapon)]
        : [gunsmithWeapon, ...prev.loadout].slice(0, 5);
      engineRef.current?.updateLoadout(nextLoadout);
      return { ...prev, loadout: nextLoadout, lastMap: 'range' };
    });
    setScreen('playing');
    engineRef.current?.deployMap('range');
  };

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#0b0d10]">
      {/* Isolated WebGL canvas host */}
      <div ref={mountRef} className="absolute inset-0 z-0" />

      {/* Main Menu Overlay */}
      {screen === 'menu' && (
        <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between menu-shell overflow-y-auto scroll-sleek bg-gradient-to-r from-[#0b0d10]/88 via-[#0b0d10]/48 to-transparent">
          <div className="max-w-lg animate-panel-in">
            <h1 className="font-display menu-title font-bold tracking-tight text-white leading-none">
              Lolzbox
            </h1>
            <p className="menu-desc text-sm sm:text-base text-[#cbd5e1] mt-3 max-w-sm leading-relaxed">
              Realistic tactical ragdoll sandbox. Gear up, customize firearms, pack your bag, and deploy across eleven arenas &amp; Sandbox mode.
            </p>

            {/* Primary Menu Buttons (auto 2-column compact grid on sideways phones) */}
            <div className="mt-8 menu-actions pointer-events-auto">
              <button
                onClick={() => navigate('mode')}
                className="menu-btn-primary flex items-center justify-between px-6 py-4 rounded-sm bg-[#e85d04] hover:bg-[#f97316] text-white font-semibold text-base transition-colors whitespace-nowrap"
              >
                <span className="flex items-center gap-3">
                  <Play className="w-5 h-5 fill-current" />
                  Play
                </span>
                <span className="text-xs text-white/80 font-mono-num">
                  {save.loadout.length} guns
                </span>
              </button>

              <button
                onClick={() => navigate('character')}
                className="menu-btn-secondary flex items-center gap-2.5 px-6 py-3.5 rounded-md bg-[#161a22]/92 hover:bg-[#1f2530] border border-white/10 text-white font-medium text-sm transition-colors whitespace-nowrap"
              >
                <User className="w-4 h-4 text-[#e85d04] shrink-0" />
                Character Design
              </button>

              <button
                onClick={() => handleOpenGunsmithFor(save.loadout[0] ?? 'ak47')}
                className="menu-btn-secondary flex items-center gap-2.5 px-6 py-3.5 rounded-md bg-[#161a22]/92 hover:bg-[#1f2530] border border-white/10 text-white font-medium text-sm transition-colors whitespace-nowrap"
              >
                <Wrench className="w-4 h-4 text-[#e85d04] shrink-0" />
                Gunsmith & Range
              </button>

              <button
                onClick={() => navigate('settings')}
                className="menu-btn-secondary flex items-center gap-2.5 px-6 py-3.5 rounded-md bg-[#161a22]/92 hover:bg-[#1f2530] border border-white/10 text-white font-medium text-sm transition-colors whitespace-nowrap"
              >
                <Settings className="w-4 h-4 text-[#9ca3af] shrink-0" />
                Settings
              </button>

              <button
                onClick={() => navigate('export')}
                className="menu-btn-secondary flex items-center gap-2.5 px-6 py-3.5 rounded-md bg-[#161a22]/92 hover:bg-[#1f2530] border border-white/10 text-white font-medium text-sm transition-colors whitespace-nowrap"
              >
                <Download className="w-4 h-4 text-[#9ca3af] shrink-0" />
                Export & Install
              </button>
            </div>
          </div>

          <div className="flex items-end justify-between text-xs text-[#9ca3af] pt-2">
            <div className="font-mono-num truncate">
              Primary: {WEAPON_MAP[save.loadout[0] ?? 'ak47'].name} · {save.character.bodyCamEnabled ? 'Body Cam On' : 'Body Cam Off'}
            </div>
            <div className="hidden sm:block shrink-0">Drag operator to rotate</div>
          </div>
        </div>
      )}

      {screen === 'character' && (
        <CharacterEditor
          character={save.character}
          onChange={handleCharacterChange}
          onBack={() => navigate('menu')}
        />
      )}

      {screen === 'mode' && (
        <ModeSelector
          selectedMode={save.gameMode}
          onSelectMode={(mode) => handleSelectGameMode(mode, true)}
          onBack={() => navigate('menu')}
        />
      )}

      {screen === 'loadout' && (
        <LoadoutSelector
          loadout={save.loadout}
          attachmentsMap={save.attachments}
          onToggleWeapon={handleToggleLoadoutWeapon}
          onCustomize={handleOpenGunsmithFor}
          onContinueToMaps={() => navigate('maps')}
          onBack={() => navigate('mode')}
        />
      )}

      {screen === 'gunsmith' && (
        <GunsmithMenu
          weaponId={gunsmithWeapon}
          attachmentsMap={save.attachments}
          onSelectWeapon={(id) => {
            setGunsmithWeapon(id);
            engineRef.current?.setPreviewWeapon(id);
          }}
          onChangeAttachments={handleAttachmentsChange}
          onTestOnRange={handleTestOnRange}
          onBack={() => navigate('menu')}
        />
      )}

      {screen === 'maps' && (
        <MapSelector
          gameMode={save.gameMode}
          selectedMap={save.lastMap}
          onSelectMap={(id) => setSave((prev) => ({ ...prev, lastMap: id }))}
          onSwitchMode={(mode) => handleSelectGameMode(mode, false)}
          onDeploy={handleDeploy}
          onBack={() => navigate('loadout')}
        />
      )}

      {screen === 'settings' && (
        <SettingsMenu
          settings={save.settings}
          onChange={handleSettingsChange}
          onBack={() => navigate('menu')}
        />
      )}

      {screen === 'export' && <ExportModal onBack={() => navigate('menu')} />}

      {screen === 'playing' && (
        <GameHud
          hud={hud}
          loadout={save.loadout}
          attachmentsMap={save.attachments}
          ammoSnapshot={ammoSnap}
          settings={save.settings}
          onToggleBag={() => engineRef.current?.toggleBag()}
          onSwitchWeapon={(slot) => engineRef.current?.switchSlot(slot)}
          onSpawnDummy={(personality?: DummyPersonality) => engineRef.current?.spawnDummyInFront(personality)}
          onSetDummyBehavior={handleSetDummyBehavior}
          onToggleDummyVoices={handleToggleDummyVoices}
          onResetScene={() => engineRef.current?.resetDummiesAndBlood()}
          onRestock={() => engineRef.current?.restockAmmo()}
          onToggleSlowMo={() => engineRef.current?.toggleSlowMo()}
          onOpenMaps={() => navigate('maps')}
          onExitMenu={() => navigate('menu')}
          onTouchMove={(x, y) => engineRef.current?.setTouchMove(x, y)}
          onTouchLook={(dx, dy) => engineRef.current?.addTouchLook(dx, dy)}
          onTouchFire={(held) => engineRef.current?.setTouchFire(held)}
          onTouchAds={(active) => engineRef.current?.setTouchAds(active)}
          onTriggerReload={() => engineRef.current?.triggerReload()}
        />
      )}
    </div>
  );
}
