import * as THREE from 'three';
import type { CamoPattern, CharacterConfig, LensTint, PatchStyle } from './types';

const LENS_HEX: Record<LensTint, { color: string; opacity: number; metalness: number; roughness: number }> = {
  smoke: { color: '#1b2838', opacity: 0.94, metalness: 0.92, roughness: 0.08 },
  amber: { color: '#c26d18', opacity: 0.88, metalness: 0.65, roughness: 0.1 },
  emerald: { color: '#0f7a52', opacity: 0.88, metalness: 0.72, roughness: 0.08 },
  blue: { color: '#1e4b9e', opacity: 0.9, metalness: 0.78, roughness: 0.08 },
  clear: { color: '#b4c6d8', opacity: 0.42, metalness: 0.25, roughness: 0.05 },
};

function createFabricBump(): THREE.CanvasTexture | null {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 64, 64);
  for (let y = 0; y < 64; y += 2) {
    for (let x = 0; x < 64; x += 2) {
      const v = (x + y) % 4 === 0 ? 150 : 108;
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(x, y, 2, 1);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  return tex;
}

function createCamoTexture(baseHex: string, pattern: CamoPattern): THREE.CanvasTexture | null {
  if (pattern === 'solid') return null;
  const c = document.createElement('canvas');
  c.width = 160;
  c.height = 160;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 160, 160);

  const palettes: Record<Exclude<CamoPattern, 'solid'>, string[]> = {
    multicam: ['#6d724e', '#4c5238', '#8f8161', '#38362a'],
    urban: ['#555c66', '#2a2e34', '#7a828e', '#1c1f24'],
    woodland: ['#2d4024', '#4d3a26', '#1c2418', '#5c6b42'],
    desert: ['#c4ae88', '#967c57', '#735a3d', '#d4c3a3'],
    midnight: ['#13171e', '#262e3d', '#1c222d', '#333b4a'],
  };
  const colors = palettes[pattern];
  const isDigi = pattern === 'midnight';

  for (let i = 0; i < 120; i++) {
    ctx.fillStyle = colors[i % colors.length];
    const x = (i * 53) % 160;
    const y = (i * 97) % 160;
    const w = 10 + ((i * 19) % 28);
    const h = 8 + ((i * 29) % 20);
    if (isDigi) {
      ctx.fillRect(x, y, Math.round(w * 0.65), Math.round(h * 0.55));
    } else {
      ctx.beginPath();
      ctx.ellipse(x, y, w * 0.58, h * 0.44, ((i * 37) % 314) / 100, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1.6, 1.6);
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

function mat(color: string, roughness = 0.72, metalness = 0.1, bumpMap?: THREE.Texture | null): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    bumpMap: bumpMap ?? undefined,
    bumpScale: bumpMap ? 0.008 : 0,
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
  segs = 14
): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, h, segs), material);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

function addSphere(
  parent: THREE.Object3D,
  r: number,
  material: THREE.Material,
  x: number,
  y: number,
  z: number,
  sx = 1,
  sy = 1,
  sz = 1,
  segs = 16
): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, segs, Math.max(8, Math.floor(segs * 0.75))), material);
  m.position.set(x, y, z);
  m.scale.set(sx, sy, sz);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

/**
 * Builds the player's sculpted tactical operator facing +Z.
 * Ground pivot sits at bottom-center (y = 0). Features rounded ballistic
 * helmet domes, contoured jawline, laced combat boots, MOLLE webbing,
 * chem-lights, radio PTT cable, curved magazine tops, wristwatch, and chest sling.
 */
export function buildCharacterModel(config: CharacterConfig): THREE.Group {
  const root = new THREE.Group();

  const buildScaleX = config.bodyBuild === 'heavy' ? 1.12 : config.bodyBuild === 'slim' ? 0.92 : 1.0;
  const buildScaleZ = config.bodyBuild === 'heavy' ? 1.1 : config.bodyBuild === 'slim' ? 0.94 : 1.0;

  const fabricBump = createFabricBump();
  const shirtCamo = createCamoTexture(config.shirtColor, config.camoPattern);
  const pantsCamo = createCamoTexture(config.pantsColor, config.camoPattern);

  const shirtMat = new THREE.MeshStandardMaterial({
    color: shirtCamo ? '#ffffff' : config.shirtColor,
    map: shirtCamo ?? undefined,
    bumpMap: fabricBump ?? undefined,
    bumpScale: 0.012,
    roughness: 0.82,
    metalness: 0.04,
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: pantsCamo ? '#ffffff' : config.pantsColor,
    map: pantsCamo ?? undefined,
    bumpMap: fabricBump ?? undefined,
    bumpScale: 0.012,
    roughness: 0.84,
    metalness: 0.04,
  });
  const gearMat = mat(config.gearColor, 0.56, 0.22, fabricBump);
  const helmetMat = mat(config.helmetColor, 0.36, 0.38);
  const skinMat = mat(config.skinTone, 0.58, 0.02);
  const bootMat = mat(config.bootColor || '#14171c', 0.42, 0.24);
  const rubberMat = mat('#111317', 0.88, 0.08);
  const darkMetal = mat('#222730', 0.26, 0.88);
  const brushedSteel = mat('#7a8492', 0.3, 0.9);
  const strapMat = mat('#181b20', 0.78, 0.08);
  const brassMat = mat('#c8a252', 0.3, 0.85);

  const lensSpec = LENS_HEX[config.lensTint ?? 'smoke'];
  const lensMat = new THREE.MeshStandardMaterial({
    color: lensSpec.color,
    metalness: lensSpec.metalness,
    roughness: lensSpec.roughness,
    transparent: lensSpec.opacity < 0.99,
    opacity: lensSpec.opacity,
  });
  const gloveColor = config.gloves === 'bare' ? config.skinTone : config.gloves === 'leather' ? '#1e1b18' : '#2c313a';
  const gloveMat = mat(gloveColor, config.gloves === 'leather' ? 0.3 : 0.72, 0.14);

  // Inner body group scales cleanly by build while preserving boot height
  const body = new THREE.Group();
  body.name = 'operator_body';
  body.scale.set(buildScaleX, 1, buildScaleZ);
  root.add(body);

  // Sculpted treaded combat boots (rounded toe box + ankle shaft + heel sole + laces)
  for (const side of [-1, 1]) {
    const bx = side * 0.118;
    // Outsole & heel lug
    addBox(body, 0.132, 0.032, 0.258, rubberMat, bx, 0.016, 0.044);
    addBox(body, 0.132, 0.022, 0.095, rubberMat, bx, 0.036, -0.032);
    // Boot shaft + curved toe box
    addCyl(body, 0.068, 0.072, 0.16, bootMat, bx, 0.11, 0, 0, 0, 0, 12);
    addSphere(body, 0.064, bootMat, bx, 0.068, 0.118, 1.0, 0.72, 1.25, 12);
    addBox(body, 0.118, 0.078, 0.135, bootMat, bx, 0.074, 0.055);
    // Laces accents
    for (let li = 0; li < 3; li++) {
      addBox(body, 0.062, 0.008, 0.012, strapMat, bx, 0.1 + li * 0.028, 0.068 - li * 0.006, 0.35);
    }
    // Bloused cuff above boot
    addCyl(body, 0.082, 0.076, 0.065, pantsMat, bx, 0.2, 0, 0, 0, 0, 12);
  }

  // Anatomical tapered legs + articulated joints + molded knee pads + cargo pouches
  for (const side of [-1, 1]) {
    const lx = side * 0.118;
    addCyl(body, 0.102, 0.078, 0.43, pantsMat, lx, 0.69, 0, 0, 0, side * -0.02, 14);
    addSphere(body, 0.082, pantsMat, lx, 0.495, 0.008, 1.0, 1.0, 1.05, 12);
    addCyl(body, 0.078, 0.068, 0.31, pantsMat, lx, 0.35, 0, 0, 0, 0, 14);
    // Side cargo pocket with flap
    addBox(body, 0.048, 0.165, 0.135, pantsMat, lx + side * 0.088, 0.67, 0);
    addBox(body, 0.052, 0.036, 0.14, strapMat, lx + side * 0.088, 0.74, 0);
    // Knee pad shells with dual retaining straps
    if (config.kneePads !== false) {
      addBox(body, 0.16, 0.022, 0.145, strapMat, lx, 0.535, -0.005);
      addBox(body, 0.16, 0.022, 0.145, strapMat, lx, 0.465, -0.005);
      addSphere(body, 0.072, gearMat, lx, 0.5, 0.072, 0.95, 1.05, 0.52, 12);
      addBox(body, 0.095, 0.082, 0.024, darkMetal, lx, 0.5, 0.102);
      addBox(body, 0.065, 0.015, 0.01, brushedSteel, lx, 0.528, 0.114);
    }
  }
  // Pelvis / hip connector
  addSphere(body, 0.155, pantsMat, 0, 0.89, 0, 1.28, 0.72, 0.85, 14);

  // Duty belt rig, dump pouch, mag pouches & drop-leg holster
  if (config.beltRig !== false) {
    addBox(body, 0.415, 0.086, 0.268, strapMat, 0, 0.92, 0);
    addBox(body, 0.09, 0.064, 0.044, darkMetal, 0, 0.92, 0.138);
    addBox(body, 0.032, 0.046, 0.018, brushedSteel, 0, 0.92, 0.158); // Cobra buckle bar
    addBox(body, 0.068, 0.105, 0.062, gearMat, -0.185, 0.91, 0.085);
    addBox(body, 0.068, 0.105, 0.062, gearMat, -0.13, 0.91, -0.132);
    addBox(body, 0.11, 0.13, 0.068, gearMat, 0.06, 0.88, -0.145); // IFAK rear pouch
    const hSide = config.holsterSide === 'left' ? -1 : 1;
    // Drop-leg straps + polymer holster + pistol grip peeking out
    addCyl(body, 0.1, 0.095, 0.025, strapMat, hSide * 0.118, 0.77, 0, 0, 0, 0, 14);
    addBox(body, 0.075, 0.175, 0.115, darkMetal, hSide * 0.23, 0.77, 0.02);
    addBox(body, 0.045, 0.08, 0.04, rubberMat, hSide * 0.23, 0.87, -0.025, -0.25); // Sidearm grip
    addBox(body, 0.022, 0.14, 0.034, strapMat, hSide * 0.205, 0.87, 0.02);
  }

  // Upper body breathing anchor
  const upper = new THREE.Group();
  upper.name = 'operator_upper';
  body.add(upper);

  // Contoured muscular torso (broad shoulders tapering to waist)
  const torso = addCyl(upper, 0.208, 0.156, 0.56, shirtMat, 0, 1.21, 0, 0, 0, 0, 16);
  torso.scale.set(1.18, 1, 0.72);
  // Trapezoid collar + undershirt trim
  addCyl(upper, 0.115, 0.155, 0.085, shirtMat, 0, 1.475, 0, 0, 0, 0, 14);

  // Sculpted arms with deltoid caps, rolled sleeves/cuffs, elbow pads, watch & gloved hands
  for (const side of [-1, 1]) {
    const sx = side * 0.248;
    addSphere(upper, 0.092, shirtMat, sx, 1.385, 0, 1.0, 1.05, 1.0, 14);
    // Shoulder Velcro morale patch base
    addBox(upper, 0.016, 0.068, 0.064, strapMat, sx + side * 0.088, 1.355, 0.006);
    addCyl(upper, 0.072, 0.06, 0.34, shirtMat, side * 0.285, 1.26, 0.022, 0.12, 0, side * -0.06, 12);
    addSphere(upper, 0.064, shirtMat, side * 0.3, 1.105, 0.045, 1, 1, 1, 12);
    if (config.kneePads !== false) {
      addSphere(upper, 0.048, gearMat, side * 0.312, 1.105, -0.008, 0.9, 1.1, 0.55, 10);
    }
    addCyl(upper, 0.058, 0.048, 0.28, shirtMat, side * 0.302, 0.985, 0.075, -0.26, 0, 0, 12);
    // Cuff band
    addCyl(upper, 0.052, 0.052, 0.028, strapMat, side * 0.302, 0.895, 0.105, -0.26, 0, 0, 12);
    // Wristwatch on left arm
    if (side === -1) {
      addBox(upper, 0.055, 0.02, 0.055, darkMetal, side * 0.306, 0.915, 0.108, -0.26);
      addBox(upper, 0.032, 0.006, 0.032, brushedSteel, side * 0.326, 0.915, 0.112, -0.26);
    }
    // Gloved hand + thumb silhouette
    addBox(upper, 0.088, 0.104, 0.095, gloveMat, side * 0.302, 0.84, 0.122);
    addBox(upper, 0.032, 0.055, 0.034, gloveMat, side * 0.258, 0.855, 0.148, 0.2, 0, side * 0.3);
    if (config.gloves === 'knuckle') {
      addBox(upper, 0.084, 0.032, 0.032, darkMetal, side * 0.302, 0.86, 0.168);
    }
  }

  // Vest / Plate Carrier with MOLLE webbing, magazines, brass rounds & chem-lights
  let frontPatchZ = 0.168;
  let backPatchZ = -0.158;
  const addMolleMagPouches = (count: number, y: number, z: number, spacing = 0.108) => {
    const start = -((count - 1) * spacing) / 2;
    for (let i = 0; i < count; i++) {
      const mx = start + i * spacing;
      addBox(upper, 0.082, 0.145, 0.054, gearMat, mx, y, z);
      addBox(upper, 0.068, 0.045, 0.032, darkMetal, mx, y + 0.08, z); // Mag top protruding
      addBox(upper, 0.018, 0.018, 0.01, brassMat, mx, y + 0.092, z + 0.012);
    }
  };

  if (config.vest === 'chest_rig') {
    addBox(upper, 0.41, 0.24, 0.275, gearMat, 0, 1.12, 0.01);
    addMolleMagPouches(3, 1.1, 0.168);
    frontPatchZ = 0.158;
  } else if (config.vest === 'slick') {
    addBox(upper, 0.4, 0.4, 0.265, gearMat, 0, 1.22, 0);
    addBox(upper, 0.072, 0.042, 0.245, gearMat, -0.135, 1.45, 0);
    addBox(upper, 0.072, 0.042, 0.245, gearMat, 0.135, 1.45, 0);
    frontPatchZ = 0.142;
    backPatchZ = -0.142;
  } else if (config.vest === 'jpc') {
    addBox(upper, 0.415, 0.44, 0.285, gearMat, 0, 1.22, 0);
    addBox(upper, 0.34, 0.34, 0.052, darkMetal, 0, 1.22, 0.148);
    for (let my = 1.14; my <= 1.32; my += 0.06) {
      addBox(upper, 0.36, 0.016, 0.018, strapMat, 0, my, 0.172);
    }
    addMolleMagPouches(3, 1.1, 0.186);
    addBox(upper, 0.082, 0.06, 0.245, gearMat, -0.142, 1.48, 0);
    addBox(upper, 0.082, 0.06, 0.245, gearMat, 0.142, 1.48, 0);
    frontPatchZ = 0.18;
    backPatchZ = -0.154;
  } else if (config.vest === 'swat_heavy') {
    addBox(upper, 0.445, 0.48, 0.305, gearMat, 0, 1.22, 0);
    addBox(upper, 0.365, 0.38, 0.048, darkMetal, 0, 1.22, 0.156);
    for (let my = 1.14; my <= 1.34; my += 0.065) {
      addBox(upper, 0.38, 0.016, 0.018, strapMat, 0, my, 0.18);
    }
    addBox(upper, 0.23, 0.165, 0.06, gearMat, 0, 0.94, 0.154); // groin flap
    addBox(upper, 0.305, 0.092, 0.255, gearMat, 0, 1.495, 0); // ballistic collar
    addBox(upper, 0.135, 0.175, 0.165, gearMat, -0.278, 1.41, 0); // deltoid pauldrons
    addBox(upper, 0.135, 0.175, 0.165, gearMat, 0.278, 1.41, 0);
    addMolleMagPouches(3, 1.1, 0.194);
    addBox(upper, 0.056, 0.125, 0.042, darkMetal, -0.155, 1.34, 0.188); // chest radio + PTT
    addCyl(upper, 0.008, 0.008, 0.19, darkMetal, -0.17, 1.46, 0.185, 0.15, 0, 0.12, 8);
    // Subtle glowing green chem-light tucked on right carrier strap
    addCyl(upper, 0.008, 0.008, 0.095, new THREE.MeshBasicMaterial({ color: '#4ade80' }), 0.165, 1.36, 0.182, 0, 0, -0.12, 8);
    frontPatchZ = 0.186;
    backPatchZ = -0.162;
  } else if (config.vest === 'heavy_eod') {
    addBox(upper, 0.475, 0.5, 0.325, gearMat, 0, 1.22, 0);
    addBox(upper, 0.33, 0.1, 0.265, gearMat, 0, 1.505, 0);
    addBox(upper, 0.245, 0.185, 0.072, gearMat, 0, 0.93, 0.158);
    addBox(upper, 0.165, 0.185, 0.185, gearMat, -0.295, 1.4, 0);
    addBox(upper, 0.165, 0.185, 0.185, gearMat, 0.295, 1.4, 0);
    addMolleMagPouches(3, 1.12, 0.19);
    frontPatchZ = 0.192;
    backPatchZ = -0.172;
  } else if (config.vest === 'harness') {
    addBox(upper, 0.065, 0.54, 0.28, gearMat, -0.13, 1.2, 0);
    addBox(upper, 0.065, 0.54, 0.28, gearMat, 0.13, 1.2, 0);
    addBox(upper, 0.43, 0.07, 0.27, gearMat, 0, 1.06, 0);
  }

  // Weapon sling diagonal strap across chest
  addBox(upper, 0.036, 0.58, 0.018, strapMat, 0.03, 1.23, frontPatchZ + 0.016, 0, 0, -0.58);

  // Chest & Back High-Contrast ID Patches
  const patchTex = createPatchTexture(config.patch ?? 'none');
  if (patchTex && config.vest !== 'none' && config.vest !== 'harness') {
    const patchMat = new THREE.MeshStandardMaterial({
      map: patchTex,
      roughness: 0.68,
      metalness: 0.04,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });
    const frontPatch = new THREE.Mesh(new THREE.PlaneGeometry(0.185, 0.07), patchMat);
    frontPatch.position.set(0, 1.34, frontPatchZ + 0.002);
    upper.add(frontPatch);

    if (config.backpack === 'none') {
      const backPatch = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.092), patchMat);
      backPatch.position.set(0, 1.32, backPatchZ - 0.002);
      backPatch.rotation.y = Math.PI;
      upper.add(backPatch);
    }
  }

  // Tactical shoulder flashlight
  if (config.shoulderLight) {
    const lightBody = addCyl(upper, 0.022, 0.024, 0.115, darkMetal, -0.165, 1.495, 0.1, Math.PI / 2, 0, 0, 12);
    const beamLens = new THREE.Mesh(
      new THREE.CircleGeometry(0.019, 12),
      new THREE.MeshBasicMaterial({ color: '#fef9c3' })
    );
    beamLens.position.set(0, 0.058, 0);
    beamLens.rotation.x = -Math.PI / 2;
    lightBody.add(beamLens);
  }

  // Sculpted neck + anatomical rounded head (cranium sphere + tapered jaw/chin)
  const isMasked = config.face === 'balaclava';
  const headMat = isMasked ? mat('#16191e', 0.88, 0.02, fabricBump) : skinMat;
  addCyl(upper, 0.068, 0.092, 0.21, headMat, 0, 1.525, 0, 0, 0, 0, 14);
  const headGroup = new THREE.Group();
  headGroup.name = 'operator_head';
  upper.add(headGroup);

  addSphere(headGroup, 0.118, headMat, 0, 1.69, -0.005, 0.96, 1.05, 1.02, 18); // Rounded cranium
  addCyl(headGroup, 0.106, 0.072, 0.115, headMat, 0, 1.615, 0.018, 0.1, 0, 0, 14); // Tapered jawline
  addBox(headGroup, 0.032, 0.048, 0.042, headMat, 0, 1.655, 0.118); // Nose bridge
  // Subtle ears when unmasked & no over-ear headset
  if (!isMasked && config.headset !== 'comtac') {
    addSphere(headGroup, 0.026, skinMat, -0.114, 1.67, -0.008, 0.55, 1.15, 0.8, 10);
    addSphere(headGroup, 0.026, skinMat, 0.114, 1.67, -0.008, 0.55, 1.15, 0.8, 10);
  }

  // Face / Eye wear
  if (config.face === 'goggles') {
    addBox(headGroup, 0.238, 0.056, 0.236, darkMetal, 0, 1.695, 0.002);
    addBox(headGroup, 0.192, 0.072, 0.048, lensMat, 0, 1.695, 0.125);
    addBox(headGroup, 0.205, 0.082, 0.016, rubberMat, 0, 1.695, 0.108);
  } else if (config.face === 'aviators') {
    addBox(headGroup, 0.08, 0.052, 0.018, lensMat, -0.052, 1.685, 0.126);
    addBox(headGroup, 0.08, 0.052, 0.018, lensMat, 0.052, 1.685, 0.126);
    addBox(headGroup, 0.04, 0.012, 0.018, brushedSteel, 0, 1.698, 0.128);
  } else if (config.face === 'balaclava') {
    addBox(headGroup, 0.155, 0.046, 0.02, skinMat, 0, 1.688, 0.114);
    addSphere(headGroup, 0.015, mat('#15171b', 0.3, 0.1), -0.044, 1.688, 0.122, 1, 0.85, 0.6, 10);
    addSphere(headGroup, 0.015, mat('#15171b', 0.3, 0.1), 0.044, 1.688, 0.122, 1, 0.85, 0.6, 10);
  } else if (config.face === 'half_mask') {
    addBox(headGroup, 0.195, 0.112, 0.076, darkMetal, 0, 1.6, 0.11);
    addCyl(headGroup, 0.036, 0.036, 0.05, gearMat, -0.068, 1.592, 0.15, Math.PI / 2, 0, -0.35, 12);
    addCyl(headGroup, 0.036, 0.036, 0.05, gearMat, 0.068, 1.592, 0.15, Math.PI / 2, 0, 0.35, 12);
    addSphere(headGroup, 0.014, mat('#1a1d22', 0.25, 0.1), -0.046, 1.692, 0.116, 1, 0.8, 0.6, 10);
    addSphere(headGroup, 0.014, mat('#1a1d22', 0.25, 0.1), 0.046, 1.692, 0.116, 1, 0.8, 0.6, 10);
  } else if (config.face === 'bandana') {
    addCyl(headGroup, 0.122, 0.112, 0.125, gearMat, 0, 1.595, 0.012, 0.08, 0, 0, 14);
    addSphere(headGroup, 0.014, mat('#1a1d22', 0.25, 0.1), -0.046, 1.692, 0.116, 1, 0.8, 0.6, 10);
    addSphere(headGroup, 0.014, mat('#1a1d22', 0.25, 0.1), 0.046, 1.692, 0.116, 1, 0.8, 0.6, 10);
  } else if (config.face === 'gas_mask') {
    addSphere(headGroup, 0.115, rubberMat, 0, 1.625, 0.06, 0.92, 0.96, 0.82, 14);
    addCyl(headGroup, 0.038, 0.038, 0.025, lensMat, -0.048, 1.685, 0.132, Math.PI / 2, 0, 0.12, 14);
    addCyl(headGroup, 0.038, 0.038, 0.025, lensMat, 0.048, 1.685, 0.132, Math.PI / 2, 0, -0.12, 14);
    addCyl(headGroup, 0.048, 0.048, 0.095, gearMat, 0.062, 1.58, 0.168, Math.PI / 2, 0, -0.2, 14);
  } else {
    addSphere(headGroup, 0.014, mat('#1a1d22', 0.25, 0.1), -0.046, 1.692, 0.116, 1, 0.8, 0.6, 10);
    addSphere(headGroup, 0.014, mat('#1a1d22', 0.25, 0.1), 0.046, 1.692, 0.116, 1, 0.8, 0.6, 10);
    addBox(headGroup, 0.052, 0.012, 0.014, mat('#2c221d', 0.8, 0.05), -0.046, 1.716, 0.116, 0, 0, -0.1);
    addBox(headGroup, 0.052, 0.012, 0.014, mat('#2c221d', 0.8, 0.05), 0.046, 1.716, 0.116, 0, 0, 0.1);
  }

  // Headset (ComTac / Earpiece)
  if (config.headset === 'comtac') {
    addCyl(headGroup, 0.048, 0.048, 0.048, gearMat, -0.132, 1.675, -0.002, 0, 0, Math.PI / 2, 12);
    addCyl(headGroup, 0.048, 0.048, 0.048, gearMat, 0.132, 1.675, -0.002, 0, 0, Math.PI / 2, 12);
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.134, 0.012, 8, 18, Math.PI), darkMetal);
    band.position.set(0, 1.685, -0.002);
    headGroup.add(band);
    addCyl(headGroup, 0.008, 0.008, 0.13, darkMetal, -0.095, 1.615, 0.095, Math.PI / 2, 0, 0.65, 8);
  } else if (config.headset === 'earpiece') {
    addBox(headGroup, 0.036, 0.062, 0.042, darkMetal, 0.125, 1.665, 0);
    addBox(headGroup, 0.012, 0.15, 0.012, darkMetal, 0.125, 1.545, -0.02);
  }

  // Sculpted Rounded Ballistic Helmets & Headgear
  const addHelmetDome = (r: number, sy = 0.82, y = 1.725) => {
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(r, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.62),
      helmetMat
    );
    dome.position.set(0, y, -0.006);
    dome.scale.set(1.0, sy, 1.07);
    dome.castShadow = true;
    dome.receiveShadow = true;
    headGroup.add(dome);
  };

  if (config.helmet === 'mich') {
    addHelmetDome(0.148, 0.88, 1.718);
    addCyl(headGroup, 0.152, 0.158, 0.036, helmetMat, 0, 1.72, -0.008, 0.04, 0, 0, 18);
  } else if (config.helmet === 'fast_nvg') {
    addHelmetDome(0.146, 0.86, 1.72);
    // Side ARC rails & Velcro patches
    addBox(headGroup, 0.022, 0.03, 0.165, darkMetal, -0.142, 1.745, -0.008);
    addBox(headGroup, 0.022, 0.03, 0.165, darkMetal, 0.142, 1.745, -0.008);
    addBox(headGroup, 0.072, 0.058, 0.032, brushedSteel, 0, 1.785, 0.142); // Shroud mount
    // Rear battery counterweight pouch
    addBox(headGroup, 0.135, 0.068, 0.045, gearMat, 0, 1.74, -0.155);
    // Quad-tube NVGs (flips cleanly down over eyes!)
    const nvgGroup = new THREE.Group();
    nvgGroup.position.set(0, 1.792, 0.158);
    nvgGroup.rotation.x = config.nvgFlippedDown ? 0.06 : -0.92;
    addBox(nvgGroup, 0.155, 0.028, 0.035, darkMetal, 0, -0.02, 0.015);
    [-0.062, -0.022, 0.022, 0.062].forEach((tx) => {
      const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.018, 0.115, 12), darkMetal);
      tube.rotation.x = Math.PI / 2;
      tube.position.set(tx, -0.038, 0.068);
      nvgGroup.add(tube);
      if (config.nvgFlippedDown) {
        const glow = new THREE.Mesh(
          new THREE.CircleGeometry(0.014, 10),
          new THREE.MeshBasicMaterial({ color: '#4ade80' })
        );
        glow.position.set(tx, -0.038, 0.127);
        nvgGroup.add(glow);
      }
    });
    headGroup.add(nvgGroup);
  } else if (config.helmet === 'riot_visor') {
    addHelmetDome(0.152, 0.9, 1.72);
    const visor = addBox(headGroup, 0.258, 0.19, 0.018, new THREE.MeshStandardMaterial({
      color: '#cbd5e1',
      transparent: true,
      opacity: 0.34,
      roughness: 0.06,
      metalness: 0.28,
    }), 0, 1.665, 0.168);
    visor.castShadow = false;
    addBox(headGroup, 0.282, 0.028, 0.035, darkMetal, 0, 1.755, 0.15);
  } else if (config.helmet === 'cap') {
    addHelmetDome(0.128, 0.78, 1.728);
    addBox(headGroup, 0.195, 0.018, 0.135, helmetMat, 0, 1.732, 0.158, 0.09);
    addBox(headGroup, 0.065, 0.042, 0.012, strapMat, 0, 1.768, 0.126); // Front patch
  } else if (config.helmet === 'beret') {
    const beret = addSphere(headGroup, 0.145, helmetMat, -0.018, 1.782, 0, 1.05, 0.36, 1.0, 16);
    beret.rotation.z = -0.18;
    addCyl(headGroup, 0.124, 0.124, 0.026, rubberMat, 0, 1.745, 0, 0, 0, 0, 16);
  } else if (config.helmet === 'boonie') {
    addCyl(headGroup, 0.122, 0.128, 0.092, helmetMat, 0, 1.775, 0, 0, 0, 0, 16);
    addCyl(headGroup, 0.23, 0.245, 0.018, helmetMat, 0, 1.735, 0, 0, 0, 0, 18);
  } else if (config.helmet === 'altyn') {
    addHelmetDome(0.158, 0.96, 1.71);
    addBox(headGroup, 0.265, 0.132, 0.032, darkMetal, 0, 1.68, 0.158);
    addBox(headGroup, 0.192, 0.032, 0.036, lensMat, 0, 1.69, 0.165);
  }

  // Backpack (range bag / breach tools / comms radio)
  if (config.backpack === 'assault') {
    addBox(upper, 0.315, 0.425, 0.175, gearMat, 0, 1.22, -0.2);
    addBox(upper, 0.265, 0.185, 0.062, darkMetal, 0, 1.12, -0.3);
    addBox(upper, 0.29, 0.02, 0.02, strapMat, 0, 1.32, -0.29);
  } else if (config.backpack === 'breach_pack') {
    addBox(upper, 0.325, 0.44, 0.185, gearMat, 0, 1.22, -0.2);
    addCyl(upper, 0.018, 0.018, 0.58, darkMetal, -0.12, 1.33, -0.31, 0, 0, 0.16, 10);
    addBox(upper, 0.145, 0.08, 0.09, mat('#d96b27', 0.42, 0.38), -0.162, 1.6, -0.31, 0, 0, 0.16);
  } else if (config.backpack === 'radio_pack') {
    addBox(upper, 0.295, 0.425, 0.165, gearMat, 0, 1.22, -0.2);
    addCyl(upper, 0.008, 0.015, 0.7, darkMetal, 0.11, 1.7, -0.24, -0.06, 0, 0, 8);
    addBox(upper, 0.062, 0.062, 0.04, mat('#3b82f6', 0.3, 0.2), -0.08, 1.44, -0.265);
  } else if (config.backpack === 'duffel') {
    addCyl(upper, 0.115, 0.115, 0.46, gearMat, 0, 1.26, -0.22, 0, 0, Math.PI / 2 + 0.22, 14);
  } else if (config.backpack === 'sling') {
    addBox(upper, 0.24, 0.34, 0.135, gearMat, -0.04, 1.2, -0.18, 0, 0, -0.28);
  } else if (config.backpack === 'medical') {
    addBox(upper, 0.345, 0.44, 0.2, gearMat, 0, 1.24, -0.21);
    const redMat = mat('#b91c1c', 0.5, 0.1);
    addBox(upper, 0.12, 0.036, 0.022, redMat, 0, 1.28, -0.316);
    addBox(upper, 0.036, 0.12, 0.022, redMat, 0, 1.28, -0.316);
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
      camGroup.position.set(0.095, 1.27, config.vest === 'none' ? 0.138 : frontPatchZ + 0.024);
    } else if (config.bodyCamMount === 'shoulder') {
      camGroup.position.set(-0.225, 1.445, 0.12);
    } else {
      camGroup.position.set(0.155, 1.775, 0.08);
      camGroup.rotation.y = 0.25;
    }
    upper.add(camGroup);
  }

  return root;
}

/** Applies subtle realistic breathing and micro head-shift idle sway on the showcase operator. */
export function animateCharacterIdle(charGroup: THREE.Group, t: number): void {
  const upper = charGroup.getObjectByName('operator_upper');
  const head = charGroup.getObjectByName('operator_head');
  if (upper) {
    upper.position.y = Math.sin(t * 1.65) * 0.009;
    upper.rotation.x = Math.sin(t * 1.65) * 0.012;
  }
  if (head) {
    head.rotation.y = Math.sin(t * 0.72) * 0.085;
    head.rotation.x = Math.sin(t * 0.55) * 0.025;
  }
}
