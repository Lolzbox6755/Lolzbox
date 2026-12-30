import * as THREE from 'three';
import type { CharacterConfig } from './types';

function mat(color: string, roughness = 0.72, metalness = 0.1): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    flatShading: true,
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

/**
 * Builds the player's customized low-poly tactical operator facing +Z.
 * Ground pivot is at bottom-center (y = 0).
 */
export function buildCharacterModel(config: CharacterConfig): THREE.Group {
  const root = new THREE.Group();

  const shirtMat = mat(config.shirtColor, 0.82, 0.04);
  const pantsMat = mat(config.pantsColor, 0.84, 0.04);
  const gearMat = mat(config.gearColor, 0.65, 0.18);
  const helmetMat = mat(config.helmetColor, 0.56, 0.24);
  const skinMat = mat(config.skinTone, 0.78, 0.02);
  const bootMat = mat('#171a1f', 0.6, 0.15);
  const darkMetal = mat('#22262e', 0.36, 0.78);
  const lensMat = new THREE.MeshStandardMaterial({
    color: '#1b2838',
    metalness: 0.9,
    roughness: 0.12,
  });
  const gloveColor = config.gloves === 'bare' ? config.skinTone : config.gloves === 'leather' ? '#1e1b18' : '#32363d';
  const gloveMat = mat(gloveColor, config.gloves === 'leather' ? 0.42 : 0.76, 0.1);

  // Boots
  addBox(root, 0.14, 0.12, 0.24, bootMat, -0.11, 0.06, 0.04);
  addBox(root, 0.14, 0.12, 0.24, bootMat, 0.11, 0.06, 0.04);

  // Legs (pants + tactical knee pads)
  addBox(root, 0.16, 0.78, 0.17, pantsMat, -0.11, 0.5, 0);
  addBox(root, 0.16, 0.78, 0.17, pantsMat, 0.11, 0.5, 0);
  addBox(root, 0.13, 0.12, 0.06, gearMat, -0.11, 0.5, 0.095);
  addBox(root, 0.13, 0.12, 0.06, gearMat, 0.11, 0.5, 0.095);
  // Cargo pockets
  addBox(root, 0.05, 0.18, 0.14, pantsMat, -0.2, 0.66, 0);
  addBox(root, 0.05, 0.18, 0.14, pantsMat, 0.2, 0.66, 0);

  // Belt & holster
  addBox(root, 0.42, 0.08, 0.25, bootMat, 0, 0.9, 0);
  addBox(root, 0.08, 0.15, 0.1, gearMat, 0.23, 0.79, 0.02);

  // Torso (shirt)
  addBox(root, 0.42, 0.56, 0.24, shirtMat, 0, 1.2, 0);

  // Arms
  addBox(root, 0.13, 0.34, 0.14, shirtMat, -0.28, 1.29, 0.02, 0.12, 0, 0.06);
  addBox(root, 0.13, 0.34, 0.14, shirtMat, 0.28, 1.29, 0.02, 0.12, 0, -0.06);
  // Forearms + hands
  addBox(root, 0.115, 0.28, 0.12, shirtMat, -0.295, 1.02, 0.06, -0.25);
  addBox(root, 0.115, 0.28, 0.12, shirtMat, 0.295, 1.02, 0.06, -0.25);
  addBox(root, 0.1, 0.11, 0.1, gloveMat, -0.295, 0.87, 0.11);
  addBox(root, 0.1, 0.11, 0.1, gloveMat, 0.295, 0.87, 0.11);
  if (config.gloves === 'knuckle') {
    addBox(root, 0.085, 0.032, 0.03, darkMetal, -0.295, 0.88, 0.16);
    addBox(root, 0.085, 0.032, 0.03, darkMetal, 0.295, 0.88, 0.16);
  }

  // Vest / Plate carrier
  if (config.vest === 'chest_rig') {
    addBox(root, 0.4, 0.24, 0.27, gearMat, 0, 1.12, 0.01);
    for (let i = -1; i <= 1; i++) {
      addBox(root, 0.085, 0.14, 0.055, gearMat, i * 0.11, 1.1, 0.165);
    }
  } else if (config.vest === 'jpc') {
    addBox(root, 0.41, 0.44, 0.28, gearMat, 0, 1.22, 0);
    addBox(root, 0.34, 0.34, 0.05, darkMetal, 0, 1.22, 0.145);
    for (let i = -1; i <= 1; i++) {
      addBox(root, 0.082, 0.14, 0.052, gearMat, i * 0.105, 1.1, 0.18);
    }
    // Shoulder straps
    addBox(root, 0.08, 0.06, 0.24, gearMat, -0.14, 1.48, 0);
    addBox(root, 0.08, 0.06, 0.24, gearMat, 0.14, 1.48, 0);
  } else if (config.vest === 'heavy_eod') {
    addBox(root, 0.47, 0.5, 0.32, gearMat, 0, 1.22, 0);
    // Collar + groin pad + shoulder pauldrons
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

  // Head & neck
  addBox(root, 0.13, 0.12, 0.13, skinMat, 0, 1.52, 0);
  const headMat = config.face === 'balaclava' ? mat('#1b1d22', 0.85, 0.02) : skinMat;
  addBox(root, 0.24, 0.27, 0.24, headMat, 0, 1.68, 0);

  // Face / Eye wear
  if (config.face === 'goggles') {
    addBox(root, 0.255, 0.06, 0.255, darkMetal, 0, 1.71, 0.005);
    addBox(root, 0.2, 0.072, 0.045, lensMat, 0, 1.71, 0.13);
  } else if (config.face === 'aviators') {
    addBox(root, 0.082, 0.052, 0.02, lensMat, -0.055, 1.7, 0.128);
    addBox(root, 0.082, 0.052, 0.02, lensMat, 0.055, 1.7, 0.128);
    addBox(root, 0.04, 0.012, 0.02, darkMetal, 0, 1.715, 0.13);
  } else if (config.face === 'balaclava') {
    // Skin slit around eyes
    addBox(root, 0.16, 0.048, 0.016, skinMat, 0, 1.705, 0.118);
    addBox(root, 0.032, 0.022, 0.018, bootMat, -0.045, 1.705, 0.122);
    addBox(root, 0.032, 0.022, 0.018, bootMat, 0.045, 1.705, 0.122);
  } else if (config.face === 'gas_mask') {
    addBox(root, 0.23, 0.17, 0.06, darkMetal, 0, 1.64, 0.12);
    addBox(root, 0.072, 0.062, 0.03, lensMat, -0.055, 1.7, 0.145);
    addBox(root, 0.072, 0.062, 0.03, lensMat, 0.055, 1.7, 0.145);
    const canister = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.09, 10), gearMat);
    canister.rotation.x = Math.PI / 2;
    canister.position.set(0.06, 1.59, 0.175);
    canister.castShadow = true;
    root.add(canister);
  } else {
    // Minimal eyes
    addBox(root, 0.032, 0.022, 0.015, bootMat, -0.05, 1.71, 0.122);
    addBox(root, 0.032, 0.022, 0.015, bootMat, 0.05, 1.71, 0.122);
  }

  // Headset
  if (config.headset === 'comtac') {
    addBox(root, 0.06, 0.1, 0.09, gearMat, -0.14, 1.69, 0);
    addBox(root, 0.06, 0.1, 0.09, gearMat, 0.14, 1.69, 0);
    addBox(root, 0.31, 0.025, 0.035, darkMetal, 0, 1.82, 0);
    addBox(root, 0.12, 0.016, 0.016, darkMetal, -0.1, 1.63, 0.1, 0, 0.5);
  } else if (config.headset === 'earpiece') {
    addBox(root, 0.038, 0.065, 0.045, darkMetal, 0.132, 1.68, 0);
    addBox(root, 0.014, 0.16, 0.014, darkMetal, 0.132, 1.56, -0.02);
  }

  // Helmet
  if (config.helmet === 'mich') {
    addBox(root, 0.29, 0.16, 0.29, helmetMat, 0, 1.79, -0.005);
    addBox(root, 0.3, 0.035, 0.3, helmetMat, 0, 1.725, -0.01);
  } else if (config.helmet === 'fast_nvg') {
    addBox(root, 0.285, 0.145, 0.285, helmetMat, 0, 1.795, -0.005);
    // Side rails + NVG shroud + dual tubes raised
    addBox(root, 0.025, 0.035, 0.17, darkMetal, -0.148, 1.76, -0.01);
    addBox(root, 0.025, 0.035, 0.17, darkMetal, 0.148, 1.76, -0.01);
    addBox(root, 0.065, 0.055, 0.035, darkMetal, 0, 1.8, 0.15);
    const nvgTubeL = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.11, 8), darkMetal);
    nvgTubeL.rotation.x = Math.PI / 2 - 0.55;
    nvgTubeL.position.set(-0.035, 1.86, 0.17);
    root.add(nvgTubeL);
    const nvgTubeR = nvgTubeL.clone();
    nvgTubeR.position.x = 0.035;
    root.add(nvgTubeR);
  } else if (config.helmet === 'boonie') {
    addBox(root, 0.26, 0.1, 0.26, helmetMat, 0, 1.8, 0);
    addBox(root, 0.39, 0.022, 0.39, helmetMat, 0, 1.755, 0);
  } else if (config.helmet === 'altyn') {
    addBox(root, 0.31, 0.21, 0.31, helmetMat, 0, 1.78, -0.01);
    // Heavy visor shield
    addBox(root, 0.27, 0.13, 0.03, darkMetal, 0, 1.7, 0.16);
    addBox(root, 0.19, 0.032, 0.034, lensMat, 0, 1.71, 0.165);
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

  // Body Cam (clearly modeled with housing, lens, and amber power indicator)
  if (config.bodyCamEnabled) {
    const camGroup = new THREE.Group();
    addBox(camGroup, 0.066, 0.082, 0.036, mat('#15181e', 0.35, 0.65), 0, 0, 0);
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.018, 10), lensMat);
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
      camGroup.position.set(0.05, 1.32, config.vest === 'none' ? 0.135 : 0.165);
    } else if (config.bodyCamMount === 'shoulder') {
      camGroup.position.set(-0.22, 1.44, 0.12);
    } else {
      camGroup.position.set(0.16, 1.79, 0.08);
      camGroup.rotation.y = 0.25;
    }
    root.add(camGroup);
  }

  return root;
}
