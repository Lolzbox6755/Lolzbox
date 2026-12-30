import type {
  BackpackStyle,
  BodyCamMount,
  CharacterConfig,
  FaceStyle,
  GloveStyle,
  HeadsetStyle,
  HelmetStyle,
  VestStyle,
} from './types';

export const DEFAULT_CHARACTER: CharacterConfig = {
  helmet: 'fast_nvg',
  vest: 'jpc',
  face: 'goggles',
  headset: 'comtac',
  gloves: 'knuckle',
  backpack: 'assault',
  bodyCamEnabled: true,
  bodyCamMount: 'chest',
  shirtColor: '#3D4838',
  pantsColor: '#2B2F36',
  gearColor: '#5C503C',
  helmetColor: '#3A3E36',
  skinTone: '#D6A984',
};

export const TACTICAL_SWATCHES: { name: string; hex: string }[] = [
  { name: 'Midnight', hex: '#1E2126' },
  { name: 'Slate', hex: '#3A424D' },
  { name: 'Urban Grey', hex: '#636B75' },
  { name: 'Ranger Green', hex: '#3D4838' },
  { name: 'Olive Drab', hex: '#555B41' },
  { name: 'Coyote Tan', hex: '#8A7554' },
  { name: 'Desert Sand', hex: '#B59E7A' },
  { name: 'Navy', hex: '#26364E' },
  { name: 'Crimson', hex: '#7A2626' },
  { name: 'Maroon', hex: '#4F242C' },
  { name: 'Safety Orange', hex: '#C75614' },
  { name: 'Arctic White', hex: '#CFD4D9' },
];

export const SKIN_SWATCHES: { name: string; hex: string }[] = [
  { name: 'Fair', hex: '#E8C2A2' },
  { name: 'Warm', hex: '#D6A984' },
  { name: 'Olive', hex: '#B88762' },
  { name: 'Bronze', hex: '#8F6242' },
  { name: 'Deep', hex: '#5C3C28' },
];

export const HELMET_OPTIONS: { id: HelmetStyle; label: string }[] = [
  { id: 'none', label: 'None' },
  { id: 'mich', label: 'Ballistic MICH' },
  { id: 'fast_nvg', label: 'Ops-Core FAST' },
  { id: 'boonie', label: 'Tactical Boonie' },
  { id: 'altyn', label: 'Altyn Visor' },
];

export const VEST_OPTIONS: { id: VestStyle; label: string }[] = [
  { id: 'none', label: 'None' },
  { id: 'chest_rig', label: 'Chest Rig' },
  { id: 'jpc', label: 'Plate Carrier' },
  { id: 'heavy_eod', label: 'Heavy EOD' },
  { id: 'harness', label: 'Light Harness' },
];

export const FACE_OPTIONS: { id: FaceStyle; label: string }[] = [
  { id: 'none', label: 'None' },
  { id: 'goggles', label: 'Ballistic Goggles' },
  { id: 'aviators', label: 'Aviators' },
  { id: 'balaclava', label: 'Balaclava' },
  { id: 'gas_mask', label: 'Gas Mask' },
];

export const HEADSET_OPTIONS: { id: HeadsetStyle; label: string }[] = [
  { id: 'none', label: 'None' },
  { id: 'comtac', label: 'ComTac Over-Ear' },
  { id: 'earpiece', label: 'Dual-Comm' },
];

export const GLOVE_OPTIONS: { id: GloveStyle; label: string }[] = [
  { id: 'bare', label: 'Bare Hands' },
  { id: 'knuckle', label: 'Hard Knuckle' },
  { id: 'leather', label: 'Full Leather' },
];

export const BACKPACK_OPTIONS: { id: BackpackStyle; label: string }[] = [
  { id: 'assault', label: 'Assault Pack' },
  { id: 'duffel', label: 'Range Duffel' },
  { id: 'sling', label: 'Compact Sling' },
  { id: 'medical', label: 'Medic Ruck' },
];

export const BODYCAM_MOUNTS: { id: BodyCamMount; label: string }[] = [
  { id: 'chest', label: 'Center Chest' },
  { id: 'shoulder', label: 'Left Shoulder' },
  { id: 'helmet', label: 'Helmet Side' },
];
