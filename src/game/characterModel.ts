import * as THREE from 'three';
import type { CamoPattern, CharacterConfig, LensTint, PatchStyle } from './types';

const LENS_HEX: Record<LensTint, { color: string; opacity: number; metalness: number; roughness: number }> = {
  smoke: { color: '#1b2838', opacity: 0.94, metalness: 0.92, roughness: 0.08 },
  amber: { color: '#c26d18', opacity: 0.88, metalness: 0.65, roughness: 0.1 },
  emerald: { color: '#0f7a52', opacity: 0.88, metalness: 0.72, roughness: 0.08 },
  blue: { color: '#1e4b9e', opacity: 0.9, metalness: 0.78, roughness: 0.08 },
  clear: { color: '#b4c6d8', opacity: 0.42, metalness: 0.25, roughness: 0.05 },
};

function createCamoTexture(baseHex: string, pattern: CamoPattern): THREE.CanvasTexture | null {
  if (pattern === 'solid') return null;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 128, 128);

  const palettes: Record<Exclude<CamoPattern, 'solid'>, string[]> = {
    multicam: ['#6d724e', '#4c5238', '#8f8161', '#38362a'],
    urban: ['#555c66', '#2a2e34', '#7a828e', '#1c1f24'],
    woodland: ['#2d4024', '#4d3a26', '#1c2418', '#5c6b42'],
    desert: ['#c4ae88', '#967c57', '#735a3d', '#d4c3a3'],
    midnight: ['#13171e', '#262e3d', '#1c222d', '#333b4a'],
  };
  const colors = palettes[pattern];
  const isDigi = pattern === 'midnight';

  for (let i = 0; i < 90; i++) {
    ctx.fillStyle = colors[i % colors.length];
    const x = ((i * 53) % 128);
    const y = ((i * 97) % 128);
    const w = 10 + ((i * 19) % 24);
    const h = 8 + ((i * 29) % 18);
    if (isDigi) {
      ctx.fillRect(x, y, Math.round(w * 0.7), Math.round(h * 0.55));
    } else {
      ctx.beginPath();
      ctx.ellipse(x, y, w * 0.55, h * 0.45, ((i * 37) % 314) / 100, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1.5, 1.5);
  return tex;
}

function createPatchTexture(patch: PatchStyle): THREE.CanvasTexture | null {
  if (patch === 'none') return null;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 96;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = patch === 'medic' ? '#e5e7eb' : '#12151a';
  ctx.fillRect(0, 0, 256, 96);
  ctx.strokeStyle = patch === 'medic' ? '#b91c1c' : patch === 'fbi' ? '#eab308' : '#e5e7eb';
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, 248, 88);

  if (patch === 'skull') {
    ctx.fillStyle = '#e5e7eb';
    ctx.beginPath();
    ctx.arc(128, 42, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(114, 54, 28, 18);
    ctx.fillStyle = '#12151a';
    ctx.fillRect(115, 36, 9, 9);
    ctx.fillRect(132, 36, 9, 9);
    ctx.fillRect(121, 61, 3, 9);
    ctx.fillRect(128, 61, 3, 9);
    ctx.fillRect(135, 61, 3, 9);
  } else {
    const text = patch.toUpperCase();
    ctx.fillStyle = patch === 'medic' ? '#b91c1c' : patch === 'fbi' ? '#eab308' : '#f3f4f6';
    ctx.font = 'bold 52px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 128, 52);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function mat(color: string, roughness = 0.72, metalness = 0.1): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
  });
}

function addBox(
  parent: THREE.Object3D,
  w: number,
  h: number,
  d: number,
  material: THREE.Material,
  x: number,
  y: number,
  z: number,
  rx = 0,
  ry = 0,
  rz = 0
): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

function addCyl(
  parent: THREE.Object3D,
  rTop: number,
  rBot: number,
  h: number,
  material: THREE.Material,
  x: number,
  y: number,
  z: number,
  rx = 0,
  ry = 0,
  rz = 0,
  segs = 10
): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, h, segs), material);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

function addSphere(parent: THREE.Object3D, r: number, material: THREE.Material, x: number, y: number, z: number): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), material);
  m.position.set(x, y, z);
  m.castShadow = true;
  parent.add(m);
  return m;
}

/**
 * Builds the player's customized tactical operator facing +Z.
 * Ground pivot is at bottom-center (y = 0) with camo maps, ID patches,
 * build scaling, knee pads, shoulder lights, NVG flip states & full gear suite.
 */
export function buildCharacterModel(config: CharacterConfig): THREE.Group {
  const root = new THREE.Group();

  const buildScaleX = config.bodyBuild === 'heavy' ? 1.12 : config.bodyBuild === 'slim' ? 0.92 : 1.0;
  const buildScaleZ = config.bodyBuild === 'heavy' ? 1.1 : config.bodyBuild === 'slim' ? 0.94 : 1.0;

  const shirtCamo = createCamoTexture(config.shirtColor, config.camoPattern);
  const pantsCamo = createCamoTexture(config.pantsColor, config.camoPattern);
  const shirtMat = new THREE.MeshStandardMaterial({
    color: shirtCamo ? '#ffffff' : config.shirtColor,
    map: shirtCamo ?? undefined,
    roughness: 0.78,
    metalness: 0.05,
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: pantsCamo ? '#ffffff' : config.pantsColor,
    map: pantsCamo ?? undefined,
    roughness: 0.8,
    metalness: 0.05,
  });
  const gearMat = mat(config.gearColor, 0.58, 0.22);
  const helmetMat = mat(config.helmetColor, 0.44, 0.34);
  const skinMat = mat(config.skinTone, 0.66, 0.02);
  const bootMat = mat(config.bootColor || '#14171c', 0.48, 0.22);
  const darkMetal = mat('#222730', 0.28, 0.85);
  const strapMat = mat('#1a1d22', 0.74, 0.1);

  const lensSpec = LENS_HEX[config.lensTint ?? 'smoke'];
  const lensMat = new THREE.MeshStandardMaterial({
    color: lensSpec.color,
    metalness: lensSpec.metalness,
    roughness: lensSpec.roughness,
    transparent: lensSpec.opacity < 0.99,
    opacity: lensSpec.opacity,
  });
  const gloveColor = config.gloves === 'bare' ? config.skinTone : config.gloves === 'leather' ? '#1e1b18' : '#2d3138';
  const gloveMat = mat(gloveColor, config.gloves === 'leather' ? 0.34 : 0.7, 0.14);

  // Inner body group scales cleanly by build without shrinking boots/height
  const body = new THREE.Group();
  body.scale.set(buildScaleX, 1, buildScaleZ);
  root.add(body);

  // Tactically treaded combat boots
  addBox(body, 0.14, 0.13, 0.25, bootMat, -0.115, 0.065, 0.045);
  addBox(body, 0.14, 0.13, 0.25, bootMat, 0.115, 0.065, 0.045);
  addBox(body, 0.15, 0.032, 0.265, darkMetal, -0.115, 0.016, 0.048);
  addBox(body, 0.15, 0.032, 0.265, darkMetal, 0.115, 0.016, 0.048);

  // Tapered legs + optional hard knee pads + cargo pockets
  addCyl(body, 0.092, 0.072, 0.44, pantsMat, -0.115, 0.68, 0);
  addCyl(body, 0.092, 0.072, 0.44, pantsMat, 0.115, 0.68, 0);
  addSphere(body, 0.078, pantsMat, -0.115, 0.49, 0);
  addSphere(body, 0.078, pantsMat, 0.115, 0.49, 0);
  addCyl(body, 0.074, 0.066, 0.42, pantsMat, -0.115, 0.3, 0);
  addCyl(body, 0.074, 0.066, 0.42, pantsMat, 0.115, 0.3, 0);
  if (config.kneePads !== false) {
    addBox(body, 0.13, 0.13, 0.058, gearMat, -0.115, 0.5, 0.078);
    addBox(body, 0.13, 0.13, 0.058, gearMat, 0.115, 0.5, 0.078);
    addBox(body, 0.095, 0.085, 0.02, darkMetal, -0.115, 0.5, 0.105);
    addBox(body, 0.095, 0.085, 0.02, darkMetal, 0.115, 0.5, 0.105);
  }
  addBox(body, 0.05, 0.17, 0.13, pantsMat, -0.205, 0.66, 0);
  addBox(body, 0.05, 0.17, 0.13, pantsMat, 0.205, 0.66, 0);

  // Duty belt rig & drop-leg holster (configurable side!)
  if (config.beltRig !== false) {
    addBox(body, 0.41, 0.088, 0.26, strapMat, 0, 0.9, 0);
    addBox(body, 0.085, 0.065, 0.04, darkMetal, 0, 0.9, 0.135);
    addBox(body, 0.07, 0.1, 0.06, gearMat, -0.18, 0.89, 0.08);
    addBox(body, 0.07, 0.1, 0.06, gearMat, -0.12, 0.89, -0.13);
    const hSide = config.holsterSide === 'left' ? -1 : 1;
    addBox(body, 0.08, 0.18, 0.11, gearMat, hSide * 0.225, 0.77, 0.02);
    addBox(body, 0.02, 0.14, 0.03, strapMat, hSide * 0.2, 0.86, 0.02);
  }

  // Contoured muscular torso (tapered chest + collar transition)
  const torso = addCyl(body, 0.195, 0.155, 0.55, shirtMat, 0, 1.2, 0, 0, 0, 0, 10);
  torso.scale.set(1.18, 1, 0.72);
  addCyl(body, 0.11, 0.145, 0.075, shirtMat, 0, 1.465, 0);

  // Connected shoulders, upper arms, elbows, forearms & gloved hands
  addSphere(body, 0.086, shirtMat, -0.245, 1.38, 0);
  addSphere(body, 0.086, shirtMat, 0.245, 1.38, 0);
  addCyl(body, 0.068, 0.058, 0.34, shirtMat, -0.278, 1.26, 0.02, 0.12, 0, 0.06);
  addCyl(body, 0.068, 0.058, 0.34, shirtMat, 0.278, 1.26, 0.02, 0.12, 0, -0.06);
  addSphere(body, 0.06, shirtMat, -0.295, 1.11, 0.04);
  addSphere(body, 0.06, shirtMat, 0.295, 1.11, 0.04);
  addCyl(body, 0.056, 0.048, 0.28, shirtMat, -0.295, 0.99, 0.07, -0.26);
  addCyl(body, 0.056, 0.048, 0.28, shirtMat, 0.295, 0.99, 0.07, -0.26);
  addBox(body, 0.098, 0.11, 0.1, gloveMat, -0.295, 0.85, 0.115);
  addBox(body, 0.098, 0.11, 0.1, gloveMat, 0.295, 0.85, 0.115);
  if (config.gloves === 'knuckle') {
    addBox(body, 0.086, 0.032, 0.032, darkMetal, -0.295, 0.865, 0.165);
    addBox(body, 0.086, 0.032, 0.032, darkMetal, 0.295, 0.865, 0.165);
  }

  // Vest / Plate Carrier
  let frontPatchZ = 0.165;
  let backPatchZ = -0.155;
  if (config.vest === 'chest_rig') {
    addBox(body, 0.4, 0.24, 0.27, gearMat, 0, 1.12, 0.01);
    for (let i = -1; i <= 1; i++) {
      addBox(body, 0.085, 0.14, 0.055, gearMat, i * 0.11, 1.1, 0.165);
    }
    frontPatchZ = 0.155;
  } else if (config.vest === 'slick') {
    addBox(body, 0.39, 0.4, 0.26, gearMat, 0, 1.22, 0);
    addBox(body, 0.07, 0.04, 0.24, gearMat, -0.13, 1.45, 0);
    addBox(body, 0.07, 0.04, 0.24, gearMat, 0.13, 1.45, 0);
    frontPatchZ = 0.138;
    backPatchZ = -0.138;
  } else if (config.vest === 'jpc') {
    addBox(body, 0.41, 0.44, 0.28, gearMat, 0, 1.22, 0);
    addBox(body, 0.34, 0.34, 0.052, darkMetal, 0, 1.22, 0.148);
    for (let i = -1; i <= 1; i++) {
      addBox(body, 0.082, 0.14, 0.054, gearMat, i * 0.105, 1.1, 0.184);
    }
    addBox(body, 0.08, 0.06, 0.24, gearMat, -0.14, 1.48, 0);
    addBox(body, 0.08, 0.06, 0.24, gearMat, 0.14, 1.48, 0);
    frontPatchZ = 0.178;
    backPatchZ = -0.15;
  } else if (config.vest === 'swat_heavy') {
    addBox(body, 0.44, 0.48, 0.3, gearMat, 0, 1.22, 0);
    addBox(body, 0.36, 0.38, 0.045, darkMetal, 0, 1.22, 0.155);
    addBox(body, 0.22, 0.16, 0.06, gearMat, 0, 0.93, 0.152); // groin plate
    addBox(body, 0.29, 0.09, 0.24, gearMat, 0, 1.49, 0); // collar yoke
    addBox(body, 0.13, 0.16, 0.16, gearMat, -0.275, 1.41, 0); // deltoid armor
    addBox(body, 0.13, 0.16, 0.16, gearMat, 0.275, 1.41, 0);
    for (let i = -1; i <= 1; i++) {
      addBox(body, 0.086, 0.14, 0.055, gearMat, i * 0.11, 1.1, 0.19);
    }
    addBox(body, 0.055, 0.12, 0.04, darkMetal, -0.15, 1.33, 0.185); // chest radio
    frontPatchZ = 0.184;
    backPatchZ = -0.16;
  } else if (config.vest === 'heavy_eod') {
    addBox(body, 0.47, 0.5, 0.32, gearMat, 0, 1.22, 0);
    addBox(body, 0.32, 0.1, 0.26, gearMat, 0, 1.5, 0);
    addBox(body, 0.24, 0.18, 0.07, gearMat, 0, 0.92, 0.155);
    addBox(body, 0.16, 0.18, 0.18, gearMat, -0.29, 1.4, 0);
    addBox(body, 0.16, 0.18, 0.18, gearMat, 0.29, 1.4, 0);
    for (let i = -1; i <= 1; i++) {
      addBox(body, 0.09, 0.16, 0.055, darkMetal, i * 0.115, 1.12, 0.185);
    }
    frontPatchZ = 0.19;
    backPatchZ = -0.17;
  } else if (config.vest === 'harness') {
    addBox(body, 0.065, 0.54, 0.28, gearMat, -0.13, 1.2, 0);
    addBox(body, 0.065, 0.54, 0.28, gearMat, 0.13, 1.2, 0);
    addBox(body, 0.43, 0.07, 0.27, gearMat, 0, 1.06, 0);
  }

  // Chest & Back High-Contrast ID Patches (SWAT / POLICE / FBI / MEDIC / Skull)
  const patchTex = createPatchTexture(config.patch ?? 'none');
  if (patchTex && config.vest !== 'none' && config.vest !== 'harness') {
    const patchMat = new THREE.MeshStandardMaterial({
      map: patchTex,
      roughness: 0.68,
      metalness: 0.04,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });
    const frontPatch = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 0.068), patchMat);
    frontPatch.position.set(0, 1.33, frontPatchZ);
    body.add(frontPatch);

    if (config.backpack === 'none') {
      const backPatch = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.09), patchMat);
      backPatch.position.set(0, 1.32, backPatchZ);
      backPatch.rotation.y = Math.PI;
      body.add(backPatch);
    }
  }

  // Tactical shoulder flashlight
  if (config.shoulderLight) {
    const lightBody = addCyl(body, 0.022, 0.024, 0.11, darkMetal, -0.16, 1.485, 0.095, Math.PI / 2, 0, 0, 10);
    const beamLens = new THREE.Mesh(
      new THREE.CircleGeometry(0.019, 10),
      new THREE.MeshBasicMaterial({ color: '#fef9c3' })
    );
    beamLens.position.set(0, 0.057, 0);
    beamLens.rotation.x = -Math.PI / 2;
    lightBody.add(beamLens);
  }

  // Neck & sculpted head
  const isMasked = config.face === 'balaclava';
  const headMat = isMasked ? mat('#181a1f', 0.85, 0.02) : skinMat;
  addCyl(body, 0.068, 0.088, 0.2, headMat, 0, 1.515, 0);
  addBox(body, 0.225, 0.26, 0.23, headMat, 0, 1.66, 0);
  addBox(body, 0.036, 0.055, 0.04, headMat, 0, 1.645, 0.12);

  // Face / Eye wear
  if (config.face === 'goggles') {
    addBox(body, 0.245, 0.06, 0.25, darkMetal, 0, 1.69, 0.005);
    addBox(body, 0.195, 0.072, 0.045, lensMat, 0, 1.69, 0.13);
  } else if (config.face === 'aviators') {
    addBox(body, 0.082, 0.052, 0.02, lensMat, -0.055, 1.68, 0.128);
    addBox(body, 0.082, 0.052, 0.02, lensMat, 0.055, 1.68, 0.128);
    addBox(body, 0.04, 0.012, 0.02, darkMetal, 0, 1.695, 0.13);
  } else if (config.face === 'balaclava') {
    addBox(body, 0.16, 0.048, 0.016, skinMat, 0, 1.685, 0.118);
    addBox(body, 0.032, 0.022, 0.018, bootMat, -0.045, 1.685, 0.122);
    addBox(body, 0.032, 0.022, 0.018, bootMat, 0.045, 1.685, 0.122);
  } else if (config.face === 'half_mask') {
    addBox(body, 0.22, 0.12, 0.075, darkMetal, 0, 1.59, 0.115);
    addCyl(body, 0.036, 0.036, 0.05, gearMat, -0.065, 1.585, 0.155, Math.PI / 2, 0, -0.3);
    addCyl(body, 0.036, 0.036, 0.05, gearMat, 0.065, 1.585, 0.155, Math.PI / 2, 0, 0.3);
    addBox(body, 0.032, 0.022, 0.015, bootMat, -0.05, 1.69, 0.122);
    addBox(body, 0.032, 0.022, 0.015, bootMat, 0.05, 1.69, 0.122);
  } else if (config.face === 'bandana') {
    addBox(body, 0.235, 0.13, 0.242, gearMat, 0, 1.585, 0.01);
    addBox(body, 0.032, 0.022, 0.015, bootMat, -0.05, 1.69, 0.122);
    addBox(body, 0.032, 0.022, 0.015, bootMat, 0.05, 1.69, 0.122);
  } else if (config.face === 'gas_mask') {
    addBox(body, 0.22, 0.17, 0.06, darkMetal, 0, 1.62, 0.12);
    addBox(body, 0.072, 0.062, 0.03, lensMat, -0.055, 1.68, 0.145);
    addBox(body, 0.072, 0.062, 0.03, lensMat, 0.055, 1.68, 0.145);
    const canister = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.09, 12), gearMat);
    canister.rotation.x = Math.PI / 2;
    canister.position.set(0.06, 1.57, 0.175);
    canister.castShadow = true;
    body.add(canister);
  } else {
    addBox(body, 0.032, 0.022, 0.015, bootMat, -0.05, 1.69, 0.122);
    addBox(body, 0.032, 0.022, 0.015, bootMat, 0.05, 1.69, 0.122);
  }

  // Headset
  if (config.headset === 'comtac') {
    addBox(body, 0.06, 0.1, 0.09, gearMat, -0.14, 1.67, 0);
    addBox(body, 0.06, 0.1, 0.09, gearMat, 0.14, 1.67, 0);
    addBox(body, 0.31, 0.025, 0.035, darkMetal, 0, 1.8, 0);
    addBox(body, 0.12, 0.016, 0.016, darkMetal, -0.1, 1.61, 0.1, 0, 0.5);
  } else if (config.headset === 'earpiece') {
    addBox(body, 0.038, 0.065, 0.045, darkMetal, 0.13, 1.66, 0);
    addBox(body, 0.014, 0.16, 0.014, darkMetal, 0.13, 1.54, -0.02);
  }

  // Helmet / Headgear
  if (config.helmet === 'mich') {
    addBox(body, 0.285, 0.16, 0.285, helmetMat, 0, 1.77, -0.005);
    addBox(body, 0.295, 0.035, 0.295, helmetMat, 0, 1.705, -0.01);
  } else if (config.helmet === 'fast_nvg') {
    addBox(body, 0.28, 0.145, 0.28, helmetMat, 0, 1.775, -0.005);
    addBox(body, 0.025, 0.035, 0.17, darkMetal, -0.145, 1.74, -0.01);
    addBox(body, 0.025, 0.035, 0.17, darkMetal, 0.145, 1.74, -0.01);
    addBox(body, 0.065, 0.055, 0.035, darkMetal, 0, 1.78, 0.148);
    // Quad-tube NVGs flip cleanly down over the eyes when enabled!
    const nvgGroup = new THREE.Group();
    nvgGroup.position.set(0, 1.79, 0.16);
    nvgGroup.rotation.x = config.nvgFlippedDown ? 0.05 : -0.95;
    [-0.062, -0.022, 0.022, 0.062].forEach((tx) => {
      const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.11, 10), darkMetal);
      tube.rotation.x = Math.PI / 2;
      tube.position.set(tx, -0.035, 0.065);
      nvgGroup.add(tube);
      if (config.nvgFlippedDown) {
        const glow = new THREE.Mesh(
          new THREE.CircleGeometry(0.014, 10),
          new THREE.MeshBasicMaterial({ color: '#4ade80' })
        );
        glow.position.set(tx, -0.035, 0.121);
        nvgGroup.add(glow);
      }
    });
    body.add(nvgGroup);
  } else if (config.helmet === 'riot_visor') {
    addBox(body, 0.29, 0.165, 0.29, helmetMat, 0, 1.77, -0.005);
    addBox(body, 0.265, 0.19, 0.018, new THREE.MeshStandardMaterial({
      color: '#cbd5e1',
      transparent: true,
      opacity: 0.34,
      roughness: 0.06,
      metalness: 0.25,
    }), 0, 1.66, 0.168);
    addBox(body, 0.28, 0.024, 0.03, darkMetal, 0, 1.75, 0.155);
  } else if (config.helmet === 'cap') {
    addBox(body, 0.24, 0.11, 0.25, helmetMat, 0, 1.78, -0.005);
    addBox(body, 0.22, 0.022, 0.13, helmetMat, 0, 1.735, 0.165, 0.08);
  } else if (config.helmet === 'beret') {
    addBox(body, 0.28, 0.085, 0.265, helmetMat, -0.02, 1.78, 0, 0, 0, -0.14);
    addBox(body, 0.245, 0.024, 0.245, darkMetal, 0, 1.745, 0);
  } else if (config.helmet === 'boonie') {
    addBox(body, 0.255, 0.1, 0.255, helmetMat, 0, 1.78, 0);
    addBox(body, 0.39, 0.022, 0.39, helmetMat, 0, 1.735, 0);
  } else if (config.helmet === 'altyn') {
    addBox(body, 0.305, 0.21, 0.305, helmetMat, 0, 1.76, -0.01);
    addBox(body, 0.27, 0.13, 0.03, darkMetal, 0, 1.68, 0.158);
    addBox(body, 0.19, 0.032, 0.034, lensMat, 0, 1.69, 0.164);
  }

  // Backpack (range bag / breach tools / comms radio)
  if (config.backpack === 'assault') {
    addBox(body, 0.31, 0.42, 0.17, gearMat, 0, 1.22, -0.2);
    addBox(body, 0.26, 0.18, 0.06, darkMetal, 0, 1.12, -0.3);
  } else if (config.backpack === 'breach_pack') {
    addBox(body, 0.32, 0.44, 0.18, gearMat, 0, 1.22, -0.2);
    addBox(body, 0.06, 0.56, 0.05, darkMetal, -0.12, 1.32, -0.31, 0, 0, 0.16); // crowbar/sledge handle
    addBox(body, 0.14, 0.08, 0.09, mat('#d96b27', 0.45, 0.35), -0.16, 1.59, -0.31, 0, 0, 0.16); // breach head
  } else if (config.backpack === 'radio_pack') {
    addBox(body, 0.29, 0.42, 0.16, gearMat, 0, 1.22, -0.2);
    addCyl(body, 0.008, 0.014, 0.65, darkMetal, 0.11, 1.68, -0.24, -0.06, 0, 0, 8); // whip antenna
    addBox(body, 0.06, 0.06, 0.04, mat('#3b82f6', 0.3, 0.2), -0.08, 1.44, -0.26);
  } else if (config.backpack === 'duffel') {
    addBox(body, 0.46, 0.22, 0.22, gearMat, 0, 1.26, -0.22, 0, 0, 0.22);
    addBox(body, 0.08, 0.24, 0.24, bootMat, -0.22, 1.21, -0.22, 0, 0, 0.22);
  } else if (config.backpack === 'sling') {
    addBox(body, 0.24, 0.34, 0.13, gearMat, -0.04, 1.2, -0.18, 0, 0, -0.28);
  } else if (config.backpack === 'medical') {
    addBox(body, 0.34, 0.44, 0.2, gearMat, 0, 1.24, -0.21);
    const redMat = mat('#b91c1c', 0.5, 0.1);
    addBox(body, 0.12, 0.035, 0.02, redMat, 0, 1.28, -0.315);
    addBox(body, 0.035, 0.12, 0.02, redMat, 0, 1.28, -0.315);
  }

  // Body Cam
  if (config.bodyCamEnabled) {
    const camGroup = new THREE.Group();
    addBox(camGroup, 0.066, 0.082, 0.036, mat('#15181e', 0.3, 0.72), 0, 0, 0);
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.018, 12), lensMat);
    lens.rotation.x = Math.PI / 2;
    lens.position.set(0, 0.012, 0.02);
    camGroup.add(lens);
    const indicator = new THREE.Mesh(
      new THREE.BoxGeometry(0.016, 0.008, 0.008),
      new THREE.MeshBasicMaterial({ color: '#ef4444' })
    );
    indicator.position.set(0.018, -0.022, 0.02);
    camGroup.add(indicator);

    if (config.bodyCamMount === 'chest') {
      camGroup.position.set(0.09, 1.27, config.vest === 'none' ? 0.135 : frontPatchZ + 0.02);
    } else if (config.bodyCamMount === 'shoulder') {
      camGroup.position.set(-0.22, 1.44, 0.12);
    } else {
      camGroup.position.set(0.16, 1.77, 0.08);
      camGroup.rotation.y = 0.25;
    }
    body.add(camGroup);
  }

  return root;
}
