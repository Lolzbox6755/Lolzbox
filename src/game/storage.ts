import { DEFAULT_CHARACTER } from './characterData';
import { createInitialAttachmentsMap } from './weaponsData';
import type {
  CharacterConfig,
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
  settings: GameSettings;
}

const STORAGE_KEY = 'lolzbox_save_v1';

export const DEFAULT_SETTINGS: GameSettings = {
  masterVolume: 0.8,
  sfxVolume: 0.9,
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
};

export function createDefaultSave(): SaveState {
  return {
    character: { ...DEFAULT_CHARACTER },
    loadout: ['ak47', 'm4a1', 'm870', 'deagle', 'awp'],
    attachments: createInitialAttachmentsMap(),
    lastMap: 'range',
    settings: { ...DEFAULT_SETTINGS },
  };
}

export function loadSaveState(): SaveState {
  const fallback = createDefaultSave();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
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
