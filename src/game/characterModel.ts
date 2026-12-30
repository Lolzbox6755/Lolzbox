import * as THREE from 'three';
import type { CharacterConfig } from './types';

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
 * Builds the player's customized stylized-realistic tactical operator facing +Z.
 * Ground pivot is at bottom-center (y = 0) with smoothly connected neck & joints.
 */
export function buildCharacterModel(config: CharacterConfig): THREE.Group {
  const root = new THREE.Group();

  const shirtMat = mat(config.shirtColor, 0.78, 0.05);
  const pantsMat = mat(config.pantsColor, 0.8, 0.05);
  const gearMat = mat(config.gearColor, 0.58, 0.22);
  const helmetMat = mat(config.helmetColor, 0.44, 0.34);
  const skinMat = mat(config.skinTone, 0.66, 0.02);
  const bootMat = mat('#14171c', 0.5, 0.2);
  const darkMetal = mat('#222730', 0.28, 0.85);
  const lensMat = new THREE.MeshStandardMaterial({
    color: '#1b2838',
    metalness: 0.95,
    roughness: 0.08,
  });
  const gloveColor = config.gloves === 'bare' ? config.skinTone : config.gloves === 'leather' ? '#1e1b18' : '#2d3138';
  const gloveMat = mat(gloveColor, config.gloves === 'leather' ? 0.34 : 0.7, 0.14);

  // Tactically treaded combat boots
  addBox(root, 0.14, 0.13, 0.25, bootMat, -0.115, 0.065, 0.045);
  addBox(root, 0.14, 0.13, 0.25, bootMat, 0.115, 0.065, 0.045);
  addBox(root, 0.15, 0.032, 0.265, darkMetal, -0.115, 0.016, 0.048);
  addBox(root, 0.15, 0.032, 0.265, darkMetal, 0.115, 0.016, 0.048);

  // Tapered legs + rounded knee pads + cargo pockets
  addCyl(root, 0.092, 0.072, 0.44, pantsMat, -0.115, 0.68, 0);
  addCyl(root, 0.092, 0.072, 0.44, pantsMat, 0.115, 0.68, 0);
  addSphere(root, 0.078, pantsMat, -0.115, 0.49, 0);
  addSphere(root, 0.078, pantsMat, 0.115, 0.49, 0);
  addCyl(root, 0.074, 0.066, 0.42, pantsMat, -0.115, 0.3, 0);
  addCyl(root, 0.074, 0.066, 0.42, pantsMat, 0.115, 0.3, 0);
  addBox(root, 0.13, 0.13, 0.058, gearMat, -0.115, 0.5, 0.078);
  addBox(root, 0.13, 0.13, 0.058, gearMat, 0.115, 0.5, 0.078);
  addBox(root, 0.05, 0.17, 0.13, pantsMat, -0.205, 0.66, 0);
  addBox(root, 0.05, 0.17, 0.13, pantsMat, 0.205, 0.66, 0);

  // Utility duty belt, buckle & drop-leg holster
  addBox(root, 0.4, 0.085, 0.25, bootMat, 0, 0.9, 0);
  addBox(root, 0.085, 0.065, 0.04, darkMetal, 0, 0.9, 0.13);
  addBox(root, 0.08, 0.17, 0.11, gearMat, 0.225, 0.77, 0.02);

  // Contoured muscular torso (tapered chest + shoulders)
  const torso = addCyl(root, 0.195, 0.155, 0.55, shirtMat, 0, 1.2, 0, 0, 0, 0, 10);
  torso.scale.set(1.18, 1, 0.72);
  // Collar transition ring
  addCyl(root, 0.11, 0.145, 0.075, shirtMat, 0, 1.465, 0);

  // Connected shoulders, upper arms, elbows, forearms & gloved hands
  addSphere(root, 0.086, shirtMat, -0.245, 1.38, 0);
  addSphere(root, 0.086, shirtMat, 0.245, 1.38, 0);
  addCyl(root, 0.068, 0.058, 0.34, shirtMat, -0.278, 1.26, 0.02, 0.12, 0, 0.06);
  addCyl(root, 0.068, 0.058, 0.34, shirtMat, 0.278, 1.26, 0.02, 0.12, 0, -0.06);
  addSphere(root, 0.06, shirtMat, -0.295, 1.11, 0.04);
  addSphere(root, 0.06, shirtMat, 0.295, 1.11, 0.04);
  addCyl(root, 0.056, 0.048, 0.28, shirtMat, -0.295, 0.99, 0.07, -0.26);
  addCyl(root, 0.056, 0.048, 0.28, shirtMat, 0.295, 0.99, 0.07, -0.26);
  addBox(root, 0.098, 0.11, 0.1, gloveMat, -0.295, 0.85, 0.115);
  addBox(root, 0.098, 0.11, 0.1, gloveMat, 0.295, 0.85, 0.115);
  if (config.gloves === 'knuckle') {
    addBox(root, 0.086, 0.032, 0.032, darkMetal, -0.295, 0.865, 0.165);
    addBox(root, 0.086, 0.032, 0.032, darkMetal, 0.295, 0.865, 0.165);
  }

  // Vest / Plate carrier
  if (config.vest === 'chest_rig') {
    addBox(root, 0.4, 0.24, 0.27, gearMat, 0, 1.12, 0.01);
    for (let i = -1; i <= 1; i++) {
      addBox(root, 0.085, 0.14, 0.055, gearMat, i * 0.11, 1.1, 0.165);
    }
  } else if (config.vest === 'jpc') {
    addBox(root, 0.41, 0.44, 0.28, gearMat, 0, 1.22, 0);
    addBox(root, 0.34, 0.34, 0.052, darkMetal, 0, 1.22, 0.148);
    for (let i = -1; i <= 1; i++) {
      addBox(root, 0.082, 0.14, 0.054, gearMat, i * 0.105, 1.1, 0.184);
    }
    addBox(root, 0.08, 0.06, 0.24, gearMat, -0.14, 1.48, 0);
    addBox(root, 0.08, 0.06, 0.24, gearMat, 0.14, 1.48, 0);
  } else if (config.vest === 'heavy_eod') {
    addBox(root, 0.47, 0.5, 0.32, gearMat, 0, 1.22, 0);
    addBox(root, 0.32, 0.1, 0.26, gearMat, 0, 1.5, 0);
    addBox(root, 0.24, 0.18, 0.07, gearMat, 0, 0.92, 0.155);
    addBox(root, 0.16, 0.18, 0.18, gearMat, -0.29, 1.4, 0);
    addBox(root, 0.16, 0.18, 0.18, gearMat, 0.29, 1.4, 0);
    for (let i = -1; i <= 1; i++) {
      addBox(root, 0.09, 0.16, 0.055, darkMetal, i * 0.115, 1.12, 0.185);
    }
  } else if (config.vest === 'harness') {
    addBox(root, 0.065, 0.54, 0.28, gearMat, -0.13, 1.2, 0);
    addBox(root, 0.065, 0.54, 0.28, gearMat, 0.13, 1.2, 0);
    addBox(root, 0.43, 0.07, 0.27, gearMat, 0, 1.06, 0);
  }

  // Solid connected cylindrical neck & sculpted head
  const headMat = config.face === 'balaclava' ? mat('#1b1d22', 0.85, 0.02) : skinMat;
  addCyl(root, 0.068, 0.088, 0.2, config.face === 'balaclava' ? headMat : skinMat, 0, 1.515, 0);
  addBox(root, 0.225, 0.26, 0.23, headMat, 0, 1.66, 0);
  addBox(root, 0.036, 0.055, 0.04, headMat, 0, 1.645, 0.12); // nose ridge

  // Face / Eye wear
  if (config.face === 'goggles') {
    addBox(root, 0.245, 0.06, 0.25, darkMetal, 0, 1.69, 0.005);
    addBox(root, 0.195, 0.072, 0.045, lensMat, 0, 1.69, 0.13);
  } else if (config.face === 'aviators') {
    addBox(root, 0.082, 0.052, 0.02, lensMat, -0.055, 1.68, 0.128);
    addBox(root, 0.082, 0.052, 0.02, lensMat, 0.055, 1.68, 0.128);
    addBox(root, 0.04, 0.012, 0.02, darkMetal, 0, 1.695, 0.13);
  } else if (config.face === 'balaclava') {
    addBox(root, 0.16, 0.048, 0.016, skinMat, 0, 1.685, 0.118);
    addBox(root, 0.032, 0.022, 0.018, bootMat, -0.045, 1.685, 0.122);
    addBox(root, 0.032, 0.022, 0.018, bootMat, 0.045, 1.685, 0.122);
  } else if (config.face === 'gas_mask') {
    addBox(root, 0.22, 0.17, 0.06, darkMetal, 0, 1.62, 0.12);
    addBox(root, 0.072, 0.062, 0.03, lensMat, -0.055, 1.68, 0.145);
    addBox(root, 0.072, 0.062, 0.03, lensMat, 0.055, 1.68, 0.145);
    const canister = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.09, 12), gearMat);
    canister.rotation.x = Math.PI / 2;
    canister.position.set(0.06, 1.57, 0.175);
    canister.castShadow = true;
    root.add(canister);
  } else {
    addBox(root, 0.032, 0.022, 0.015, bootMat, -0.05, 1.69, 0.122);
    addBox(root, 0.032, 0.022, 0.015, bootMat, 0.05, 1.69, 0.122);
  }

  // Headset
  if (config.headset === 'comtac') {
    addBox(root, 0.06, 0.1, 0.09, gearMat, -0.14, 1.67, 0);
    addBox(root, 0.06, 0.1, 0.09, gearMat, 0.14, 1.67, 0);
    addBox(root, 0.31, 0.025, 0.035, darkMetal, 0, 1.8, 0);
    addBox(root, 0.12, 0.016, 0.016, darkMetal, -0.1, 1.61, 0.1, 0, 0.5);
  } else if (config.headset === 'earpiece') {
    addBox(root, 0.038, 0.065, 0.045, darkMetal, 0.13, 1.66, 0);
    addBox(root, 0.014, 0.16, 0.014, darkMetal, 0.13, 1.54, -0.02);
  }

  // Helmet
  if (config.helmet === 'mich') {
    addBox(root, 0.285, 0.16, 0.285, helmetMat, 0, 1.77, -0.005);
    addBox(root, 0.295, 0.035, 0.295, helmetMat, 0, 1.705, -0.01);
  } else if (config.helmet === 'fast_nvg') {
    addBox(root, 0.28, 0.145, 0.28, helmetMat, 0, 1.775, -0.005);
    addBox(root, 0.025, 0.035, 0.17, darkMetal, -0.145, 1.74, -0.01);
    addBox(root, 0.025, 0.035, 0.17, darkMetal, 0.145, 1.74, -0.01);
    addBox(root, 0.065, 0.055, 0.035, darkMetal, 0, 1.78, 0.148);
    const nvgTubeL = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.11, 10), darkMetal);
    nvgTubeL.rotation.x = Math.PI / 2 - 0.55;
    nvgTubeL.position.set(-0.035, 1.84, 0.168);
    root.add(nvgTubeL);
    const nvgTubeR = nvgTubeL.clone();
    nvgTubeR.position.x = 0.035;
    root.add(nvgTubeR);
  } else if (config.helmet === 'boonie') {
    addBox(root, 0.255, 0.1, 0.255, helmetMat, 0, 1.78, 0);
    addBox(root, 0.39, 0.022, 0.39, helmetMat, 0, 1.735, 0);
  } else if (config.helmet === 'altyn') {
    addBox(root, 0.305, 0.21, 0.305, helmetMat, 0, 1.76, -0.01);
    addBox(root, 0.27, 0.13, 0.03, darkMetal, 0, 1.68, 0.158);
    addBox(root, 0.19, 0.032, 0.034, lensMat, 0, 1.69, 0.164);
  }

  // Backpack (range bag)
  if (config.backpack === 'assault') {
    addBox(root, 0.31, 0.42, 0.17, gearMat, 0, 1.22, -0.2);
    addBox(root, 0.26, 0.18, 0.06, darkMetal, 0, 1.12, -0.3);
  } else if (config.backpack === 'duffel') {
    addBox(root, 0.46, 0.22, 0.22, gearMat, 0, 1.26, -0.22, 0, 0, 0.22);
    addBox(root, 0.08, 0.24, 0.24, bootMat, -0.22, 1.21, -0.22, 0, 0, 0.22);
  } else if (config.backpack === 'sling') {
    addBox(root, 0.24, 0.34, 0.13, gearMat, -0.04, 1.2, -0.18, 0, 0, -0.28);
  } else if (config.backpack === 'medical') {
    addBox(root, 0.34, 0.44, 0.2, gearMat, 0, 1.24, -0.21);
    const redMat = mat('#b91c1c', 0.5, 0.1);
    addBox(root, 0.12, 0.035, 0.02, redMat, 0, 1.28, -0.315);
    addBox(root, 0.035, 0.12, 0.02, redMat, 0, 1.28, -0.315);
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
      camGroup.position.set(0.05, 1.32, config.vest === 'none' ? 0.135 : 0.168);
    } else if (config.bodyCamMount === 'shoulder') {
      camGroup.position.set(-0.22, 1.44, 0.12);
    } else {
      camGroup.position.set(0.16, 1.77, 0.08);
      camGroup.rotation.y = 0.25;
    }
    root.add(camGroup);
  }

  return root;
}
