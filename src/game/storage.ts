import { DEFAULT_CHARACTER } from './characterData';
import { createInitialAttachmentsMap } from './weaponsData';
import type {
  CharacterConfig,
  GameMode,
  GameSettings,
  MapId,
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
}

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
    loadout: ['ak47', 'm4a1', 'm870', 'deagle', 'awp'],
    attachments: createInitialAttachmentsMap(),
    lastMap: 'range',
    gameMode: 'standard',
    settings: { ...DEFAULT_SETTINGS },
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
      gameMode: parsed.gameMode === 'sandbox' ? 'sandbox' : 'standard',
      settings: { ...fallback.settings, ...(parsed.settings ?? {}) },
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
