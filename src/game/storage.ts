import { DEFAULT_CHARACTER } from './characterData';
import { DEFAULT_MODS } from './modsData';
import { createInitialAttachmentsMap } from './weaponsData';
import type {
  CareerStats,
  CharacterConfig,
  GameMode,
  GameSettings,
  MapId,
  ModsState,
  WeaponAttachments,
  WeaponId,
} from './types';

export interface SaveState {
  character: CharacterConfig;
  loadout: WeaponId[];
  attachments: Record<WeaponId, WeaponAttachments>;
  lastMap: MapId;
  gameMode: GameMode;
  settings: GameSettings;
  mods: ModsState;
  stats: CareerStats;
}

export const DEFAULT_STATS: CareerStats = {
  totalKills: 0,
  totalHeadshots: 0,
  totalArrests: 0,
  totalOperations: 0,
  totalShotsFired: 0,
  bestSwatScore: 0,
};

const STORAGE_KEY = 'lolzbox_save_v2';

export const DEFAULT_SETTINGS: GameSettings = {
  masterVolume: 0.85,
  sfxVolume: 0.95,
  mouseSensitivity: 1.0,
  fov: 76,
  goreLevel: 'realistic',
  bodyCamOverlay: false,
  showFps: false,
  shellCasings: true,
  bloodDecals: true,
  touchControls: 'auto',
  dismemberment: true,
  slowMoStrength: 0.28,
  invertY: false,
  shadowQuality: 'medium',
  dummyBehavior: 'mixed',
  dummyVoices: true,
};

export function createDefaultSave(): SaveState {
  return {
    character: { ...DEFAULT_CHARACTER },
    loadout: ['ak47', 'aa12', 'm82', 'rpg7', 'revolver'],
    attachments: createInitialAttachmentsMap(),
    lastMap: 'range',
    gameMode: 'standard',
    settings: { ...DEFAULT_SETTINGS },
    mods: { ...DEFAULT_MODS },
    stats: { ...DEFAULT_STATS },
  };
}

export function loadSaveState(): SaveState {
  const fallback = createDefaultSave();
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem('lolzbox_save_v1');
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<SaveState>;
    const validLoadout = Array.isArray(parsed.loadout) && parsed.loadout.length > 0
      ? parsed.loadout.slice(0, 5)
      : fallback.loadout;
    return {
      character: { ...fallback.character, ...(parsed.character ?? {}) },
      loadout: validLoadout,
      attachments: { ...fallback.attachments, ...(parsed.attachments ?? {}) },
      lastMap: parsed.lastMap ?? fallback.lastMap,
      gameMode:
        parsed.gameMode === 'sandbox' || parsed.gameMode === 'swat' || parsed.gameMode === 'scenarios'
          ? parsed.gameMode
          : 'standard',
      settings: { ...fallback.settings, ...(parsed.settings ?? {}) },
      mods: { ...fallback.mods, ...(parsed.mods ?? {}) },
      stats: { ...fallback.stats, ...(parsed.stats ?? {}) },
    };
  } catch {
    return fallback;
  }
}

export function persistSaveState(state: SaveState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}
