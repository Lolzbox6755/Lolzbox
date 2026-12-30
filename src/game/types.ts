export type ScreenId =
  | 'menu'
  | 'mode'
  | 'scenarios'
  | 'character'
  | 'loadout'
  | 'gunsmith'
  | 'maps'
  | 'mods'
  | 'settings'
  | 'playing'
  | 'export';

export type GameMode = 'standard' | 'sandbox' | 'swat' | 'scenarios';

export type DummyBehaviorMode = 'mixed' | 'calm' | 'panic' | 'hostile' | 'static';
export type DummyRole = 'default' | 'criminal' | 'hostage';
export type LightingMode = 'default' | 'dusk' | 'night' | 'clear';

export interface CareerStats {
  totalKills: number;
  totalHeadshots: number;
  totalArrests: number;
  totalOperations: number;
  totalShotsFired: number;
  bestSwatScore: number;
}

export interface KillFeedEntry {
  id: number;
  text: string;
  tone: 'kill' | 'headshot' | 'arrest' | 'civilian' | 'info';
}

export type WeaponId =
  | 'ak47'
  | 'm4a1'
  | 'scarh'
  | 'famas'
  | 'mp5'
  | 'p90'
  | 'ump45'
  | 'vector'
  | 'm870'
  | 'spas12'
  | 'aa12'
  | 'awp'
  | 'm82'
  | 'deagle'
  | 'glock18'
  | 'm1911'
  | 'revolver'
  | 'pkm'
  | 'minigun'
  | 'rpg7';

export type WeaponCategory = 'rifle' | 'smg' | 'shotgun' | 'sniper' | 'pistol' | 'lmg' | 'heavy';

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
  explosive?: boolean;
  blastRadius?: number;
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
  | 'bank'
  | 'ship'
  | 'hospital'
  | 'motel'
  | 'airport'
  | 'mansion'
  | 'baseplate'
  | 'grassy'
  | 'testzone';

export type ScenarioId =
  | 'hostage_bank'
  | 'motel_breach'
  | 'ship_clear'
  | 'mall_lockdown'
  | 'mansion_warrant'
  | 'hospital_blackout';

export interface ScenarioDefinition {
  id: ScenarioId;
  title: string;
  codeName: string;
  mapId: MapId;
  difficulty: 'Routine' | 'Elevated' | 'High Risk' | 'Critical';
  briefing: string;
  objective: string;
  roe: string;
  suspectCount: number;
  hostageCount: number;
  recommendedLoadout: WeaponId[];
  parSeconds: number;
  previewImage: string;
  flashbangs: number;
  swatPresetId: string;
}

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

export type HelmetStyle = 'none' | 'mich' | 'fast_nvg' | 'boonie' | 'altyn' | 'riot_visor' | 'cap' | 'beret';
export type VestStyle = 'none' | 'chest_rig' | 'jpc' | 'heavy_eod' | 'harness' | 'swat_heavy' | 'slick';
export type FaceStyle = 'none' | 'goggles' | 'aviators' | 'balaclava' | 'gas_mask' | 'half_mask' | 'bandana';
export type HeadsetStyle = 'none' | 'comtac' | 'earpiece';
export type GloveStyle = 'bare' | 'knuckle' | 'leather';
export type BackpackStyle = 'none' | 'assault' | 'duffel' | 'sling' | 'medical' | 'breach_pack' | 'radio_pack';
export type BodyCamMount = 'chest' | 'shoulder' | 'helmet';
export type PatchStyle = 'none' | 'swat' | 'police' | 'fbi' | 'medic' | 'skull';
export type LensTint = 'smoke' | 'amber' | 'emerald' | 'blue' | 'clear';
export type CamoPattern = 'solid' | 'multicam' | 'urban' | 'woodland' | 'desert' | 'midnight';
export type BodyBuild = 'slim' | 'standard' | 'heavy';

export interface CharacterConfig {
  helmet: HelmetStyle;
  vest: VestStyle;
  face: FaceStyle;
  headset: HeadsetStyle;
  gloves: GloveStyle;
  backpack: BackpackStyle;
  patch: PatchStyle;
  lensTint: LensTint;
  camoPattern: CamoPattern;
  bodyBuild: BodyBuild;
  kneePads: boolean;
  beltRig: boolean;
  nvgFlippedDown: boolean;
  shoulderLight: boolean;
  holsterSide: 'right' | 'left';
  bodyCamEnabled: boolean;
  bodyCamMount: BodyCamMount;
  shirtColor: string;
  pantsColor: string;
  gearColor: string;
  helmetColor: string;
  bootColor: string;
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

export interface ModsState {
  livestream: boolean;
  lowGravity: boolean;
  superKnockback: boolean;
  infiniteAmmo: boolean;
  rapidFire: boolean;
  explosiveRounds: boolean;
  megaGore: boolean;
  bigDummies: boolean;
  godMode: boolean;
  nightVision: boolean;
  killSlowMo: boolean;
  swarmMode: boolean;
}

export interface StreamComment {
  id: number;
  user: string;
  color: string;
  text: string;
  badge?: 'MOD' | 'VIP' | 'DONO';
}

export interface HudTelemetry {
  armed: boolean;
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
  activeModsCount: number;
  nightVisionActive: boolean;
  livestreamActive: boolean;
  streamViewers: number;
  streamLikes: number;
  streamElapsed: number;
  streamComments: StreamComment[];
  // SWAT & Scenario mission telemetry
  isSwatMode: boolean;
  scenarioId: ScenarioId | null;
  scenarioTitle: string;
  scenarioObjective: string;
  criminalsRemaining: number;
  criminalsTotal: number;
  suspectsArrested: number;
  hostagesSafe: number;
  hostagesTotal: number;
  missionStatus: 'none' | 'active' | 'victory' | 'failed';
  missionElapsed: number;
  swatScore: number;
  flashbangCount: number;
  breachFlash: number;
  lastCallout: string;
  // Extra tactical features
  flashlightOn: boolean;
  lightingMode: LightingMode;
  pauseOpen: boolean;
  killFeed: KillFeedEntry[];
  stamina: number;
  isSprinting: boolean;
  activeWeaponCategory: WeaponCategory;
}

export interface WeaponRuntimeStats {
  damage: number;
  recoilControl: number;
  adsSpeed: number;
  capacity: number;
  mobility: number;
  effectiveRange: number;
}
