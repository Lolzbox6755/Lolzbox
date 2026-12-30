import type {
  FinishId,
  MagazineId,
  MuzzleId,
  OpticId,
  UnderbarrelId,
  WeaponAttachments,
  WeaponDefinition,
  WeaponId,
  WeaponRuntimeStats,
} from './types';

export const WEAPONS: WeaponDefinition[] = [
  {
    id: 'ak47',
    name: 'AK-47',
    caliber: '7.62×39mm',
    category: 'rifle',
    damage: 44,
    fireRate: 600,
    automatic: true,
    pellets: 1,
    spread: 0.022,
    adsSpread: 0.0045,
    recoilPitch: 0.026,
    recoilYaw: 0.011,
    reloadTime: 2.3,
    magSize: 30,
    reserveAmmo: 180,
    knockback: 18,
    dismemberChance: 0.25,
    adsFov: 52,
    adsSpeed: 10,
    range: 140,
    description: 'Stamped-steel workhorse with heavy punch, wood furniture, and strong ragdoll knockback.',
    supportsUnderbarrel: true,
    supportsDrum: true,
    supportsScope: true,
  },
  {
    id: 'm4a1',
    name: 'M4A1',
    caliber: '5.56×45mm',
    category: 'rifle',
    damage: 34,
    fireRate: 780,
    automatic: true,
    pellets: 1,
    spread: 0.016,
    adsSpread: 0.0032,
    recoilPitch: 0.017,
    recoilYaw: 0.007,
    reloadTime: 2.0,
    magSize: 30,
    reserveAmmo: 180,
    knockback: 13,
    dismemberChance: 0.14,
    adsFov: 52,
    adsSpeed: 12,
    range: 150,
    description: 'Modular tactical carbine built for controllable bursts and crisp optics alignment.',
    supportsUnderbarrel: true,
    supportsDrum: true,
    supportsScope: true,
  },
  {
    id: 'mp5',
    name: 'MP5A3',
    caliber: '9×19mm',
    category: 'smg',
    damage: 25,
    fireRate: 850,
    automatic: true,
    pellets: 1,
    spread: 0.02,
    adsSpread: 0.006,
    recoilPitch: 0.012,
    recoilYaw: 0.006,
    reloadTime: 1.85,
    magSize: 30,
    reserveAmmo: 210,
    knockback: 9,
    dismemberChance: 0.08,
    adsFov: 58,
    adsSpeed: 14,
    range: 85,
    description: 'Balanced submachine gun with low recoil and fast close-quarters handling.',
    supportsUnderbarrel: true,
    supportsDrum: true,
    supportsScope: false,
  },
  {
    id: 'm870',
    name: 'M870 Tactical',
    caliber: '12 Gauge',
    category: 'shotgun',
    damage: 24,
    fireRate: 76,
    automatic: false,
    pellets: 8,
    spread: 0.075,
    adsSpread: 0.048,
    recoilPitch: 0.068,
    recoilYaw: 0.022,
    reloadTime: 2.5,
    magSize: 6,
    reserveAmmo: 48,
    knockback: 38,
    dismemberChance: 0.85,
    adsFov: 60,
    adsSpeed: 10,
    range: 42,
    description: 'Pump-action breacher delivering violent spread blasts and close-range dismemberment.',
    supportsUnderbarrel: true,
    supportsDrum: false,
    supportsScope: false,
  },
  {
    id: 'awp',
    name: 'AWP Magnum',
    caliber: '.338 Lapua',
    category: 'sniper',
    damage: 140,
    fireRate: 44,
    automatic: false,
    pellets: 1,
    spread: 0.045,
    adsSpread: 0.0008,
    recoilPitch: 0.095,
    recoilYaw: 0.018,
    reloadTime: 3.1,
    magSize: 5,
    reserveAmmo: 35,
    knockback: 46,
    dismemberChance: 0.92,
    adsFov: 28,
    adsSpeed: 8,
    range: 260,
    description: 'Bolt-action precision rifle capable of launching ragdolls and shattering limbs in one hit.',
    supportsUnderbarrel: false,
    supportsDrum: false,
    supportsScope: true,
  },
  {
    id: 'deagle',
    name: 'Desert Eagle',
    caliber: '.50 AE',
    category: 'pistol',
    damage: 68,
    fireRate: 210,
    automatic: false,
    pellets: 1,
    spread: 0.024,
    adsSpread: 0.005,
    recoilPitch: 0.055,
    recoilYaw: 0.016,
    reloadTime: 1.9,
    magSize: 7,
    reserveAmmo: 70,
    knockback: 26,
    dismemberChance: 0.55,
    adsFov: 60,
    adsSpeed: 14,
    range: 95,
    description: 'Massive gas-operated handgun with unmistakable boom and devastating headshot impact.',
    supportsUnderbarrel: false,
    supportsDrum: false,
    supportsScope: false,
  },
  {
    id: 'glock18',
    name: 'Glock 18C',
    caliber: '9×19mm',
    category: 'pistol',
    damage: 21,
    fireRate: 1050,
    automatic: true,
    pellets: 1,
    spread: 0.036,
    adsSpread: 0.012,
    recoilPitch: 0.016,
    recoilYaw: 0.01,
    reloadTime: 1.45,
    magSize: 17,
    reserveAmmo: 170,
    knockback: 7,
    dismemberChance: 0.06,
    adsFov: 62,
    adsSpeed: 16,
    range: 65,
    description: 'Select-fire sidearm capable of dumping a full magazine in a split second.',
    supportsUnderbarrel: false,
    supportsDrum: true,
    supportsScope: false,
  },
  {
    id: 'pkm',
    name: 'PKM LMG',
    caliber: '7.62×54mmR',
    category: 'lmg',
    damage: 42,
    fireRate: 650,
    automatic: true,
    pellets: 1,
    spread: 0.032,
    adsSpread: 0.008,
    recoilPitch: 0.025,
    recoilYaw: 0.013,
    reloadTime: 3.4,
    magSize: 100,
    reserveAmmo: 300,
    knockback: 20,
    dismemberChance: 0.3,
    adsFov: 54,
    adsSpeed: 7,
    range: 140,
    description: 'Belt-fed suppression platform with massive box capacity for sustained ragdoll chaos.',
    supportsUnderbarrel: true,
    supportsDrum: false,
    supportsScope: true,
  },
  {
    id: 'vector',
    name: 'Vector .45',
    caliber: '.45 ACP',
    category: 'smg',
    damage: 24,
    fireRate: 1180,
    automatic: true,
    pellets: 1,
    spread: 0.024,
    adsSpread: 0.007,
    recoilPitch: 0.01,
    recoilYaw: 0.008,
    reloadTime: 1.75,
    magSize: 25,
    reserveAmmo: 225,
    knockback: 10,
    dismemberChance: 0.12,
    adsFov: 58,
    adsSpeed: 15,
    range: 75,
    description: 'Super-V delayed blowback SMG engineered for blistering fire rate and flat muzzle climb.',
    supportsUnderbarrel: true,
    supportsDrum: true,
    supportsScope: false,
  },
];

export const WEAPON_MAP: Record<WeaponId, WeaponDefinition> = WEAPONS.reduce(
  (acc, w) => {
    acc[w.id] = w;
    return acc;
  },
  {} as Record<WeaponId, WeaponDefinition>
);

export const OPTIC_OPTIONS: { id: OpticId; label: string; desc: string; adsMult: number; spreadMult: number; fovZoom: number }[] = [
  { id: 'iron', label: 'Iron Sights', desc: 'Fastest sight picture', adsMult: 1.08, spreadMult: 1.0, fovZoom: 0 },
  { id: 'red_dot', label: 'Red Dot', desc: 'Crisp reflex dot', adsMult: 1.0, spreadMult: 0.85, fovZoom: -4 },
  { id: 'holo', label: 'Holographic', desc: 'Wide reticle window', adsMult: 0.96, spreadMult: 0.8, fovZoom: -6 },
  { id: 'acog', label: '4x ACOG', desc: 'Magnified prism optic', adsMult: 0.82, spreadMult: 0.55, fovZoom: -20 },
];

export const MUZZLE_OPTIONS: { id: MuzzleId; label: string; desc: string; recoilMult: number; dmgMult: number; suppressed: boolean }[] = [
  { id: 'standard', label: 'Standard', desc: 'Factory barrel tip', recoilMult: 1.0, dmgMult: 1.0, suppressed: false },
  { id: 'suppressor', label: 'Suppressor', desc: 'Quiets report & flash', recoilMult: 0.88, dmgMult: 0.96, suppressed: true },
  { id: 'compensator', label: 'Compensator', desc: 'Cuts vertical climb', recoilMult: 0.72, dmgMult: 1.0, suppressed: false },
  { id: 'brake', label: 'Muzzle Brake', desc: 'Heavy recoil control', recoilMult: 0.62, dmgMult: 1.04, suppressed: false },
];

export const UNDERBARREL_OPTIONS: { id: UnderbarrelId; label: string; desc: string; recoilMult: number; adsMult: number; spreadMult: number }[] = [
  { id: 'none', label: 'None', desc: 'Clean handguard', recoilMult: 1.0, adsMult: 1.0, spreadMult: 1.0 },
  { id: 'vertical_grip', label: 'Vertical Grip', desc: 'Stabilizes sustained fire', recoilMult: 0.78, adsMult: 0.92, spreadMult: 0.9 },
  { id: 'angled_grip', label: 'Angled Grip', desc: 'Faster ADS transitions', recoilMult: 0.9, adsMult: 1.15, spreadMult: 0.94 },
  { id: 'laser', label: 'Tactical Laser', desc: 'Tighter hipfire beam', recoilMult: 0.95, adsMult: 1.0, spreadMult: 0.62 },
];

export const MAGAZINE_OPTIONS: { id: MagazineId; label: string; desc: string; capMult: number; reloadMult: number; adsMult: number }[] = [
  { id: 'standard', label: 'Standard Mag', desc: 'Factory capacity', capMult: 1.0, reloadMult: 1.0, adsMult: 1.0 },
  { id: 'extended', label: 'Extended Mag', desc: '+50% capacity', capMult: 1.5, reloadMult: 1.16, adsMult: 0.92 },
  { id: 'drum', label: 'Drum Mag', desc: '+100% capacity', capMult: 2.0, reloadMult: 1.38, adsMult: 0.78 },
];

export const FINISH_OPTIONS: { id: FinishId; label: string; primary: string; secondary: string; metalness: number; roughness: number }[] = [
  { id: 'factory', label: 'Factory', primary: '#2d3138', secondary: '#7a4b2a', metalness: 0.65, roughness: 0.42 },
  { id: 'matte_black', label: 'Matte Black', primary: '#1b1d21', secondary: '#24272d', metalness: 0.55, roughness: 0.52 },
  { id: 'desert_tan', label: 'Desert Tan', primary: '#a68d68', secondary: '#6b5a41', metalness: 0.25, roughness: 0.65 },
  { id: 'od_green', label: 'OD Green', primary: '#49543e', secondary: '#2c3326', metalness: 0.28, roughness: 0.62 },
  { id: 'crimson', label: 'Crimson', primary: '#8e2420', secondary: '#211c1c', metalness: 0.45, roughness: 0.42 },
  { id: 'brushed_steel', label: 'Steel', primary: '#9ca3ad', secondary: '#343942', metalness: 0.92, roughness: 0.26 },
  { id: 'gold', label: 'Gold Plate', primary: '#d4a644', secondary: '#22201d', metalness: 0.95, roughness: 0.2 },
];

export function defaultAttachments(): WeaponAttachments {
  return {
    optic: 'iron',
    muzzle: 'standard',
    underbarrel: 'none',
    magazine: 'standard',
    finish: 'factory',
  };
}

export function createInitialAttachmentsMap(): Record<WeaponId, WeaponAttachments> {
  return {
    ak47: { optic: 'red_dot', muzzle: 'standard', underbarrel: 'none', magazine: 'standard', finish: 'factory' },
    m4a1: { optic: 'holo', muzzle: 'suppressor', underbarrel: 'vertical_grip', magazine: 'standard', finish: 'matte_black' },
    mp5: defaultAttachments(),
    m870: defaultAttachments(),
    awp: { optic: 'acog', muzzle: 'brake', underbarrel: 'none', magazine: 'standard', finish: 'od_green' },
    deagle: { optic: 'iron', muzzle: 'standard', underbarrel: 'none', magazine: 'standard', finish: 'brushed_steel' },
    glock18: defaultAttachments(),
    pkm: defaultAttachments(),
    vector: { optic: 'red_dot', muzzle: 'compensator', underbarrel: 'angled_grip', magazine: 'extended', finish: 'matte_black' },
  };
}

export function computeWeaponStats(def: WeaponDefinition, att: WeaponAttachments): {
  stats: WeaponRuntimeStats;
  base: WeaponRuntimeStats;
  effectiveMag: number;
  effectiveReload: number;
  effectiveRecoilPitch: number;
  effectiveRecoilYaw: number;
  effectiveSpread: number;
  effectiveAdsSpread: number;
  effectiveDamage: number;
  effectiveAdsFov: number;
  effectiveAdsSpeed: number;
  isSuppressed: boolean;
  hasLaser: boolean;
} {
  const optic = OPTIC_OPTIONS.find((o) => o.id === att.optic) ?? OPTIC_OPTIONS[0];
  const muzzle = MUZZLE_OPTIONS.find((m) => m.id === att.muzzle) ?? MUZZLE_OPTIONS[0];
  const under = UNDERBARREL_OPTIONS.find((u) => u.id === att.underbarrel) ?? UNDERBARREL_OPTIONS[0];
  const mag = MAGAZINE_OPTIONS.find((m) => m.id === att.magazine) ?? MAGAZINE_OPTIONS[0];

  const effectiveMag =
    def.id === 'pkm' && att.magazine === 'extended'
      ? 150
      : Math.max(def.magSize, Math.round(def.magSize * mag.capMult));
  const effectiveReload = def.reloadTime * mag.reloadMult;
  const recoilMult = muzzle.recoilMult * under.recoilMult;
  const effectiveRecoilPitch = def.recoilPitch * recoilMult;
  const effectiveRecoilYaw = def.recoilYaw * recoilMult;
  const effectiveSpread = def.spread * under.spreadMult;
  const effectiveAdsSpread = def.adsSpread * optic.spreadMult;
  const effectiveDamage = def.damage * muzzle.dmgMult;
  const effectiveAdsFov = Math.max(18, def.adsFov + optic.fovZoom);
  const effectiveAdsSpeed = def.adsSpeed * optic.adsMult * under.adsMult * mag.adsMult;

  const baseDmgScore = Math.min(100, Math.round((def.damage * def.pellets) / 1.9));
  const baseRecoilScore = Math.max(10, Math.min(100, Math.round(100 - def.recoilPitch * 900)));
  const baseAdsScore = Math.max(15, Math.min(100, Math.round(def.adsSpeed * 5.8)));
  const baseCapScore = Math.min(100, Math.round(def.magSize * 1.1));
  const baseMobility = Math.max(20, Math.min(100, Math.round(def.adsSpeed * 5.5)));
  const baseRange = Math.min(100, Math.round(def.range / 2.6));

  return {
    base: {
      damage: baseDmgScore,
      recoilControl: baseRecoilScore,
      adsSpeed: baseAdsScore,
      capacity: baseCapScore,
      mobility: baseMobility,
      effectiveRange: baseRange,
    },
    stats: {
      damage: Math.min(100, Math.round((effectiveDamage * def.pellets) / 1.9)),
      recoilControl: Math.max(10, Math.min(100, Math.round(100 - effectiveRecoilPitch * 900))),
      adsSpeed: Math.max(15, Math.min(100, Math.round(effectiveAdsSpeed * 5.8))),
      capacity: Math.min(100, Math.round(effectiveMag * 1.1)),
      mobility: Math.max(20, Math.min(100, Math.round(effectiveAdsSpeed * 5.5))),
      effectiveRange: Math.min(100, Math.round((def.range * (optic.id === 'acog' ? 1.25 : 1)) / 2.6)),
    },
    effectiveMag,
    effectiveReload,
    effectiveRecoilPitch,
    effectiveRecoilYaw,
    effectiveSpread,
    effectiveAdsSpread,
    effectiveDamage,
    effectiveAdsFov,
    effectiveAdsSpeed,
    isSuppressed: muzzle.suppressed,
    hasLaser: att.underbarrel === 'laser',
  };
}
