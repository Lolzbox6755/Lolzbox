import * as THREE from 'three';
import { FINISH_OPTIONS } from './weaponsData';
import type { WeaponAttachments, WeaponId } from './types';

export interface BuiltWeaponModel {
  root: THREE.Group;
  magGroup: THREE.Group;
  boltGroup: THREE.Group;
  pumpGroup?: THREE.Group;
  muzzlePoint: THREE.Object3D;
  ejectPoint: THREE.Object3D;
  laserDotOrigin?: THREE.Object3D;
  opticEyeOffset: THREE.Vector3;
}

function makeMat(color: string, metalness: number, roughness: number, emissive = '#000000', emissiveIntensity = 0): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    metalness,
    roughness,
    emissive,
    emissiveIntensity,
    flatShading: true,
  });
}

function addPart(
  parent: THREE.Object3D,
  geo: THREE.BufferGeometry,
  mat: THREE.Material,
  x: number,
  y: number,
  z: number,
  rx = 0,
  ry = 0,
  rz = 0
): THREE.Mesh {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  if (rx || ry || rz) m.rotation.set(rx, ry, rz);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

/**
 * Builds a composite multi-part low-poly weapon facing -Z (downrange).
 * Origin is near the rear grip/receiver for clean viewmodel and preview framing.
 */
export function buildWeaponModel(weaponId: WeaponId, att: WeaponAttachments): BuiltWeaponModel {
  const finish = FINISH_OPTIONS.find((f) => f.id === att.finish) ?? FINISH_OPTIONS[0];
  const root = new THREE.Group();
  const magGroup = new THREE.Group();
  const boltGroup = new THREE.Group();
  let pumpGroup: THREE.Group | undefined;

  const metalMain = makeMat(finish.primary, finish.metalness, finish.roughness);
  const darkMetal = makeMat('#1d2026', 0.72, 0.36);
  const polymer = makeMat(finish.secondary, 0.14, 0.72);
  const wood = makeMat(finish.id === 'factory' ? '#7d4d2a' : finish.secondary, 0.08, 0.78);
  const rubber = makeMat('#14161a', 0.05, 0.88);
  const brass = makeMat('#c49c4b', 0.9, 0.28);

  let railY = 0.068;
  let barrelLen = 0.42;
  let barrelY = 0.025;
  let barrelZ = -0.34;
  let underZ = -0.26;
  let underY = -0.025;
  let opticZ = -0.05;
  let magOrigin = new THREE.Vector3(0, -0.055, -0.14);
  let ejectOrigin = new THREE.Vector3(0.036, 0.036, -0.06);
  let opticEyeY = 0.095;

  if (weaponId === 'ak47') {
    // Receiver
    addPart(root, new THREE.BoxGeometry(0.056, 0.088, 0.31), metalMain, 0, 0.015, -0.08);
    addPart(root, new THREE.BoxGeometry(0.052, 0.028, 0.28), darkMetal, 0, 0.062, -0.075);
    // Wooden stock
    addPart(root, new THREE.BoxGeometry(0.044, 0.072, 0.25), wood, 0, -0.008, 0.18, 0.09, 0, 0);
    addPart(root, new THREE.BoxGeometry(0.046, 0.092, 0.02), rubber, 0, -0.02, 0.305);
    // Grip
    addPart(root, new THREE.BoxGeometry(0.036, 0.125, 0.054), wood, 0, -0.088, 0.03, 0.28, 0, 0);
    // Handguard
    addPart(root, new THREE.BoxGeometry(0.058, 0.055, 0.19), wood, 0, 0.01, -0.3);
    addPart(root, new THREE.BoxGeometry(0.048, 0.036, 0.16), wood, 0, 0.052, -0.29);
    // Gas tube & barrel
    addPart(root, new THREE.CylinderGeometry(0.012, 0.012, 0.22, 8), darkMetal, 0, 0.056, -0.39, Math.PI / 2);
    addPart(root, new THREE.CylinderGeometry(0.011, 0.012, 0.42, 8), darkMetal, 0, 0.024, -0.45, Math.PI / 2);
    // Front sight tower
    addPart(root, new THREE.BoxGeometry(0.02, 0.072, 0.028), darkMetal, 0, 0.046, -0.58);
    // Curved banana magazine
    magOrigin.set(0, -0.045, -0.155);
    addPart(magGroup, new THREE.BoxGeometry(0.038, 0.11, 0.068), polymer, 0, -0.05, 0, -0.18);
    addPart(magGroup, new THREE.BoxGeometry(0.036, 0.12, 0.064), polymer, 0, -0.145, -0.035, -0.42);
    // Charging handle (bolt)
    addPart(boltGroup, new THREE.BoxGeometry(0.012, 0.022, 0.11), brass, 0.032, 0.036, -0.06);
    addPart(boltGroup, new THREE.CylinderGeometry(0.008, 0.008, 0.026, 6), darkMetal, 0.044, 0.036, -0.09, 0, 0, Math.PI / 2);
    railY = 0.08;
    barrelLen = 0.42;
    barrelY = 0.024;
    barrelZ = -0.66;
    underZ = -0.31;
    underY = -0.026;
    opticZ = -0.06;
    opticEyeY = 0.112;
  } else if (weaponId === 'm4a1') {
    // Upper + lower receiver
    addPart(root, new THREE.BoxGeometry(0.054, 0.076, 0.28), metalMain, 0, 0.02, -0.08);
    addPart(root, new THREE.BoxGeometry(0.044, 0.022, 0.26), darkMetal, 0, 0.064, -0.08);
    // Buffer tube + crane stock
    addPart(root, new THREE.CylinderGeometry(0.018, 0.018, 0.2, 8), darkMetal, 0, 0.026, 0.14, Math.PI / 2);
    addPart(root, new THREE.BoxGeometry(0.042, 0.098, 0.12), polymer, 0, 0.006, 0.23);
    addPart(root, new THREE.BoxGeometry(0.044, 0.104, 0.02), rubber, 0, 0.004, 0.292);
    // Grip
    addPart(root, new THREE.BoxGeometry(0.034, 0.115, 0.048), polymer, 0, -0.076, 0.025, 0.26);
    // Quad rail handguard
    addPart(root, new THREE.BoxGeometry(0.056, 0.062, 0.26), darkMetal, 0, 0.025, -0.33);
    // Barrel
    addPart(root, new THREE.CylinderGeometry(0.011, 0.012, 0.34, 8), darkMetal, 0, 0.026, -0.49, Math.PI / 2);
    addPart(root, new THREE.BoxGeometry(0.018, 0.066, 0.022), darkMetal, 0, 0.048, -0.52);
    // Magazine
    magOrigin.set(0, -0.04, -0.14);
    addPart(magGroup, new THREE.BoxGeometry(0.034, 0.19, 0.066), darkMetal, 0, -0.08, -0.006, -0.08);
    // Bolt
    addPart(boltGroup, new THREE.BoxGeometry(0.01, 0.022, 0.09), brass, 0.03, 0.035, -0.08);
    addPart(boltGroup, new THREE.BoxGeometry(0.044, 0.014, 0.024), darkMetal, 0, 0.058, 0.055);
    railY = 0.078;
    barrelY = 0.026;
    barrelZ = -0.66;
    underZ = -0.32;
    underY = -0.018;
    opticZ = -0.07;
    opticEyeY = 0.11;
  } else if (weaponId === 'mp5') {
    addPart(root, new THREE.BoxGeometry(0.048, 0.072, 0.28), metalMain, 0, 0.015, -0.08);
    // Retractable stock rails
    addPart(root, new THREE.BoxGeometry(0.008, 0.012, 0.22), darkMetal, -0.026, 0.012, 0.14);
    addPart(root, new THREE.BoxGeometry(0.008, 0.012, 0.22), darkMetal, 0.026, 0.012, 0.14);
    addPart(root, new THREE.BoxGeometry(0.052, 0.088, 0.026), rubber, 0, 0.002, 0.255);
    // Grip
    addPart(root, new THREE.BoxGeometry(0.034, 0.11, 0.048), polymer, 0, -0.074, 0.02, 0.26);
    // Handguard
    addPart(root, new THREE.CylinderGeometry(0.028, 0.024, 0.19, 8), polymer, 0, 0.012, -0.29, Math.PI / 2);
    addPart(root, new THREE.CylinderGeometry(0.01, 0.01, 0.18, 8), darkMetal, 0, 0.024, -0.4, Math.PI / 2);
    // Mag
    magOrigin.set(0, -0.04, -0.14);
    addPart(magGroup, new THREE.BoxGeometry(0.026, 0.18, 0.048), darkMetal, 0, -0.08, -0.02, -0.2);
    addPart(boltGroup, new THREE.CylinderGeometry(0.009, 0.009, 0.03, 6), darkMetal, -0.03, 0.042, -0.24, 0, 0, Math.PI / 2);
    railY = 0.058;
    barrelY = 0.024;
    barrelZ = -0.49;
    underZ = -0.28;
    underY = -0.022;
    opticZ = -0.07;
    opticEyeY = 0.095;
  } else if (weaponId === 'm870') {
    addPart(root, new THREE.BoxGeometry(0.054, 0.074, 0.26), metalMain, 0, 0.018, -0.08);
    // Wood stock
    addPart(root, new THREE.BoxGeometry(0.044, 0.078, 0.28), wood, 0, -0.02, 0.18, 0.18);
    addPart(root, new THREE.BoxGeometry(0.046, 0.098, 0.022), rubber, 0, -0.044, 0.315);
    // Heavy barrel + mag tube
    addPart(root, new THREE.CylinderGeometry(0.015, 0.016, 0.54, 8), darkMetal, 0, 0.032, -0.44, Math.PI / 2);
    addPart(root, new THREE.CylinderGeometry(0.014, 0.014, 0.44, 8), darkMetal, 0, -0.002, -0.39, Math.PI / 2);
    // Pump forend
    pumpGroup = new THREE.Group();
    pumpGroup.position.set(0, -0.004, -0.34);
    addPart(pumpGroup, new THREE.BoxGeometry(0.058, 0.056, 0.2), wood, 0, 0, 0);
    root.add(pumpGroup);
    // Shell tube dummy magGroup
    magOrigin.set(0, -0.015, -0.2);
    addPart(magGroup, new THREE.CylinderGeometry(0.011, 0.011, 0.065, 6), makeMat('#a82020', 0.2, 0.6), 0, -0.02, 0, Math.PI / 2);
    addPart(boltGroup, new THREE.BoxGeometry(0.012, 0.026, 0.095), brass, 0.03, 0.025, -0.06);
    railY = 0.06;
    barrelY = 0.032;
    barrelZ = -0.71;
    underZ = -0.35;
    underY = -0.036;
    opticZ = -0.05;
    opticEyeY = 0.094;
  } else if (weaponId === 'awp') {
    // Classic bull-chassis sniper
    addPart(root, new THREE.BoxGeometry(0.052, 0.072, 0.44), metalMain, 0, 0.005, -0.1);
    addPart(root, new THREE.BoxGeometry(0.05, 0.074, 0.28), polymer, 0, 0.002, 0.22);
    addPart(root, new THREE.BoxGeometry(0.044, 0.092, 0.022), rubber, 0, -0.008, 0.36);
    addPart(root, new THREE.BoxGeometry(0.04, 0.032, 0.14), polymer, 0, 0.048, 0.24); // cheek rest
    // Receiver + fluted barrel
    addPart(root, new THREE.CylinderGeometry(0.022, 0.022, 0.26, 8), darkMetal, 0, 0.042, -0.1);
    addPart(root, new THREE.CylinderGeometry(0.012, 0.017, 0.68, 8), darkMetal, 0, 0.042, -0.56, Math.PI / 2);
    // Bipod legs folded
    addPart(root, new THREE.CylinderGeometry(0.007, 0.007, 0.24, 6), darkMetal, -0.032, -0.028, -0.36, Math.PI / 2);
    addPart(root, new THREE.CylinderGeometry(0.007, 0.007, 0.24, 6), darkMetal, 0.032, -0.028, -0.36, Math.PI / 2);
    // Mag
    magOrigin.set(0, -0.045, -0.12);
    addPart(magGroup, new THREE.BoxGeometry(0.032, 0.11, 0.088), darkMetal, 0, -0.04, 0);
    // Bolt handle
    addPart(boltGroup, new THREE.CylinderGeometry(0.008, 0.008, 0.06, 6), darkMetal, 0.042, 0.045, 0.0, 0, 0, Math.PI / 2);
    addPart(boltGroup, new THREE.SphereGeometry(0.014, 8, 6), darkMetal, 0.072, 0.045, 0.0);
    railY = 0.072;
    barrelY = 0.042;
    barrelZ = -0.9;
    underZ = -0.38;
    underY = -0.03;
    opticZ = -0.08;
    opticEyeY = 0.118;
  } else if (weaponId === 'deagle') {
    // Heavy triangular-slide handgun
    addPart(root, new THREE.BoxGeometry(0.042, 0.056, 0.24), metalMain, 0, 0.032, -0.1);
    addPart(root, new THREE.BoxGeometry(0.036, 0.024, 0.22), darkMetal, 0, -0.002, -0.09);
    // Thick grip
    addPart(root, new THREE.BoxGeometry(0.04, 0.125, 0.062), polymer, 0, -0.068, 0.005, 0.24);
    magOrigin.set(0, -0.05, 0.005);
    addPart(magGroup, new THREE.BoxGeometry(0.032, 0.115, 0.048), darkMetal, 0, -0.045, 0, 0.24);
    addPart(boltGroup, new THREE.BoxGeometry(0.044, 0.042, 0.12), metalMain, 0, 0.042, -0.05);
    railY = 0.064;
    barrelY = 0.038;
    barrelZ = -0.225;
    ejectOrigin.set(0.025, 0.055, -0.07);
    opticZ = -0.08;
    opticEyeY = 0.092;
  } else if (weaponId === 'glock18') {
    addPart(root, new THREE.BoxGeometry(0.032, 0.04, 0.2), metalMain, 0, 0.028, -0.07);
    addPart(root, new THREE.BoxGeometry(0.031, 0.022, 0.19), polymer, 0, -0.002, -0.065);
    addPart(root, new THREE.BoxGeometry(0.031, 0.115, 0.052), polymer, 0, -0.062, 0.01, 0.24);
    magOrigin.set(0, -0.045, 0.01);
    addPart(magGroup, new THREE.BoxGeometry(0.024, 0.12, 0.042), darkMetal, 0, -0.045, 0, 0.24);
    addPart(boltGroup, new THREE.BoxGeometry(0.034, 0.032, 0.16), darkMetal, 0, 0.032, -0.05);
    railY = 0.05;
    barrelY = 0.032;
    barrelZ = -0.175;
    ejectOrigin.set(0.02, 0.042, -0.05);
    opticZ = -0.06;
    opticEyeY = 0.078;
  } else if (weaponId === 'pkm') {
    // Heavy LMG
    addPart(root, new THREE.BoxGeometry(0.068, 0.096, 0.34), metalMain, 0, 0.022, -0.1);
    addPart(root, new THREE.BoxGeometry(0.052, 0.088, 0.28), wood, 0, -0.005, 0.2, 0.08);
    addPart(root, new THREE.BoxGeometry(0.036, 0.12, 0.054), polymer, 0, -0.088, 0.035, 0.26);
    addPart(root, new THREE.CylinderGeometry(0.015, 0.016, 0.56, 8), darkMetal, 0, 0.032, -0.52, Math.PI / 2);
    addPart(root, new THREE.BoxGeometry(0.02, 0.07, 0.024), darkMetal, 0, 0.06, -0.74);
    // Carry handle
    addPart(root, new THREE.BoxGeometry(0.014, 0.042, 0.014), darkMetal, 0.026, 0.095, -0.26);
    addPart(root, new THREE.BoxGeometry(0.018, 0.018, 0.11), polymer, 0.026, 0.115, -0.26);
    // Ammo box
    magOrigin.set(0, -0.065, -0.16);
    addPart(magGroup, new THREE.BoxGeometry(0.11, 0.145, 0.13), makeMat('#3f4f38', 0.25, 0.65), 0, -0.065, 0);
    addPart(magGroup, new THREE.BoxGeometry(0.028, 0.05, 0.085), brass, 0.052, 0.02, 0);
    addPart(boltGroup, new THREE.BoxGeometry(0.018, 0.024, 0.09), brass, 0.042, 0.036, -0.08);
    railY = 0.078;
    barrelY = 0.032;
    barrelZ = -0.8;
    underZ = -0.34;
    underY = -0.035;
    opticZ = -0.06;
    opticEyeY = 0.112;
  } else if (weaponId === 'scarh') {
    const tan = makeMat(finish.id === 'factory' ? '#c2a67a' : finish.primary, 0.25, 0.62);
    addPart(root, new THREE.BoxGeometry(0.056, 0.088, 0.34), tan, 0, 0.02, -0.1);
    addPart(root, new THREE.BoxGeometry(0.048, 0.02, 0.44), darkMetal, 0, 0.07, -0.14);
    addPart(root, new THREE.BoxGeometry(0.048, 0.095, 0.22), tan, 0, 0.01, 0.18);
    addPart(root, new THREE.BoxGeometry(0.05, 0.105, 0.024), rubber, 0, 0.008, 0.295);
    addPart(root, new THREE.BoxGeometry(0.034, 0.12, 0.05), polymer, 0, -0.08, 0.02, 0.26);
    addPart(root, new THREE.BoxGeometry(0.052, 0.068, 0.22), tan, 0, 0.022, -0.36);
    addPart(root, new THREE.CylinderGeometry(0.013, 0.014, 0.36, 8), darkMetal, 0, 0.028, -0.53, Math.PI / 2);
    magOrigin.set(0, -0.045, -0.16);
    addPart(magGroup, new THREE.BoxGeometry(0.038, 0.18, 0.076), darkMetal, 0, -0.075, 0);
    addPart(boltGroup, new THREE.BoxGeometry(0.014, 0.02, 0.08), darkMetal, 0.036, 0.044, -0.14);
    railY = 0.082;
    barrelY = 0.028;
    barrelZ = -0.71;
    underZ = -0.34;
    underY = -0.018;
    opticZ = -0.07;
    opticEyeY = 0.114;
  } else if (weaponId === 'famas') {
    addPart(root, new THREE.BoxGeometry(0.052, 0.092, 0.38), polymer, 0, 0.01, -0.04);
    // Tall iconic carry handle bridge
    addPart(root, new THREE.BoxGeometry(0.034, 0.022, 0.26), polymer, 0, 0.095, -0.07);
    addPart(root, new THREE.BoxGeometry(0.028, 0.045, 0.034), polymer, 0, 0.07, 0.045);
    addPart(root, new THREE.BoxGeometry(0.028, 0.045, 0.034), polymer, 0, 0.07, -0.185);
    addPart(root, new THREE.BoxGeometry(0.034, 0.115, 0.05), polymer, 0, -0.078, -0.04, 0.24);
    addPart(root, new THREE.CylinderGeometry(0.011, 0.012, 0.34, 8), darkMetal, 0, 0.026, -0.38, Math.PI / 2);
    // Rear bullpup magazine
    magOrigin.set(0, -0.05, 0.1);
    addPart(magGroup, new THREE.BoxGeometry(0.032, 0.18, 0.064), darkMetal, 0, -0.08, 0);
    addPart(boltGroup, new THREE.BoxGeometry(0.014, 0.032, 0.038), darkMetal, 0, 0.074, -0.07);
    railY = 0.108;
    barrelY = 0.026;
    barrelZ = -0.55;
    underZ = -0.26;
    underY = -0.032;
    opticZ = -0.07;
    opticEyeY = 0.136;
  } else if (weaponId === 'p90') {
    addPart(root, new THREE.BoxGeometry(0.062, 0.11, 0.38), polymer, 0, 0.0, -0.06);
    addPart(root, new THREE.BoxGeometry(0.058, 0.075, 0.18), polymer, 0, -0.02, 0.16);
    addPart(root, new THREE.BoxGeometry(0.062, 0.095, 0.022), rubber, 0, -0.015, 0.255);
    addPart(root, new THREE.CylinderGeometry(0.011, 0.011, 0.18, 8), darkMetal, 0, 0.022, -0.29, Math.PI / 2);
    // Signature top-mounted horizontal clear mag
    magOrigin.set(0, 0.066, -0.06);
    addPart(magGroup, new THREE.BoxGeometry(0.05, 0.026, 0.27), makeMat('#3f4852', 0.35, 0.38), 0, 0, 0);
    addPart(boltGroup, new THREE.BoxGeometry(0.012, 0.018, 0.05), brass, 0.036, 0.022, -0.15);
    railY = 0.088;
    barrelY = 0.022;
    barrelZ = -0.38;
    opticZ = -0.12;
    opticEyeY = 0.118;
  } else if (weaponId === 'ump45') {
    addPart(root, new THREE.BoxGeometry(0.054, 0.084, 0.3), metalMain, 0, 0.02, -0.09);
    addPart(root, new THREE.BoxGeometry(0.024, 0.016, 0.24), polymer, 0, 0.042, 0.16);
    addPart(root, new THREE.BoxGeometry(0.024, 0.016, 0.24), polymer, 0, -0.025, 0.16, 0.18);
    addPart(root, new THREE.BoxGeometry(0.038, 0.098, 0.028), rubber, 0, 0.008, 0.27);
    addPart(root, new THREE.BoxGeometry(0.034, 0.115, 0.048), polymer, 0, -0.075, 0.02, 0.24);
    addPart(root, new THREE.CylinderGeometry(0.013, 0.013, 0.22, 8), darkMetal, 0, 0.022, -0.34, Math.PI / 2);
    magOrigin.set(0, -0.055, -0.155);
    addPart(magGroup, new THREE.BoxGeometry(0.032, 0.22, 0.05), polymer, 0, -0.095, 0);
    addPart(boltGroup, new THREE.BoxGeometry(0.012, 0.02, 0.06), darkMetal, -0.032, 0.045, -0.2);
    railY = 0.066;
    barrelY = 0.022;
    barrelZ = -0.45;
    underZ = -0.25;
    underY = -0.024;
    opticZ = -0.07;
    opticEyeY = 0.102;
  } else if (weaponId === 'spas12') {
    addPart(root, new THREE.BoxGeometry(0.058, 0.078, 0.3), metalMain, 0, 0.018, -0.09);
    // Folding skeletal stock bar + shoulder hook
    addPart(root, new THREE.BoxGeometry(0.032, 0.02, 0.26), darkMetal, 0, 0.025, 0.18);
    addPart(root, new THREE.BoxGeometry(0.042, 0.095, 0.024), darkMetal, 0, -0.01, 0.3);
    addPart(root, new THREE.BoxGeometry(0.036, 0.118, 0.05), polymer, 0, -0.08, 0.02, 0.26);
    // Iconic ventilated barrel heat shield + twin tube
    addPart(root, new THREE.BoxGeometry(0.054, 0.048, 0.42), darkMetal, 0, 0.036, -0.42);
    addPart(root, new THREE.CylinderGeometry(0.015, 0.016, 0.56, 8), darkMetal, 0, 0.028, -0.49, Math.PI / 2);
    addPart(root, new THREE.CylinderGeometry(0.015, 0.015, 0.48, 8), darkMetal, 0, -0.008, -0.44, Math.PI / 2);
    addPart(magGroup, new THREE.CylinderGeometry(0.011, 0.011, 0.06, 6), makeMat('#b91c1c', 0.2, 0.5), 0, -0.01, -0.2, Math.PI / 2);
    addPart(boltGroup, new THREE.BoxGeometry(0.012, 0.024, 0.09), brass, 0.034, 0.026, -0.06);
    railY = 0.062;
    barrelY = 0.028;
    barrelZ = -0.77;
    opticZ = -0.06;
    opticEyeY = 0.098;
  } else if (weaponId === 'aa12') {
    // Bulky blocky white/black full-auto drum shotgun
    addPart(root, new THREE.BoxGeometry(0.066, 0.105, 0.52), polymer, 0, 0.015, -0.04);
    addPart(root, new THREE.BoxGeometry(0.068, 0.112, 0.028), rubber, 0, 0.015, 0.23);
    addPart(root, new THREE.BoxGeometry(0.036, 0.125, 0.052), polymer, 0, -0.088, 0.02, 0.22);
    addPart(root, new THREE.CylinderGeometry(0.018, 0.019, 0.34, 10), darkMetal, 0, 0.032, -0.45, Math.PI / 2);
    // Signature huge 20-shell drum mag!
    magOrigin.set(0, -0.085, -0.15);
    addPart(magGroup, new THREE.CylinderGeometry(0.092, 0.092, 0.072, 16), darkMetal, 0, -0.06, 0, Math.PI / 2);
    addPart(magGroup, new THREE.CylinderGeometry(0.076, 0.076, 0.078, 16), makeMat('#2d3542', 0.35, 0.55), 0, -0.06, 0, Math.PI / 2);
    addPart(boltGroup, new THREE.BoxGeometry(0.012, 0.022, 0.08), brass, 0.038, 0.038, -0.08);
    railY = 0.072;
    barrelY = 0.032;
    barrelZ = -0.62;
    underZ = -0.34;
    underY = -0.038;
    opticZ = -0.06;
    opticEyeY = 0.108;
  } else if (weaponId === 'm82') {
    // Massive Barrett .50 BMG anti-materiel rifle
    addPart(root, new THREE.BoxGeometry(0.068, 0.098, 0.52), metalMain, 0, 0.018, -0.08);
    addPart(root, new THREE.BoxGeometry(0.062, 0.102, 0.24), darkMetal, 0, 0.012, 0.28);
    addPart(root, new THREE.BoxGeometry(0.064, 0.12, 0.028), rubber, 0, 0.008, 0.41);
    addPart(root, new THREE.BoxGeometry(0.036, 0.125, 0.052), polymer, 0, -0.085, 0.06, 0.24);
    // Huge fluted barrel + arrowhead tank muzzle brake
    addPart(root, new THREE.CylinderGeometry(0.02, 0.024, 0.78, 10), darkMetal, 0, 0.032, -0.68, Math.PI / 2);
    addPart(root, new THREE.BoxGeometry(0.064, 0.044, 0.13), darkMetal, 0, 0.032, -1.08);
    // Big 10-round .50 mag
    magOrigin.set(0, -0.055, -0.14);
    addPart(magGroup, new THREE.BoxGeometry(0.048, 0.19, 0.13), darkMetal, 0, -0.08, 0);
    addPart(boltGroup, new THREE.CylinderGeometry(0.01, 0.01, 0.06, 6), darkMetal, 0.045, 0.035, 0.02, 0, 0, Math.PI / 2);
    railY = 0.072;
    barrelY = 0.032;
    barrelZ = -1.14;
    opticZ = -0.08;
    opticEyeY = 0.12;
  } else if (weaponId === 'm1911') {
    const steel = makeMat(finish.id === 'factory' ? '#a5acb6' : finish.primary, 0.88, 0.28);
    addPart(root, new THREE.BoxGeometry(0.032, 0.042, 0.22), steel, 0, 0.03, -0.08);
    addPart(root, new THREE.BoxGeometry(0.03, 0.02, 0.2), darkMetal, 0, 0.0, -0.075);
    addPart(root, new THREE.BoxGeometry(0.032, 0.118, 0.052), wood, 0, -0.062, 0.008, 0.22);
    magOrigin.set(0, -0.046, 0.008);
    addPart(magGroup, new THREE.BoxGeometry(0.022, 0.115, 0.042), darkMetal, 0, -0.045, 0, 0.22);
    addPart(boltGroup, new THREE.BoxGeometry(0.034, 0.034, 0.15), steel, 0, 0.034, -0.05);
    railY = 0.054;
    barrelY = 0.034;
    barrelZ = -0.195;
    ejectOrigin.set(0.02, 0.044, -0.055);
    opticZ = -0.06;
    opticEyeY = 0.082;
  } else if (weaponId === 'revolver') {
    const chrome = makeMat(finish.id === 'factory' ? '#d4d8de' : finish.primary, 0.96, 0.18);
    addPart(root, new THREE.BoxGeometry(0.038, 0.062, 0.11), chrome, 0, 0.022, -0.03);
    addPart(root, new THREE.CylinderGeometry(0.028, 0.028, 0.062, 10), darkMetal, 0, 0.028, -0.052, Math.PI / 2);
    // Long ventilated magnum barrel
    addPart(root, new THREE.BoxGeometry(0.026, 0.044, 0.22), chrome, 0, 0.034, -0.19);
    // Curved walnut grip
    addPart(root, new THREE.BoxGeometry(0.032, 0.115, 0.054), wood, 0, -0.065, 0.032, 0.38);
    magOrigin.set(0, 0.028, -0.052);
    addPart(boltGroup, new THREE.BoxGeometry(0.012, 0.024, 0.024), darkMetal, 0, 0.058, 0.022, -0.5);
    railY = 0.06;
    barrelY = 0.04;
    barrelZ = -0.3;
    opticZ = -0.1;
    opticEyeY = 0.092;
  } else if (weaponId === 'minigun') {
    // Iconic 6-barrel rotary M134 Minigun!
    addPart(root, new THREE.CylinderGeometry(0.068, 0.072, 0.32, 10), darkMetal, 0, 0.018, -0.12, Math.PI / 2);
    addPart(root, new THREE.BoxGeometry(0.11, 0.08, 0.04), darkMetal, 0, 0.09, -0.16);
    addPart(root, new THREE.BoxGeometry(0.032, 0.018, 0.18), rubber, 0, 0.12, -0.16, 0, Math.PI / 2); // chainsaw top handle
    // 6 rotary barrels arranged around ring
    for (let b = 0; b < 6; b++) {
      const ang = (b / 6) * Math.PI * 2;
      addPart(
        boltGroup,
        new THREE.CylinderGeometry(0.012, 0.012, 0.62, 6),
        metalMain,
        Math.cos(ang) * 0.038,
        0.018 + Math.sin(ang) * 0.038,
        -0.56,
        Math.PI / 2
      );
    }
    addPart(boltGroup, new THREE.CylinderGeometry(0.056, 0.056, 0.024, 12), darkMetal, 0, 0.018, -0.78, Math.PI / 2);
    addPart(boltGroup, new THREE.CylinderGeometry(0.056, 0.056, 0.024, 12), darkMetal, 0, 0.018, -0.52, Math.PI / 2);
    // Huge underslung ammo drum
    magOrigin.set(0, -0.1, -0.12);
    addPart(magGroup, new THREE.BoxGeometry(0.14, 0.15, 0.18), makeMat('#3a4834', 0.3, 0.65), 0, -0.04, 0);
    railY = 0.12;
    barrelY = 0.018;
    barrelZ = -0.88;
    opticZ = -0.1;
    opticEyeY = 0.14;
  } else if (weaponId === 'rpg7') {
    // Classic shoulder-fired RPG-7 rocket launcher with tapered olive warhead!
    const tubeMat = makeMat(finish.id === 'factory' ? '#4f5d42' : finish.primary, 0.3, 0.64);
    addPart(root, new THREE.CylinderGeometry(0.038, 0.038, 0.96, 10), tubeMat, 0, 0.04, -0.02, Math.PI / 2);
    addPart(root, new THREE.CylinderGeometry(0.052, 0.04, 0.18, 10), darkMetal, 0, 0.04, 0.48, Math.PI / 2); // rear exhaust flare
    addPart(root, new THREE.BoxGeometry(0.082, 0.082, 0.24), wood, 0, 0.04, 0.08); // wood heat guard
    addPart(root, new THREE.BoxGeometry(0.034, 0.13, 0.052), polymer, 0, -0.04, -0.22, 0.22); // front grip
    addPart(root, new THREE.BoxGeometry(0.034, 0.12, 0.052), polymer, 0, -0.04, -0.42, 0.14); // rear handle
    // Loaded green PG-7V warhead nose cone sticking out the front
    magOrigin.set(0, 0.04, -0.58);
    addPart(magGroup, new THREE.CylinderGeometry(0.022, 0.058, 0.16, 10), tubeMat, 0, 0, -0.05, Math.PI / 2);
    addPart(magGroup, new THREE.CylinderGeometry(0.058, 0.024, 0.16, 10), tubeMat, 0, 0, -0.2, Math.PI / 2);
    addPart(magGroup, new THREE.CylinderGeometry(0.012, 0.022, 0.09, 8), darkMetal, 0, 0, -0.32, Math.PI / 2);
    railY = 0.095;
    barrelY = 0.04;
    barrelZ = -0.88;
    opticZ = -0.2;
    opticEyeY = 0.125;
  } else {
    // Vector .45
    addPart(root, new THREE.BoxGeometry(0.052, 0.082, 0.26), metalMain, 0, 0.02, -0.07);
    addPart(root, new THREE.BoxGeometry(0.05, 0.125, 0.092), polymer, 0, -0.052, -0.18, 0.14);
    addPart(root, new THREE.BoxGeometry(0.034, 0.016, 0.22), darkMetal, 0, 0.025, 0.15);
    addPart(root, new THREE.BoxGeometry(0.044, 0.096, 0.026), rubber, 0, 0.008, 0.26);
    addPart(root, new THREE.BoxGeometry(0.034, 0.115, 0.048), polymer, 0, -0.072, 0.015, 0.22);
    addPart(root, new THREE.CylinderGeometry(0.016, 0.016, 0.16, 8), darkMetal, 0, 0.018, -0.26, Math.PI / 2);
    magOrigin.set(0, -0.065, -0.195);
    addPart(magGroup, new THREE.BoxGeometry(0.03, 0.21, 0.052), darkMetal, 0, -0.085, 0, -0.22);
    addPart(boltGroup, new THREE.BoxGeometry(0.012, 0.02, 0.07), brass, 0.03, 0.03, -0.08);
    railY = 0.068;
    barrelY = 0.018;
    barrelZ = -0.34;
    underZ = -0.22;
    underY = -0.048;
    opticZ = -0.07;
    opticEyeY = 0.104;
  }

  // Extended / Drum magazine attachments
  if (att.magazine === 'extended' && weaponId !== 'm870') {
    addPart(magGroup, new THREE.BoxGeometry(0.036, 0.11, 0.056), polymer, 0, -0.21, -0.045, -0.2);
  } else if (att.magazine === 'drum' && weaponId !== 'm870' && weaponId !== 'awp' && weaponId !== 'pkm') {
    addPart(magGroup, new THREE.CylinderGeometry(0.068, 0.068, 0.062, 12), darkMetal, 0, -0.12, -0.01, Math.PI / 2);
    addPart(magGroup, new THREE.CylinderGeometry(0.058, 0.058, 0.068, 12), makeMat('#2f3540', 0.4, 0.5), 0, -0.12, -0.01, Math.PI / 2);
  }

  magGroup.position.copy(magOrigin);
  root.add(magGroup);
  root.add(boltGroup);

  // Optic attachment
  if (att.optic === 'red_dot') {
    addPart(root, new THREE.BoxGeometry(0.036, 0.014, 0.058), darkMetal, 0, railY + 0.004, opticZ);
    addPart(root, new THREE.BoxGeometry(0.034, 0.036, 0.008), darkMetal, 0, railY + 0.028, opticZ - 0.02);
    const lensMat = new THREE.MeshBasicMaterial({ color: '#6ee7b7', transparent: true, opacity: 0.18, side: THREE.DoubleSide });
    addPart(root, new THREE.PlaneGeometry(0.026, 0.024), lensMat, 0, railY + 0.028, opticZ - 0.019);
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.0032, 6, 6), new THREE.MeshBasicMaterial({ color: '#ff3b30' }));
    dot.position.set(0, railY + 0.028, opticZ - 0.018);
    root.add(dot);
    opticEyeY = railY + 0.028;
  } else if (att.optic === 'holo') {
    addPart(root, new THREE.BoxGeometry(0.044, 0.016, 0.072), darkMetal, 0, railY + 0.005, opticZ);
    addPart(root, new THREE.BoxGeometry(0.046, 0.044, 0.044), darkMetal, 0, railY + 0.032, opticZ - 0.008);
    const win = new THREE.MeshBasicMaterial({ color: '#93c5fd', transparent: true, opacity: 0.2, side: THREE.DoubleSide });
    addPart(root, new THREE.PlaneGeometry(0.034, 0.03), win, 0, railY + 0.032, opticZ + 0.016);
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.0055, 0.0075, 16), new THREE.MeshBasicMaterial({ color: '#ff3b30', side: THREE.DoubleSide }));
    ring.position.set(0, railY + 0.032, opticZ + 0.017);
    root.add(ring);
    opticEyeY = railY + 0.032;
  } else if (att.optic === 'acog') {
    addPart(root, new THREE.BoxGeometry(0.032, 0.018, 0.11), darkMetal, 0, railY + 0.006, opticZ);
    addPart(root, new THREE.CylinderGeometry(0.024, 0.02, 0.17, 10), darkMetal, 0, railY + 0.038, opticZ - 0.01, Math.PI / 2);
    addPart(root, new THREE.CylinderGeometry(0.027, 0.024, 0.038, 10), darkMetal, 0, railY + 0.038, opticZ - 0.095, Math.PI / 2);
    const glow = new THREE.MeshBasicMaterial({ color: '#e85d04', emissive: '#e85d04' } as THREE.MeshBasicMaterialParameters);
    addPart(root, new THREE.CylinderGeometry(0.005, 0.005, 0.08, 6), glow, 0, railY + 0.064, opticZ - 0.02, Math.PI / 2);
    const glass = new THREE.MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.35 });
    addPart(root, new THREE.CircleGeometry(0.018, 10), glass, 0, railY + 0.038, opticZ + 0.076);
    opticEyeY = railY + 0.038;
  }

  // Muzzle attachment
  let muzzleZ = barrelZ;
  if (att.muzzle === 'suppressor') {
    addPart(root, new THREE.CylinderGeometry(0.021, 0.021, 0.21, 10), makeMat('#181b20', 0.75, 0.38), 0, barrelY, barrelZ - 0.105, Math.PI / 2);
    muzzleZ = barrelZ - 0.22;
  } else if (att.muzzle === 'compensator') {
    addPart(root, new THREE.BoxGeometry(0.028, 0.028, 0.072), darkMetal, 0, barrelY, barrelZ - 0.036);
    muzzleZ = barrelZ - 0.075;
  } else if (att.muzzle === 'brake') {
    addPart(root, new THREE.BoxGeometry(0.036, 0.024, 0.082), metalMain, 0, barrelY, barrelZ - 0.041);
    muzzleZ = barrelZ - 0.085;
  }

  // Underbarrel attachment
  let laserDotOrigin: THREE.Object3D | undefined;
  if (att.underbarrel === 'vertical_grip') {
    addPart(root, new THREE.BoxGeometry(0.03, 0.018, 0.046), darkMetal, 0, underY, underZ);
    addPart(root, new THREE.CylinderGeometry(0.015, 0.013, 0.095, 8), polymer, 0, underY - 0.052, underZ);
  } else if (att.underbarrel === 'angled_grip') {
    addPart(root, new THREE.BoxGeometry(0.03, 0.03, 0.115), polymer, 0, underY - 0.012, underZ, 0.22);
  } else if (att.underbarrel === 'laser') {
    addPart(root, new THREE.BoxGeometry(0.028, 0.026, 0.082), darkMetal, 0.034, barrelY - 0.008, underZ);
    const diode = new THREE.Mesh(
      new THREE.SphereGeometry(0.0045, 6, 6),
      new THREE.MeshBasicMaterial({ color: '#22c55e' })
    );
    diode.position.set(0.034, barrelY - 0.008, underZ - 0.044);
    root.add(diode);
    laserDotOrigin = diode;
  }

  const muzzlePoint = new THREE.Object3D();
  muzzlePoint.position.set(0, barrelY, muzzleZ);
  root.add(muzzlePoint);

  const ejectPoint = new THREE.Object3D();
  ejectPoint.position.copy(ejectOrigin);
  root.add(ejectPoint);

  void barrelLen;

  return {
    root,
    magGroup,
    boltGroup,
    pumpGroup,
    muzzlePoint,
    ejectPoint,
    laserDotOrigin,
    opticEyeOffset: new THREE.Vector3(0, opticEyeY, 0.05),
  };
}
