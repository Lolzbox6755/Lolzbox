export type ScreenId =
  | 'menu'
  | 'mode'
  | 'character'
  | 'loadout'
  | 'gunsmith'
  | 'maps'
  | 'settings'
  | 'playing'
  | 'export';

export type GameMode = 'standard' | 'sandbox';

export type DummyBehaviorMode = 'mixed' | 'calm' | 'panic' | 'hostile' | 'static';

export type WeaponId =
  | 'ak47'
  | 'm4a1'
  | 'mp5'
  | 'm870'
  | 'awp'
  | 'deagle'
  | 'glock18'
  | 'pkm'
  | 'vector';

export type WeaponCategory = 'rifle' | 'smg' | 'shotgun' | 'sniper' | 'pistol' | 'lmg';

export type OpticId = 'iron' | 'red_dot' | 'holo' | 'acog';
export type MuzzleId = 'standard' | 'suppressor' | 'compensator' | 'brake';
export type UnderbarrelId = 'none' | 'vertical_grip' | 'angled_grip' | 'laser';
export type MagazineId = 'standard' | 'extended' | 'drum';
export type FinishId =
  | 'factory'
  | 'matte_black'
  | 'desert_tan'
  | 'od_green'
  | 'crimson'
  | 'brushed_steel'
  | 'gold';

export interface WeaponAttachments {
  optic: OpticId;
  muzzle: MuzzleId;
  underbarrel: UnderbarrelId;
  magazine: MagazineId;
  finish: FinishId;
}

export interface WeaponDefinition {
  id: WeaponId;
  name: string;
  caliber: string;
  category: WeaponCategory;
  damage: number;
  fireRate: number; // rounds per minute
  automatic: boolean;
  pellets: number;
  spread: number; // radians
  adsSpread: number;
  recoilPitch: number;
  recoilYaw: number;
  reloadTime: number; // seconds
  magSize: number;
  reserveAmmo: number;
  knockback: number;
  dismemberChance: number;
  adsFov: number;
  adsSpeed: number;
  range: number;
  description: string;
  supportsUnderbarrel: boolean;
  supportsDrum: boolean;
  supportsScope: boolean;
}

export type MapId =
  | 'range'
  | 'mall'
  | 'grocery'
  | 'warehouse'
  | 'rooftop'
  | 'subway'
  | 'construction'
  | 'desert'
  | 'baseplate'
  | 'grassy'
  | 'testzone';

export interface MapDefinition {
  id: MapId;
  name: string;
  location: string;
  description: string;
  previewImage: string;
  dummyCount: number;
  surfaceType: 'concrete' | 'tile' | 'linoleum' | 'metal' | 'grass' | 'sand';
  lightingLabel: string;
  sizeLabel: string;
  acousticProfile: 'indoor_large' | 'indoor_tight' | 'outdoor_open' | 'outdoor_desert';
  sandboxOnly?: boolean;
}

export type HelmetStyle = 'none' | 'mich' | 'fast_nvg' | 'boonie' | 'altyn';
export type VestStyle = 'none' | 'chest_rig' | 'jpc' | 'heavy_eod' | 'harness';
export type FaceStyle = 'none' | 'goggles' | 'aviators' | 'balaclava' | 'gas_mask';
export type HeadsetStyle = 'none' | 'comtac' | 'earpiece';
export type GloveStyle = 'bare' | 'knuckle' | 'leather';
export type BackpackStyle = 'assault' | 'duffel' | 'sling' | 'medical';
export type BodyCamMount = 'chest' | 'shoulder' | 'helmet';

export interface CharacterConfig {
  helmet: HelmetStyle;
  vest: VestStyle;
  face: FaceStyle;
  headset: HeadsetStyle;
  gloves: GloveStyle;
  backpack: BackpackStyle;
  bodyCamEnabled: boolean;
  bodyCamMount: BodyCamMount;
  shirtColor: string;
  pantsColor: string;
  gearColor: string;
  helmetColor: string;
  skinTone: string;
}

export type GoreLevel = 'off' | 'low' | 'realistic' | 'extreme';

export interface GameSettings {
  masterVolume: number; // 0..1
  sfxVolume: number; // 0..1
  mouseSensitivity: number; // 0.2..2.5
  fov: number; // 65..100
  goreLevel: GoreLevel;
  bodyCamOverlay: boolean;
  showFps: boolean;
  shellCasings: boolean;
  bloodDecals: boolean;
  touchControls: 'auto' | 'on' | 'off';
  dismemberment: boolean;
  slowMoStrength: number; // 0.15..0.5
  invertY: boolean;
  shadowQuality: 'low' | 'medium' | 'high';
  dummyBehavior: DummyBehaviorMode;
  dummyVoices: boolean;
}

export interface SpeechBubbleData {
  id: number;
  text: string;
  x: number; // 0..100 percent
  y: number; // 0..100 percent
  mood: 'calm' | 'panic' | 'hostile' | 'pain';
  opacity: number;
  scale: number;
}

export interface HudTelemetry {
  weaponId: WeaponId;
  weaponName: string;
  caliber: string;
  ammoInMag: number;
  magCapacity: number;
  reserveAmmo: number;
  isReloading: boolean;
  reloadProgress: number;
  isAds: boolean;
  isSlowMo: boolean;
  isLocked: boolean;
  hitMarker: 'none' | 'hit' | 'headshot' | 'steel' | 'kill';
  dummyAlive: number;
  dummyTotal: number;
  kills: number;
  headshots: number;
  rangeScore: number;
  fps: number;
  bagOpen: boolean;
  bodyCamActive: boolean;
  currentMapName: string;
  laserOn: boolean;
  suppressed: boolean;
  lastHitZone: string;
  fireHint: string;
  gameMode: GameMode;
  dummyBehavior: DummyBehaviorMode;
  playerHp: number;
  playerMaxHp: number;
  playerHurtFlash: number;
  speechBubbles: SpeechBubbleData[];
}

export interface WeaponRuntimeStats {
  damage: number;
  recoilControl: number;
  adsSpeed: number;
  capacity: number;
  mobility: number;
  effectiveRange: number;
}
