import { useEffect, useRef, useState } from 'react';
import {
  Backpack,
  Boxes,
  Download,
  Flame,
  ListChecks,
  Play,
  Settings,
  Shield,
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
import { ModsMenu } from './components/ModsMenu';
import { ScenarioSelector } from './components/ScenarioSelector';
import { SettingsMenu } from './components/SettingsMenu';
import { GameEngine } from './game/GameEngine';
import { SANDBOX_MAPS, STANDARD_MAPS } from './game/mapsData';
import { DEFAULT_MODS } from './game/modsData';
import { SCENARIOS } from './game/scenariosData';
import type { DummyPersonality } from './game/ragdoll';
import { loadSaveState, persistSaveState, type SaveState } from './game/storage';
import { WEAPONS } from './game/weaponsData';
import type {
  CharacterConfig,
  DummyBehaviorMode,
  GameMode,
  GameSettings,
  HudTelemetry,
  MapId,
  ModsState,
  ScenarioId,
  ScreenId,
  WeaponAttachments,
  WeaponId,
} from './game/types';

const INITIAL_HUD: HudTelemetry = {
  armed: false,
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
  activeModsCount: 1,
  nightVisionActive: false,
  livestreamActive: false,
  streamViewers: 0,
  streamLikes: 0,
  streamElapsed: 0,
  streamComments: [],
  isSwatMode: false,
  scenarioId: null,
  scenarioTitle: '',
  scenarioObjective: '',
  criminalsRemaining: 0,
  criminalsTotal: 0,
  suspectsArrested: 0,
  hostagesSafe: 0,
  hostagesTotal: 0,
  missionStatus: 'none',
  missionElapsed: 0,
  swatScore: 0,
  flashbangCount: 3,
  breachFlash: 0,
  lastCallout: '',
  flashlightOn: false,
  lightingMode: 'default',
  pauseOpen: false,
  killFeed: [],
  stamina: 100,
  isSprinting: false,
  activeWeaponCategory: 'rifle',
};

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);

  const [save, setSave] = useState<SaveState>(() => loadSaveState());
  const [screen, setScreen] = useState<ScreenId>('menu');
  const [gunsmithWeapon, setGunsmithWeapon] = useState<WeaponId>('ak47');
  const [hud, setHud] = useState<HudTelemetry>(INITIAL_HUD);
  const [ammoSnap, setAmmoSnap] = useState<Record<string, { inMag: number; reserve: number }>>({});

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
      },
      save.mods
    );
    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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

  const handleToggleMod = (key: keyof ModsState) => {
    setSave((prev) => {
      const nextMods: ModsState = { ...prev.mods, [key]: !prev.mods[key] };
      engineRef.current?.updateMods(nextMods);
      return { ...prev, mods: nextMods };
    });
  };

  const handleEnableChaos = () => {
    const chaos: ModsState = {
      livestream: true,
      lowGravity: true,
      superKnockback: true,
      infiniteAmmo: true,
      rapidFire: true,
      explosiveRounds: true,
      megaGore: true,
      bigDummies: true,
      godMode: true,
      nightVision: false,
      killSlowMo: true,
      swarmMode: true,
    };
    setSave((prev) => ({ ...prev, mods: chaos }));
    engineRef.current?.updateMods(chaos);
  };

  const handleResetMods = () => {
    const nextMods = { ...DEFAULT_MODS };
    setSave((prev) => ({ ...prev, mods: nextMods }));
    engineRef.current?.updateMods(nextMods);
  };

  const handleSelectGameMode = (gameMode: GameMode, nextScreen?: ScreenId) => {
    setSave((prev) => {
      const validList = gameMode === 'sandbox' ? SANDBOX_MAPS : STANDARD_MAPS;
      const nextMap = validList.some((m) => m.id === prev.lastMap) ? prev.lastMap : validList[0].id;
      return { ...prev, gameMode, lastMap: nextMap };
    });
    engineRef.current?.setGameMode(gameMode);
    if (nextScreen) navigate(nextScreen);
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
    if (save.gameMode === 'swat') {
      engineRef.current?.deploySwat(mapId);
    } else {
      engineRef.current?.deployMap(mapId);
    }
  };

  const handleDeployScenario = (scenarioId: ScenarioId) => {
    setSave((prev) => ({ ...prev, gameMode: 'scenarios' }));
    setScreen('playing');
    engineRef.current?.deployScenario(scenarioId);
  };

  const handleTestOnRange = () => {
    setSave((prev) => {
      const nextLoadout = prev.loadout.includes(gunsmithWeapon)
        ? [gunsmithWeapon, ...prev.loadout.filter((x) => x !== gunsmithWeapon)]
        : [gunsmithWeapon, ...prev.loadout].slice(0, 5);
      engineRef.current?.updateLoadout(nextLoadout);
      return { ...prev, loadout: nextLoadout, lastMap: 'range', gameMode: 'standard' };
    });
    setScreen('playing');
    engineRef.current?.setGameMode('standard');
    engineRef.current?.deployMap('range');
  };

  const activeModsCount = Object.values(save.mods).filter(Boolean).length;
  const totalMaps = STANDARD_MAPS.length + SANDBOX_MAPS.length;

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#0c0e11]">
      {/* Isolated WebGL canvas host */}
      <div ref={mountRef} className="absolute inset-0 z-0" />

      {/* Main Menu — Austere Grounded Tactical Rail */}
      {screen === 'menu' && (
        <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between menu-shell overflow-y-auto scroll-sleek bg-gradient-to-r from-[#090b0e]/92 via-[#090b0e]/42 to-transparent">
          <div className="animate-panel-in">
            <h1 className="font-display menu-title font-bold tracking-tight text-white leading-none uppercase">
              Lolzbox
            </h1>
            <div className="mt-1.5 text-[11px] font-mono-num uppercase tracking-widest text-[#8d95a0]">
              {totalMaps} Maps · {SCENARIOS.length} Operations · {WEAPONS.length} Weapons
            </div>

            <div className="mt-6 menu-actions pointer-events-auto">
              <button
                onClick={() => navigate('mode')}
                className="menu-btn-primary flex items-center justify-between px-5 py-3 rounded-[2px] bg-[#d96b27] hover:bg-[#e87932] text-white font-semibold text-sm uppercase tracking-wider transition-colors whitespace-nowrap"
              >
                <span className="flex items-center gap-2.5">
                  <Play className="w-4 h-4 fill-current" />
                  Play
                </span>
                <span className="text-[11px] font-mono-num text-white/80">Modes</span>
              </button>

              <button
                onClick={() => handleSelectGameMode('swat', 'maps')}
                className="menu-btn-secondary flex items-center justify-between gap-2 px-4 py-2.5 rounded-[2px] bg-[#131822]/92 hover:bg-[#1c2433] border border-[#3b82f6]/50 text-[#eceff2] font-medium text-xs uppercase tracking-wider transition-colors whitespace-nowrap"
              >
                <span className="flex items-center gap-2.5">
                  <Shield className="w-3.5 h-3.5 text-[#60a5fa] shrink-0" />
                  SWAT Raid
                </span>
              </button>

              <button
                onClick={() => navigate('scenarios')}
                className="menu-btn-secondary flex items-center justify-between gap-2 px-4 py-2.5 rounded-[2px] bg-[#131822]/92 hover:bg-[#1c2433] border border-white/10 text-[#eceff2] font-medium text-xs uppercase tracking-wider transition-colors whitespace-nowrap"
              >
                <span className="flex items-center gap-2.5">
                  <ListChecks className="w-3.5 h-3.5 text-[#60a5fa] shrink-0" />
                  Scenarios
                </span>
                <span className="text-[10px] font-mono-num text-[#8d95a0]">{SCENARIOS.length}</span>
              </button>

              <button
                onClick={() => handleSelectGameMode('sandbox', 'maps')}
                className="menu-btn-secondary flex items-center gap-2.5 px-4 py-2.5 rounded-[2px] bg-[#12151a]/92 hover:bg-[#191e26] border border-white/10 text-[#eceff2] font-medium text-xs uppercase tracking-wider transition-colors whitespace-nowrap"
              >
                <Boxes className="w-3.5 h-3.5 text-[#34d399] shrink-0" />
                Sandbox
              </button>

              <button
                onClick={() => navigate('loadout')}
                className="menu-btn-secondary flex items-center gap-2.5 px-4 py-2.5 rounded-[2px] bg-[#12151a]/92 hover:bg-[#191e26] border border-white/10 text-[#eceff2] font-medium text-xs uppercase tracking-wider transition-colors whitespace-nowrap"
              >
                <Backpack className="w-3.5 h-3.5 text-[#8d95a0] shrink-0" />
                Armory
              </button>

              <button
                onClick={() => navigate('character')}
                className="menu-btn-secondary flex items-center gap-2.5 px-4 py-2.5 rounded-[2px] bg-[#12151a]/92 hover:bg-[#191e26] border border-white/10 text-[#eceff2] font-medium text-xs uppercase tracking-wider transition-colors whitespace-nowrap"
              >
                <User className="w-3.5 h-3.5 text-[#8d95a0] shrink-0" />
                Operator
              </button>

              <button
                onClick={() => handleOpenGunsmithFor(save.loadout[0] ?? 'ak47')}
                className="menu-btn-secondary flex items-center gap-2.5 px-4 py-2.5 rounded-[2px] bg-[#12151a]/92 hover:bg-[#191e26] border border-white/10 text-[#eceff2] font-medium text-xs uppercase tracking-wider transition-colors whitespace-nowrap"
              >
                <Wrench className="w-3.5 h-3.5 text-[#8d95a0] shrink-0" />
                Gunsmith
              </button>

              <button
                onClick={() => navigate('mods')}
                className="menu-btn-secondary flex items-center justify-between gap-2 px-4 py-2.5 rounded-[2px] bg-[#12151a]/92 hover:bg-[#191e26] border border-white/10 text-[#eceff2] font-medium text-xs uppercase tracking-wider transition-colors whitespace-nowrap"
              >
                <span className="flex items-center gap-2.5">
                  <Flame className="w-3.5 h-3.5 text-[#d96b27] shrink-0" />
                  Mods
                </span>
                <span className="text-[10px] font-mono-num text-[#8d95a0]">{activeModsCount} ON</span>
              </button>

              <button
                onClick={() => navigate('settings')}
                className="menu-btn-secondary flex items-center gap-2.5 px-4 py-2.5 rounded-[2px] bg-[#12151a]/92 hover:bg-[#191e26] border border-white/10 text-[#b8c0ca] font-medium text-xs uppercase tracking-wider transition-colors whitespace-nowrap"
              >
                <Settings className="w-3.5 h-3.5 text-[#8d95a0] shrink-0" />
                Settings
              </button>

              <button
                onClick={() => navigate('export')}
                className="menu-btn-secondary flex items-center gap-2.5 px-4 py-2.5 rounded-[2px] bg-[#12151a]/92 hover:bg-[#191e26] border border-white/10 text-[#b8c0ca] font-medium text-xs uppercase tracking-wider transition-colors whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5 text-[#8d95a0] shrink-0" />
                Export &amp; APK
              </button>
            </div>
          </div>

          <div className="flex items-end justify-between text-[11px] font-mono-num text-[#8d95a0] pt-2">
            <span>Gore: {save.settings.goreLevel.toUpperCase()} · {activeModsCount} Mods Active</span>
            <span className="hidden sm:block">Drag operator to rotate</span>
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
          onSelectMode={(mode) => handleSelectGameMode(mode, mode === 'swat' ? 'maps' : 'loadout')}
          onOpenScenarios={() => navigate('scenarios')}
          onBack={() => navigate('menu')}
        />
      )}

      {screen === 'scenarios' && (
        <ScenarioSelector
          onDeployScenario={handleDeployScenario}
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
          onSwitchMode={(mode) => handleSelectGameMode(mode)}
          onDeploy={handleDeploy}
          onBack={() => navigate(save.gameMode === 'swat' ? 'mode' : 'loadout')}
        />
      )}

      {screen === 'mods' && (
        <ModsMenu
          mods={save.mods}
          onToggleMod={handleToggleMod}
          onEnableChaos={handleEnableChaos}
          onResetMods={handleResetMods}
          onBack={() => navigate('menu')}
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
          onEquipWeaponId={(id) => engineRef.current?.equipWeaponById(id)}
          onOpenMods={() => navigate('mods')}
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
          onThrowFlashbang={() => engineRef.current?.throwFlashbang()}
          onShoutCompliance={() => engineRef.current?.shoutCompliance()}
          onDeployScenario={handleDeployScenario}
        />
      )}
    </div>
  );
}
