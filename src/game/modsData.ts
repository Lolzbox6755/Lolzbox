import type { ModsState } from './types';

export interface ModDefinition {
  key: keyof ModsState;
  name: string;
  category: 'Broadcast' | 'Physics' | 'Weapons' | 'Gore' | 'Visuals' | 'AI';
  description: string;
  tag: string;
  accent: string;
}

export const DEFAULT_MODS: ModsState = {
  livestream: false,
  lowGravity: false,
  superKnockback: false,
  infiniteAmmo: false,
  rapidFire: false,
  explosiveRounds: false,
  megaGore: false,
  bigDummies: false,
  godMode: true,
  nightVision: false,
  killSlowMo: false,
  swarmMode: false,
};

export const MOD_LIST: ModDefinition[] = [
  {
    key: 'livestream',
    name: 'Live Stream Mode',
    category: 'Broadcast',
    description:
      'Turns gameplay into a live broadcast with a surging viewer counter, live scrolling chat that reacts to every kill, headshot, and explosion, plus donation alerts and likes.',
    tag: 'LIVE CHAT',
    accent: '#ef4444',
  },
  {
    key: 'explosiveRounds',
    name: 'Explosive Bullets',
    category: 'Weapons',
    description:
      'Every single round detonates on impact with a fiery blast, shockwave knockback, sparks, and instant ragdoll dismemberment.',
    tag: 'BLAST',
    accent: '#f97316',
  },
  {
    key: 'superKnockback',
    name: 'Ultra Knockback',
    category: 'Physics',
    description:
      'Amplifies weapon impulse 3.5x so shots launch dummies flying wildly across arenas and ramps.',
    tag: '3.5X FORCE',
    accent: '#eab308',
  },
  {
    key: 'lowGravity',
    name: 'Moon Gravity',
    category: 'Physics',
    description:
      'Drops gravity to 0.28x for soaring jumps, floating ragdolls, hanging blood arcs, and drifting brass casings.',
    tag: '0.28G',
    accent: '#38bdf8',
  },
  {
    key: 'infiniteAmmo',
    name: 'Infinite Ammo',
    category: 'Weapons',
    description:
      'Bottomless magazines with zero reload interruptions across all 20 guns including RPG-7 and Minigun.',
    tag: 'NO RELOAD',
    accent: '#10b981',
  },
  {
    key: 'rapidFire',
    name: 'Rapid Fire Overdrive',
    category: 'Weapons',
    description:
      'Doubles fire rate on every firearm for insane shred speed and maximum mayhem.',
    tag: '2X RPM',
    accent: '#f59e0b',
  },
  {
    key: 'megaGore',
    name: 'Blood Fountain',
    category: 'Gore',
    description:
      'Massively boosts blood spray volume, arterial spurt duration, and guarantees dismemberment on lethal hits.',
    tag: 'MAX GORE',
    accent: '#dc2626',
  },
  {
    key: 'bigDummies',
    name: 'Giant Ragdolls',
    category: 'AI',
    description:
      'Scales spawned dummies up to towering 1.45x boss silhouettes for hilarious heavy tumbles.',
    tag: '1.45X SIZE',
    accent: '#a855f7',
  },
  {
    key: 'godMode',
    name: 'Invincible Player',
    category: 'AI',
    description:
      'Blocks all incoming player damage completely so you can experiment freely without dying.',
    tag: 'GOD MODE',
    accent: '#22c55e',
  },
  {
    key: 'nightVision',
    name: 'NVG Night Vision',
    category: 'Visuals',
    description:
      'Applies tactical phosphor-green night-vision goggles with scanlines and boosted contrast overlay.',
    tag: 'OPTIC',
    accent: '#4ade80',
  },
  {
    key: 'killSlowMo',
    name: 'Kill-Cam Slow-Mo',
    category: 'Visuals',
    description:
      'Automatically triggers dramatic bullet-time for a split second whenever you land a headshot or blast kill.',
    tag: 'AUTO SLOW',
    accent: '#06b6d4',
  },
  {
    key: 'swarmMode',
    name: 'Dummy Swarm',
    category: 'AI',
    description:
      'Spawns extra crowds of reactive talking dummies on every map deploy for pure sandbox chaos.',
    tag: '2X CROWD',
    accent: '#ec4899',
  },
];

export const STREAM_USERS = [
  { name: 'RektPilot', color: '#38bdf8', badge: 'VIP' as const },
  { name: 'VexFPS', color: '#f97316' },
  { name: 'KairoLive', color: '#4ade80', badge: 'MOD' as const },
  { name: 'PixelBruiser', color: '#facc15' },
  { name: 'NovaClips', color: '#c084fc' },
  { name: 'BlazeTac', color: '#f87171', badge: 'DONO' as const },
  { name: 'EchoSandbox', color: '#2dd4bf' },
  { name: 'TacticalTimmy', color: '#fb923c' },
  { name: 'GoreLabYT', color: '#fb7185' },
  { name: 'ChillViewer99', color: '#94a3b8' },
  { name: 'FragHunter', color: '#a3e635' },
  { name: 'GhostOpsX', color: '#60a5fa' },
];

export const STREAM_CHAT_IDLE = [
  'YO this realism is insane',
  'open the bag and pull the RPG!!',
  'W stream fr',
  'try the AA-12 next bro',
  'that lighting looks crazy',
  'bro check the mods tab',
  'put on moon gravity!',
  'who else watching from school lol',
  'the ragdoll physics are so clean',
  'pull out the minigun!!',
];

export const STREAM_CHAT_KILL = [
  'OOOOOOOH CLEAN SHOT!!',
  'NO WAY LMAOOO',
  'RIP dummy 💀',
  'CLIP THAT CLIP THAT',
  'bro sent him flying',
  'SHEEEEESH',
  'chat he is locked in',
  'W aim W aim',
];

export const STREAM_CHAT_HEADSHOT = [
  'HEADSHOTTT!! 🎯',
  'MY BROTHER THAT WAS NASTY',
  'instant delete omg',
  'OHHHH THE CRUNCH SOUND',
  'clip that for tiktok rn',
  '1000 IQ flick',
];

export const STREAM_CHAT_EXPLOSION = [
  'KABOOOOOOM 🔥🔥🔥',
  'MY EARS LOLOL',
  'BRO BLEW UP THE WHOLE PLACE',
  'ABSOLUTE CINEMA',
  'W $50 dono: DO IT AGAIN',
  'the shockwave sent them to mars',
];

export const STREAM_CHAT_BAG = [
  'whats in the bag bro',
  'grab the Barrett .50!',
  'equip the revolver!',
  'RPG-7 TIME??',
  'SPAS-12 slaps so hard',
];
